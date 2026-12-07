-- Run after account-playtime.sql. Overrides affect progression gates only.
begin;
set local lock_timeout = '5s';

create table if not exists app_private.account_playtime_adjustments (
  user_id uuid primary key references public.player_stats(user_id) on delete cascade,
  adjustment_seconds bigint not null,
  revision bigint not null check (revision > 0)
);
revoke all on app_private.account_playtime_adjustments from public, anon, anonymous, authenticated;

create or replace function app_private.verified_playtime_seconds(p_user_id uuid)
returns bigint language sql stable security definer set search_path = '' as $$
  with credited as (
    select case when e.metadata->>'active_seconds' ~ '^[0-9]{1,6}$'
      then least(21600, (e.metadata->>'active_seconds')::integer) else 0 end as seconds
      from public.player_progression_events e
      where e.user_id = p_user_id and e.source = 'run' and e.metadata->>'scope' = 'endless'
    union all
    select least(21600, greatest(0, a.active_seconds)) as seconds
      from public.player_progression_1v1_activity a
      join public.multiplayer_matches m on m.id = a.match_id
      where a.user_id = p_user_id and m.status = 'finished' and m.finished_at is not null
  )
  select coalesce(sum(seconds), 0) from credited
$$;

create or replace function app_private.account_playtime_seconds(p_user_id uuid)
returns integer language sql stable security definer set search_path = '' as $$
  select least(21600, greatest(0, app_private.verified_playtime_seconds(p_user_id) +
    coalesce((select a.adjustment_seconds from app_private.account_playtime_adjustments a
      where a.user_id = p_user_id), 0)))::integer
$$;

create or replace function app_private.account_playtime_revision(p_user_id uuid)
returns bigint language sql stable security definer set search_path = '' as $$
  select coalesce((select a.revision from app_private.account_playtime_adjustments a
    where a.user_id = p_user_id), 0)
$$;

revoke all on function app_private.verified_playtime_seconds(uuid),
  app_private.account_playtime_seconds(uuid), app_private.account_playtime_revision(uuid)
  from public, anon, anonymous, authenticated;

create or replace function public.admin_set_account_playtime_v1(
  p_target_user_id uuid, p_minutes integer, p_command_text text default null
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor uuid;
  actor_email text;
  previous_seconds integer;
  result jsonb;
begin
  perform app_private.require_pixel_runtime();
  actor := app_private.photon_user();
  if actor is null or public.is_main_admin() is not true then
    raise exception 'Only main admins can set playtime' using errcode = '42501';
  end if;
  if p_minutes is null or p_minutes not between 0 and 360 then
    raise exception 'Playtime must be between 0 and 360 whole minutes' using errcode = '22023';
  end if;
  if char_length(coalesce(p_command_text, '')) > 1000 then
    raise exception 'Command is too long' using errcode = '22023';
  end if;
  select lower(u.email) into actor_email from neon_auth."user" u where u.id::text = actor::text;
  if actor_email is null then raise exception 'Signed-in admin not found' using errcode = '42501'; end if;
  if p_target_user_id is null or not exists (
    select 1 from public.player_stats where user_id = p_target_user_id
  ) then raise exception 'Player has no saved game profile' using errcode = 'P0002'; end if;

  perform pg_advisory_xact_lock(hashtextextended('skyway-playtime:' || p_target_user_id::text, 0));
  previous_seconds := app_private.account_playtime_seconds(p_target_user_id);
  insert into app_private.account_playtime_adjustments as a (user_id, adjustment_seconds, revision)
    values (p_target_user_id, p_minutes * 60 - app_private.verified_playtime_seconds(p_target_user_id), 1)
    on conflict (user_id) do update set adjustment_seconds = excluded.adjustment_seconds,
      revision = a.revision + 1;

  result := jsonb_build_object('ok', true, 'value', p_minutes, 'previous_seconds', previous_seconds);
  insert into public.admin_command_audit(actor_user_id, actor_email, target_user_id, action, command_text, request, result, succeeded)
    values (actor, actor_email, p_target_user_id, 'set_playtime', p_command_text,
      jsonb_build_object('minutes', p_minutes), result, true);
  return result;
end
$$;

revoke all on function public.admin_set_account_playtime_v1(uuid, integer, text) from public, anon, anonymous;
grant execute on function public.admin_set_account_playtime_v1(uuid, integer, text) to authenticated;

do $$
declare
  definition text := pg_get_functiondef('public.get_player_progression()'::regprocedure);
  anchor constant text := '''gameplay_seconds'',app_private.account_playtime_seconds(u)';
  revision_field constant text := ',''playtime_revision'',app_private.account_playtime_revision(u)';
begin
  if strpos(definition, anchor || revision_field) > 0 then return; end if;
  if (length(definition) - length(replace(definition, anchor, ''))) <> length(anchor) then
    raise exception 'Unexpected account playtime payload';
  end if;
  execute replace(definition, anchor, anchor || revision_field);
end
$$;
notify pgrst, 'reload schema';
commit;
