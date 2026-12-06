-- Account feature access uses saved, verified activity. Existing account rows,
-- balances, ratings, tracked inventory and match receipts are preserved.
begin;
set local lock_timeout = '5s';

-- Keep the original admission window for receipts already in progress.
do $rollout$
begin
  if to_regprocedure('app_private.account_playtime_rollout_at()') is null then
    execute format(
      'create function app_private.account_playtime_rollout_at() returns timestamptz
       language sql immutable set search_path = '''' as %L',
      'select ' || quote_literal(clock_timestamp()::text) || '::timestamptz'
    );
  end if;
end
$rollout$;
revoke all on function app_private.account_playtime_rollout_at() from public, anon, anonymous, authenticated;


create or replace function app_private.account_playtime_seconds(p_user_id uuid)
returns integer language sql stable security definer set search_path = '' as $$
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
  select least(21600, coalesce(sum(seconds), 0))::integer from credited
$$;

create or replace function app_private.require_account_playtime(p_user_id uuid, p_seconds integer)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if p_user_id is null or app_private.account_playtime_seconds(p_user_id) < p_seconds then
    raise exception 'Play % before using this feature',
      case p_seconds when 5400 then '1h 30m' when 10800 then '3h' else '6h' end
      using errcode = '42501';
  end if;
end
$$;

create or replace function app_private.account_character_available(p_user_id uuid, p_key text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(p_key = any(array[
    'runner_ace', 'runner_dash', 'runner_stride', 'runner_sprint', 'runner_courier',
    'runner_outpost', 'runner_transfer', 'runner_rocket', 'runner_frontline', 'tank_reactor',
    'medic_patch', 'medic_bloom', 'medic_remedy', 'medic_reserve', 'medic_salve',
    'medic_bishop', 'medic_sprout', 'medic_nurse', 'medic_tonic', 'medic_gauze',
    'tank_bulwark', 'runner_vault', 'tank_guard', 'tank_recruit', 'tank_ironclad',
    'tank_brace', 'tank_barrier', 'tank_warden', 'medic_mercy', 'tank_screw',
    'trickster_rogue', 'trickster_smoke', 'tank_plow', 'trickster_pickpocket', 'runner_drift',
    'trickster_burglar', 'trickster_clockwork', 'trickster_gasser', 'runner_tempo', 'medic_vial',
    'chaotic_particle', 'chaotic_cloak', 'chaotic_polisher', 'chaotic_spring', 'chaotic_glide',
    'chaotic_figment', 'chaotic_hyperlink', 'trickster_gambit', 'chaotic_snake', 'tank_hammer',
    'runner_scout', 'misc_tinker', 'misc_timekeeper', 'tank_drag', 'misc_broker',
    'runner_horizon', 'runner_ranger', 'misc_lantern', 'tank_glacier', 'misc_engineer'
  ]), false) or app_private.account_playtime_seconds(p_user_id) >= 21600
$$;

create or replace function app_private.duel_mode_playtime_v1(p_user_id uuid, p_mode text)
returns boolean language sql stable security definer set search_path = '' as $$
  select case p_mode
    when 'casual' then app_private.account_playtime_seconds(p_user_id) >= 5400
    when 'ranked' then app_private.account_playtime_seconds(p_user_id) >= 10800
    when 'unlimited' then app_private.account_playtime_seconds(p_user_id) >= 21600
      and coalesce(app_private.duel_mode_allowed_23(p_user_id, p_mode), false)
    when 'rng' then app_private.account_playtime_seconds(p_user_id) >= 21600
    when 'hardcore_duel' then app_private.account_playtime_seconds(p_user_id) >= 21600
    when 'quicksand' then app_private.account_playtime_seconds(p_user_id) >= 21600
    when 'mundane' then app_private.account_playtime_seconds(p_user_id) >= 21600
    else false end
$$;

revoke all on function app_private.account_playtime_seconds(uuid),
  app_private.require_account_playtime(uuid, integer), app_private.account_character_available(uuid, text),
  app_private.duel_mode_playtime_v1(uuid, text) from public, anon, anonymous, authenticated;

-- The two existing enrollment endpoints remain idempotent. These milestones
-- replace their level and currency costs while keeping the enrollment rows.
create or replace function public.unlock_ranked_1v1()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid; balance bigint;
begin
  perform app_private.require_pixel_runtime();
  u := app_private.photon_user();
  if app_private.has_active_ban(u, 'leaderboard', null) then
    raise exception 'This account cannot unlock Ranked';
  end if;
  if app_private.is_admin_test_user(u) then raise exception 'Turn off Test Mode to unlock Ranked'; end if;
  perform app_private.require_account_playtime(u, 10800);
  insert into app_private.ranked_requalification(user_id, qualified, qualified_at)
    values (u, true, clock_timestamp())
    on conflict (user_id) do update set qualified = true, qualified_at = excluded.qualified_at
    where not app_private.ranked_requalification.qualified;
  select total_gems into balance from public.player_stats where user_id = u;
  return public.get_player_progression() || jsonb_build_object('total_gems', balance);
end
$$;

create or replace function public.unlock_photon_fury()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid; balance bigint;
begin
  perform app_private.require_pixel_runtime();
  u := app_private.photon_user();
  if app_private.is_admin_test_user(u) then raise exception 'Turn off Test Mode to unlock Photon Fury'; end if;
  perform app_private.require_account_playtime(u, 21600);
  insert into public.player_photon_fury(user_id, unlocked_at) values (u, clock_timestamp())
    on conflict (user_id) do update set unlocked_at = excluded.unlocked_at
    where public.player_photon_fury.unlocked_at is null;
  select total_gems into balance from public.player_stats where user_id = u;
  return jsonb_build_object('unlocked', true, 'total_gems', balance);
end
$$;

-- Quests open before Photon Fury, so activating an owned character's quest
-- line no longer deducts Photons. Existing quests and preferences are retained.
create or replace function public.purchase_mastery_quest(p_character_key text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid;
begin
  perform app_private.require_pixel_runtime();
  u := app_private.photon_user();
  perform app_private.require_account_playtime(u, 5400);
  if app_private.is_admin_test_user(u) then raise exception 'Turn off Test Mode to start a quest'; end if;
  if app_private.mastery_price(p_character_key) is null then raise exception 'This character has no mastery quest'; end if;
  if not app_private.mastery_owns_character(u, p_character_key)
     or not app_private.account_character_available(u, p_character_key) then
    raise exception 'Unlock this character first';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(u::text, 23));
  insert into app_private.player_mastery_quests(user_id, character_key)
    values (u, p_character_key) on conflict (user_id, character_key) do nothing;
  if found then
    insert into app_private.player_mastery_preferences(user_id, active_character)
      values (u, p_character_key) on conflict (user_id) do update
      set active_character = coalesce(app_private.player_mastery_preferences.active_character, excluded.active_character);
  end if;
  return public.get_mastery_profile();
end
$$;

alter table app_private.six_class_runs drop constraint if exists six_class_runs_run_mode_check;
alter table app_private.six_class_runs add constraint six_class_runs_run_mode_check
  check (run_mode in ('normal', 'hard', 'hardcore'));

-- Preserve the existing privileged RPC implementations. Anchors must all
-- match or the whole migration rolls back. In-flight receipt finalizers retain
-- their existing access, and trials are fenced at their admission point.
do $account_playtime$
declare p record; definition text; previous text;
begin
  for p in select * from (values
    ('public.get_player_progression()', '''level'',s.level,''xp'',s.xp_in_level',
      '''gameplay_seconds'',app_private.account_playtime_seconds(u),''level'',s.level,''xp'',s.xp_in_level', 1),
    ('public.join_1v1_queue(text)', 'app_private.duel_mode_allowed_23(',
      'app_private.duel_mode_playtime_v1(', 2),
    ('public.join_1v1_queue(text)', 'Ranked requires level 25, its unlock, and no score ban',
      'Ranked requires 3h of gameplay and no score ban', 1),
    ('public.bind_six_class_run_v1(uuid,text,text)', 'p_mode not in(''normal'',''hardcore'')',
      'p_mode not in(''normal'',''hard'',''hardcore'')', 1),
    ('public.bind_six_class_run_v1(uuid,text,text)', 'if s.run_mode is not null then',
      'if r.started_at >= app_private.account_playtime_rollout_at() and not app_private.account_character_available(u,p_character_key) then raise exception ''The full character roster unlocks at 6h'';end if; if s.run_mode is not null then', 1),
    ('public.settle_solo_run_v1(uuid,jsonb)', 'mode not in(''normal'',''hardcore'')',
      'mode not in(''normal'',''hard'',''hardcore'')', 1),
    ('public.begin_mastery_session(uuid,text,text,text)', 'if not v_trial and not exists',
      'if v_trial and not exists(select 1 from public.player_progression_runs where run_id=p_context_id and user_id=u and started_at<app_private.account_playtime_rollout_at()) then perform app_private.require_account_playtime(u,5400); end if; if not v_trial and not exists', 1),
    ('public.set_loadout(text,text)', 'if v_slot=''character'' then',
      'if v_slot=''character'' then if not app_private.account_character_available(v_uid,v_item) then raise exception ''The full character roster unlocks at 6h''; end if;', 1),
    ('public.choose_1v1_character(uuid,text)', 'select *into g from app_private.six_class_cartography',
      'if not app_private.account_character_available(u,p_character_key) then raise exception ''The full character roster unlocks at 6h''; end if; select *into g from app_private.six_class_cartography', 1),
    ('public.purchase_catalog_item(text)', 'price:=app_private.direct_catalog_price',
      'if item.item_type=''character'' and not app_private.account_character_available(u,item.item_key) then raise exception ''The full character roster unlocks at 6h'';end if; price:=app_private.direct_catalog_price', 1),
    ('public.begin_photon_fury_run()', 'perform app_private.require_pixel_runtime();',
      'perform app_private.require_pixel_runtime(); perform app_private.require_account_playtime(auth.uid(),21600);', 1),
    ('public.join_photon_race()', 'perform app_private.require_pixel_runtime();',
      'perform app_private.require_pixel_runtime(); perform app_private.require_account_playtime(auth.uid(),21600);', 1)
  ) as patches(signature, old_text, new_text, expected_hits)
  loop
    definition := pg_get_functiondef(to_regprocedure(p.signature));
    if definition is null or position('SECURITY DEFINER' in definition) = 0
      or position('app_private.require_pixel_runtime()' in definition) = 0 then
      raise exception 'Unexpected existing access boundary for %', p.signature;
    end if;
    if position(p.new_text in definition) > 0 then continue; end if;
    previous := replace(definition, p.old_text, '');
    if (length(definition)-length(previous))/length(p.old_text) <> p.expected_hits then
      raise exception 'Unexpected installed source for %', p.signature;
    end if;
    execute replace(definition, p.old_text, p.new_text);
  end loop;
end
$account_playtime$;

revoke all on function public.unlock_ranked_1v1(), public.unlock_photon_fury(),
  public.purchase_mastery_quest(text) from public, anon, anonymous;
grant execute on function public.unlock_ranked_1v1(), public.unlock_photon_fury(),
  public.purchase_mastery_quest(text) to authenticated;

notify pgrst, 'reload schema';
commit;
