-- A bulk grant targets exactly one account. A retry makes no duplicate grants.
-- The insert and audit occur in the same transaction.
begin;
set local lock_timeout = '5s';

create or replace function public.admin_give_catalog_v1(
  p_target_user_id uuid,
  p_item_kind text,
  p_command_text text default null
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare actor uuid; actor_email text; item_kind text; granted integer; result jsonb;
begin
  perform app_private.require_pixel_runtime();
  actor := app_private.photon_user();
  if actor is null or public.is_main_admin() is not true then
    raise exception 'Only main admins can give inventory' using errcode = '42501';
  end if;
  item_kind := lower(trim(p_item_kind));
  if item_kind is null or item_kind not in ('character', 'cosmetic', 'player', 'obstacle', 'environment', 'class') then
    raise exception 'Invalid inventory category' using errcode = '22023';
  end if;
  if char_length(coalesce(p_command_text, '')) > 1000 then
    raise exception 'Command is too long' using errcode = '22023';
  end if;
  select lower(u.email) into actor_email from neon_auth."user" u where u.id::text = actor::text;
  if actor_email is null then raise exception 'Signed-in admin not found'; end if;
  if p_target_user_id is null or not exists (
    select 1 from neon_auth."user" u where u.id::text = p_target_user_id::text
  ) then raise exception 'Player not found' using errcode = 'P0002'; end if;

  insert into public.player_unlocks(user_id, item_key, item_type, rarity, unlocked_at)
    select p_target_user_id, c.item_key, c.item_type, c.rarity, clock_timestamp()
    from public.extraction_catalog c
    where c.active and c.item_key not like 'photon\_%' escape '\'
      and (
        (item_kind = 'character' and c.item_type = 'character' and exists (
          select 1 from app_private.six_class_catalog roster
          where roster.item_key = c.item_key and not roster.starter
        ))
        or (item_kind = 'cosmetic' and c.item_type in ('player', 'obstacle', 'environment'))
        or (item_kind in ('player', 'obstacle', 'environment', 'class') and c.item_type = item_kind and c.extractable)
      )
    order by c.item_key
    on conflict (user_id, item_key) do nothing;
  get diagnostics granted = row_count;
  result := jsonb_build_object('ok', true, 'changed_count', granted, 'noop', granted = 0,
    'message', case when granted = 0 then 'No new items to grant.' else format('Granted %s items.', granted) end);
  insert into public.admin_command_audit(actor_user_id, actor_email, target_user_id, action, command_text, request, result, succeeded)
    values (actor, actor_email, p_target_user_id, 'give_all', p_command_text,
      jsonb_build_object('item_kind', item_kind), result, true);
  return result;
end
$$;

revoke all on function public.admin_give_catalog_v1(uuid, text, text) from public, anon, anonymous;
grant execute on function public.admin_give_catalog_v1(uuid, text, text) to authenticated;
notify pgrst, 'reload schema';
commit;
