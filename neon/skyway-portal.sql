-- Pixel Pulse verifies its own active session. Only the existing Skyway
-- server may submit a short, verified command. Native callers and their
-- role, runtime rules, sessions, and Data API grants stay unchanged.
begin;
set local lock_timeout='3s';
set local statement_timeout='20s';
do $install$
begin
 if current_user<>'neondb_owner' or current_database()<>'neondb'
  or not pg_has_role('skyway_server_runtime','skyway_server_api','USAGE')
  or not exists(select from pg_roles where rolname='skyway_server_runtime' and not (rolsuper or rolcreaterole or rolcreatedb or rolreplication or rolbypassrls))
  or not exists(select 1 from pg_proc where oid='app_private.pixel_runtime_admitted()'::regprocedure and md5(prosrc)='8ae71ab44c4495a341ced33bf9648ced' and prosecdef)
  or not exists(select 1 from pg_proc where oid='public.register_player_device(text,text)'::regprocedure and md5(prosrc)='d6eaa201f134880f7d5c7815e3d60084' and prosecdef)
  or to_regclass('app_private.skyway_portal_receipts') is not null
 then raise exception 'Portal preconditions changed. Check original runtime before installing.';end if;
 if exists(select 1 from (values
    ('public.acknowledge_1v1_attacks(uuid,uuid[])','c2593a3b9783fb2cda3052d24166345b'),
    ('public.acknowledge_six_class_events(uuid,uuid[])','ed4c4525aa5657498928c7bb4fb379a8'),
    ('public.activate_1v1_katana(uuid)','3d41309358c074ed2ca23b149fd6ec11'),
    ('public.activate_1v1_mirage(uuid,integer)','a458800966c37f454a491694f5c03cb5'),
    ('public.activate_1v1_zenith_time_stop(uuid,bigint)','dff92662c187ba4ef6feb92fae0e91c9'),
    ('public.activate_mastery_quest(text)','f1a39339e7e93d4291d154aaf9c63ae7'),
    ('public.admin_command_suggestions(text,text,uuid,integer)','dd2f1a8e2307f138e0b4d95889edf0e7'),
    ('public.admin_execute_player_command(text,uuid,text,text,text,bigint,text[],uuid,bigint,boolean,bigint,text,text)','d2fa30634628e09ce8fa1cc756dbd934'),
    ('public.admin_get_player(uuid)','f6ac5028690790772aec66763886cccd'),
    ('public.admin_get_player_record(uuid)','f6ac5028690790772aec66763886cccd'),
    ('public.admin_give_catalog_v1(uuid,text,text)','43d25d29d98bb9d6e53f3cd134f7fb25'),
    ('public.admin_player_command_v23(text,uuid,text,text,text,bigint,text[],uuid,bigint,boolean,bigint,text,text)','d2fa30634628e09ce8fa1cc756dbd934'),
    ('public.admin_player_command_v24(text,uuid,text,text,text,bigint,text[],uuid,bigint,boolean,bigint,text,text)','d2fa30634628e09ce8fa1cc756dbd934'),
    ('public.admin_player_search(text,integer)','884b40c2f568e30dc7f70ac6cd15d534'),
    ('public.admin_set_account_playtime_v1(uuid,integer,text)','187ca9078a59736bcb31f7268f253fa5'),
    ('public.admin_unban_player(uuid,text,text)','b2286b261832bd4f6ce04a06e4eee34a'),
    ('public.apply_1v1_mirage_damage(uuid,numeric)','97b75dc3a41f201ac4d1b1b063b27062'),
    ('public.apply_mastery_heal(uuid,uuid,text)','12edd29ba178c39e8278fc9d9d4a4701'),
    ('public.award_1v1_mushroom(uuid,integer,text)','fbaf3a5d305ea2c14a9463950b0f1a16'),
    ('public.award_completed_run_v2(uuid,bigint,text)','a19f2de6d57274bff6598c3369bdbbab'),
    ('public.ban_1v1_map(uuid,text)','6c7fccb1922033183b3b42946821f681'),
    ('public.begin_mastery_session(uuid,text,text,text)','a5bc6005466018036b83b47f5cef31e7'),
    ('public.begin_mastery_smoke_charge(uuid,uuid)','279bae5a9f74df80d7cee235ec9daf9b'),
    ('public.begin_photon_character_run(text)','f1a39339e7e93d4291d154aaf9c63ae7'),
    ('public.bind_six_class_run_v1(uuid,text,text)','cc6c040931de439ee8bd22b6c1188908'),
    ('public.choose_1v1_character(uuid,text)','644c354c22fd1ca57cd63dd5b91b719d'),
    ('public.claim_mastery_blue_gem(uuid,text)','4c5d69430c0787dd0757b64b15688474'),
    ('public.claim_player_gem(uuid,text)','4c5d69430c0787dd0757b64b15688474'),
    ('public.consume_1v1_heatfeast(uuid,integer)','5bcd2a71dd176ae41ae8321c9c073213'),
    ('public.credit_mastery_events(uuid,jsonb)','56ef0a2b456def09dcfbc0222fb46d78'),
    ('public.discard_1v1_gambit_cards(uuid,text[])','b583bddb2a7884667e9b5e8311740ce0'),
    ('public.draw_1v1_gambit_wave(uuid,integer)','d81e1bb6cbe213b744ad6587adee39ec'),
    ('public.equip_photon_character(text)','f1a39339e7e93d4291d154aaf9c63ae7'),
    ('public.extract_items(integer,text)','fc2054d27ca01d84eaa7770bf8d1f377'),
    ('public.finish_mastery_trial(uuid)','1752ee167ae7221a52fd57e231582eed'),
    ('public.finish_photon_character_run(uuid,numeric,integer,integer)','a985f42c107bd4cc77e3a726cb6d9112'),
    ('public.finish_six_class_run_v1(uuid)','05ce87463c2988a34f4258f77353691b'),
    ('public.get_1v1_ability_state(uuid)','3d41309358c074ed2ca23b149fd6ec11'),
    ('public.get_1v1_gambit_state(uuid)','3d41309358c074ed2ca23b149fd6ec11'),
    ('public.get_1v1_leaderboard(integer,integer)','2912781dc7234b7d1780c9c1c4ad9658'),
    ('public.get_1v1_state(uuid)','3d41309358c074ed2ca23b149fd6ec11'),
    ('public.get_admin_ban_appeals(text)','28db7bf430ae50062641c282e9f142fb'),
    ('public.get_admin_reports()','d41d8cd98f00b204e9800998ecf8427e'),
    ('public.get_admin_role()','d41d8cd98f00b204e9800998ecf8427e'),
    ('public.get_leaderboard()','d41d8cd98f00b204e9800998ecf8427e'),
    ('public.get_mastery_profile()','d41d8cd98f00b204e9800998ecf8427e'),
    ('public.get_mastery_salve_uses(uuid)','d6150efbf97190755132465ea692b7ae'),
    ('public.get_mastery_smoke_effect(uuid)','3d41309358c074ed2ca23b149fd6ec11'),
    ('public.get_my_pixel_identity()','d41d8cd98f00b204e9800998ecf8427e'),
    ('public.get_photon_fury_profile()','d41d8cd98f00b204e9800998ecf8427e'),
    ('public.get_photon_race_profile()','d41d8cd98f00b204e9800998ecf8427e'),
    ('public.get_photon_race_state(uuid)','3d41309358c074ed2ca23b149fd6ec11'),
    ('public.get_player_account_preferences(uuid)','b1dfd95b7774cc20652c332e1eccf054'),
    ('public.get_player_progression()','d41d8cd98f00b204e9800998ecf8427e'),
    ('public.get_rotating_mode()','d41d8cd98f00b204e9800998ecf8427e'),
    ('public.is_admin()','d41d8cd98f00b204e9800998ecf8427e'),
    ('public.join_1v1_queue(text)','9340aad182c3008b12645e45ad44bc8b'),
    ('public.join_photon_race()','d41d8cd98f00b204e9800998ecf8427e'),
    ('public.leave_1v1()','d41d8cd98f00b204e9800998ecf8427e'),
    ('public.leave_photon_race(uuid)','3d41309358c074ed2ca23b149fd6ec11'),
    ('public.list_admins()','d41d8cd98f00b204e9800998ecf8427e'),
    ('public.manage_admin(text,text)','13d99935403350ed44472f7f0b65ffe2'),
    ('public.purchase_1v1_comet_removal(uuid,text,text)','a9c1163a2bf3d7fd3e44b1403005ccfd'),
    ('public.purchase_catalog_item(text)','94cafec71ba5fce6964ecfe42220f8c1'),
    ('public.purchase_mastery_quest(text)','f1a39339e7e93d4291d154aaf9c63ae7'),
    ('public.record_1v1_ruins_pumpkin(uuid,integer,boolean)','cbe42ccb4024b2768e1c7518c8ce50e0'),
    ('public.record_1v1_terminal_contact(uuid,text,text)','583fa1c19b159382c6ce586d579623b9'),
    ('public.record_six_class_run_v1(uuid,uuid,jsonb)','b37c302c1551116bf7686b39bc822e51'),
    ('public.redeem_1v1_comet_removal(uuid,uuid,text)','c52261bc451b12ea17ef9a8337e34a10'),
    ('public.reflect_1v1_attack(uuid,text,text)','570c644b6521e38822c25ff2142848fe'),
    ('public.reflect_1v1_attack(uuid,text,text,uuid)','601607dd4aaa34b9907259fcaae67cb6'),
    ('public.reset_endless_gem_streak(uuid)','05ce87463c2988a34f4258f77353691b'),
    ('public.resolve_ban_appeal(bigint,text,text)','6138be9de809573cc1c7943653c2e10e'),
    ('public.resolve_player_report(bigint)','791d9fbb66db3277b4be19ed24c0e1fe'),
    ('public.select_cartographer_map_v1(uuid,text)','6c7fccb1922033183b3b42946821f681'),
    ('public.send_1v1_attack(uuid,text,integer)','85d7ac6b5cbf87a037910ba801350087'),
    ('public.set_1v1_terminal_facing(uuid,integer)','834273d1cc3dfa410a34640b6774b0f1'),
    ('public.set_endless_randomizer(boolean)','db761ab7a30c9fb566494ffe65fef821'),
    ('public.set_loadout(text,text)','302b47fdde5e4b788ca79de278494f2c'),
    ('public.set_mastery_guard_mode(uuid,boolean)','37b51706b9b4e6923c4aee33fb772107'),
    ('public.set_mastery_toggle(text,text,boolean)','94baa97e9d575e35d9b30945b18ffbf5'),
    ('public.set_player_account_preferences(uuid,bigint,text,text,text,double precision,double precision)','4164484b109fa5e5e7c23cec9a9cf814'),
    ('public.set_player_flair(text)','3faaf892d4823b9dea431fa3ae55d2b3'),
    ('public.set_player_username(text)','1eec1f35d1a8239aa64a4ca1f8def27c'),
    ('public.settle_solo_run_v1(uuid,jsonb)','79b8545217599159a1c90c12f736a2a3'),
    ('public.six_class_ability_v1(uuid,uuid,text,jsonb)','1d78f3cdb7f146675e70c3ede644d1cb'),
    ('public.six_class_checkpoint_v1(uuid,uuid,jsonb)','83dcd5b5b1e4fc4de1caa49fac6dcdbd'),
    ('public.start_progression_run()','d41d8cd98f00b204e9800998ecf8427e'),
    ('public.start_solo_run_v1(uuid)','374a0ff35abbf9410ab53c153b87ce68'),
    ('public.step_photon_race(uuid,uuid,integer)','2a4e680c59ba6a75db5af54d25990ee3'),
    ('public.sync_1v1_intermission_coins(uuid,text[])','6c863292fc858aa1efc36c92c134b76f'),
    ('public.sync_1v1_progression(uuid,integer,boolean)','5135c6145916f3b386c10851fec604c5'),
    ('public.sync_1v1_score(uuid,bigint)','dff92662c187ba4ef6feb92fae0e91c9'),
    ('public.sync_progression_run(uuid,integer,boolean)','cc81980719633ba0983525e890400354'),
    ('public.unlock_photon_fury()','d41d8cd98f00b204e9800998ecf8427e'),
    ('public.unlock_photon_race()','d41d8cd98f00b204e9800998ecf8427e'),
    ('public.unlock_ranked_1v1()','d41d8cd98f00b204e9800998ecf8427e'),
    ('public.update_1v1_position(uuid,integer)','a458800966c37f454a491694f5c03cb5'),
    ('public.update_1v1_state(uuid,numeric,integer,bigint,text)','be1f74594e6265f25034538613b148d2'),
    ('public.update_1v1_terminal_state(uuid,numeric,integer,bigint,text,numeric)','44ebc62e2e3d117e8e044c4d31f33dad'),
    ('public.use_1v1_terminal_sword(uuid)','3d41309358c074ed2ca23b149fd6ec11'),
    ('public.use_mastery_smoke(uuid,integer,uuid)','df46c6036b9dc7c276b904be07b4a5a8')
 ) as r(signature,arg_hash) left join pg_proc p on p.oid=to_regprocedure(r.signature)
 where p.oid is null or not p.prosecdef or p.proowner<>'neondb_owner'::regrole
  or md5(pg_get_function_identity_arguments(p.oid))<>r.arg_hash
  or not has_function_privilege('authenticated',p.oid,'execute')
  or (p.prosrc not ilike '%require_pixel_runtime%' and p.prosrc not ilike '%pixel_runtime_admitted%'))
 then raise exception 'A Skyway action or the authenticated grant changed';end if;
end $install$;

-- This ledger is private, has no access tokens and contains no payloads.
-- Each receipt is usable only in its original transaction. Rolling that
-- transaction back also rolls back every associated game effect.
create table app_private.skyway_portal_receipts(
 nonce uuid primary key,
 tx text not null,
 player uuid not null,
 subject uuid not null,
 epoch bigint not null,
 device_hash bytea not null,
 expires_at timestamptz not null
);
create index skyway_portal_receipt_ends on app_private.skyway_portal_receipts(expires_at);
revoke all on table app_private.skyway_portal_receipts from public,anon,anonymous,authenticated,skyway_server_api,skyway_server_runtime;
alter table app_private.skyway_portal_receipts enable row level security;

create function app_private.skyway_portal_live(u uuid, j uuid)
 returns boolean language sql security definer stable set search_path='' as $live$
 select session_user='skyway_server_runtime' and exists(
   select from app_private.skyway_portal_receipts r
    join app_private.pixel_links l on l.user_id=r.player and l.subject=r.subject
    join neon_auth."user" a on a.id=l.user_id
   where r.tx=pg_current_xact_id()::text and r.nonce=j and r.player=u
    and r.expires_at>clock_timestamp() and l.credential_version=r.epoch
    and l.issuer='https://pixel-pulse-websites.vercel.app/api/sso'
    and l.email_verified is true and a."emailVerified" is true
    and app_private.pixel_native_admission(u)
    and not app_private.has_active_ban(u,'account',null)
    and not exists(select from public.player_devices d where d.token_hash=r.device_hash
         and app_private.has_active_ban(u,'device',d.id))
 );
$live$;
revoke all on function app_private.skyway_portal_live(uuid,uuid) from public,anon,anonymous,authenticated,skyway_server_api,skyway_server_runtime;

-- This is the installed Track and Field function with one new, scoped
-- branch. A native JWT or a Data API client cannot mint the transaction.
CREATE OR REPLACE FUNCTION app_private.pixel_runtime_admitted()
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare claims jsonb:=auth.jwt();u uuid:=auth.uid();stamp numeric:=extract(epoch from clock_timestamp());cv numeric;
begin
 if u is null or jsonb_typeof(claims)<>'object' or claims->>'sub' is distinct from u::text then return false;end if;
 if claims->>'iss'='https://ep-tiny-tooth-ax0800jo.neonauth.c-4.us-east-2.aws.neon.tech' then
   if claims?'skyway_auth' or claims?'pixel_subject' or claims?'pixel_session_hash' or claims?'pixel_credential_version' then return false;end if;
   return app_private.pixel_native_admission(u);
 end if;
 if claims->>'iss'='https://pixel-pulse-websites.vercel.app/api/sso' and
    claims->>'skyway_auth'='pixel-portal-transaction-v1' and session_user='skyway_server_runtime' then
   return app_private.skyway_portal_live(u,(claims->>'jti')::uuid);
 end if;
 return false;
exception when invalid_text_representation or numeric_value_out_of_range then return false;
end $function$;

-- Direct table requests are fixed projections at the same player boundary
-- as the game's authenticated RLS policies. All other commands call the
-- original typed functions, including their role, ban, and gameplay checks.
create function app_private.skyway_portal_call(u uuid, device text, cmd jsonb)
 returns jsonb language plpgsql security definer set search_path='' as $call$
declare op text:=cmd->>'name';args jsonb:=cmd->'args';answer jsonb;
begin
 if u is null or u is distinct from auth.uid() or
   jsonb_typeof(cmd) is distinct from 'object' or cmd-array['name','args']<>'{}'::jsonb or
   jsonb_typeof(args) is distinct from 'object' or jsonb_typeof(cmd->'name') is distinct from 'string'
 then raise exception 'Invalid Skyway command' using errcode='22023';end if;
 perform app_private.require_pixel_runtime();
 if op='award_completed_run' then op:='award_completed_run_v2';end if;
 case
    when op='player_stats' and args='{}'::jsonb then
      select jsonb_build_object('total_gems',s.total_gems,'high_score',s.high_score,'stardust',s.stardust)
      into answer from public.player_stats s where s.user_id=u;
    when op='player_profiles' and args='{}'::jsonb then
      select jsonb_build_object('username',p.username,'username_changed_at',p.username_changed_at)
      into answer from public.player_profiles p where p.user_id=u;
    when op='player_unlocks' and args='{}'::jsonb then
      select coalesce(jsonb_agg(jsonb_build_object('item_key',i.item_key,'item_type',i.item_type,'rarity',i.rarity)),'[]')
      into answer from public.player_unlocks i where i.user_id=u;
    when op='player_loadouts' and args='{}'::jsonb then
      select to_jsonb(l) into answer from public.player_loadouts l where l.user_id=u;
    when op='extraction_catalog' and args='{}'::jsonb then
      select coalesce(jsonb_agg(jsonb_build_object('item_key',i.item_key,'item_type',i.item_type,
       'rarity',i.rarity,'display_name',i.display_name,'extractable',i.extractable)),'[]')
      into answer from public.extraction_catalog i where i.active;
    when op='register_player_device' and args='{}'::jsonb then
      -- No browser-supplied installation, device, or override is accepted.
      if not has_function_privilege('authenticated','public.register_player_device(text,text)'::regprocedure,'execute')
      then raise exception 'Installation checks unavailable' using errcode='42501';end if;
      answer:=public.register_player_device(device,'Pixel Pulse');
    when op='acknowledge_1v1_attacks' and args-array['p_match_id','p_attack_ids']::text[]='{}'::jsonb and args ?& array['p_match_id','p_attack_ids']::text[] then
      if not has_function_privilege('authenticated','public.acknowledge_1v1_attacks(uuid,uuid[])'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.acknowledge_1v1_attacks(a.p_match_id,a.p_attack_ids)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_attack_ids uuid[]);
    when op='acknowledge_six_class_events' and args-array['p_match_id','p_event_ids']::text[]='{}'::jsonb and args ?& array['p_match_id','p_event_ids']::text[] then
      if not has_function_privilege('authenticated','public.acknowledge_six_class_events(uuid,uuid[])'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      perform public.acknowledge_six_class_events(a.p_match_id,a.p_event_ids) from jsonb_to_record(args) as a(p_match_id uuid,p_event_ids uuid[]); answer:='null'::jsonb;
    when op='activate_1v1_katana' and args-array['p_match_id']::text[]='{}'::jsonb and args ?& array['p_match_id']::text[] then
      if not has_function_privilege('authenticated','public.activate_1v1_katana(uuid)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.activate_1v1_katana(a.p_match_id)) into answer from jsonb_to_record(args) as a(p_match_id uuid);
    when op='activate_1v1_mirage' and args-array['p_match_id','p_lane_index']::text[]='{}'::jsonb and args ?& array['p_match_id','p_lane_index']::text[] then
      if not has_function_privilege('authenticated','public.activate_1v1_mirage(uuid,integer)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.activate_1v1_mirage(a.p_match_id,a.p_lane_index)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_lane_index integer);
    when op='activate_1v1_zenith_time_stop' and args-array['p_match_id','p_score']::text[]='{}'::jsonb and args ?& array['p_match_id','p_score']::text[] then
      if not has_function_privilege('authenticated','public.activate_1v1_zenith_time_stop(uuid,bigint)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.activate_1v1_zenith_time_stop(a.p_match_id,a.p_score)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_score bigint);
    when op='activate_mastery_quest' and args-array['p_character_key']::text[]='{}'::jsonb and args ?& array['p_character_key']::text[] then
      if not has_function_privilege('authenticated','public.activate_mastery_quest(text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.activate_mastery_quest(a.p_character_key)) into answer from jsonb_to_record(args) as a(p_character_key text);
    when op='admin_command_suggestions' and args-array['p_fragment','p_kind','p_selected_user_id','p_limit']::text[]='{}'::jsonb then
      if not has_function_privilege('authenticated','public.admin_command_suggestions(text,text,uuid,integer)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.admin_command_suggestions(case when args?'p_fragment' then a.p_fragment else ''::text end,case when args?'p_kind' then a.p_kind else NULL::text end,case when args?'p_selected_user_id' then a.p_selected_user_id else NULL::uuid end,case when args?'p_limit' then a.p_limit else 12 end)) into answer from jsonb_to_record(args) as a(p_fragment text,p_kind text,p_selected_user_id uuid,p_limit integer);
    when op='admin_execute_player_command' and args-array['p_action','p_target_user_id','p_item_kind','p_item_key','p_stat_key','p_value','p_ban_scopes','p_device_id','p_duration_seconds','p_permanent','p_ban_id','p_reason','p_command_text']::text[]='{}'::jsonb and args ?& array['p_action','p_target_user_id']::text[] then
      if not has_function_privilege('authenticated','public.admin_execute_player_command(text,uuid,text,text,text,bigint,text[],uuid,bigint,boolean,bigint,text,text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.admin_execute_player_command(a.p_action,a.p_target_user_id,case when args?'p_item_kind' then a.p_item_kind else NULL::text end,case when args?'p_item_key' then a.p_item_key else NULL::text end,case when args?'p_stat_key' then a.p_stat_key else NULL::text end,case when args?'p_value' then a.p_value else NULL::bigint end,case when args?'p_ban_scopes' then a.p_ban_scopes else NULL::text[] end,case when args?'p_device_id' then a.p_device_id else NULL::uuid end,case when args?'p_duration_seconds' then a.p_duration_seconds else NULL::bigint end,case when args?'p_permanent' then a.p_permanent else false end,case when args?'p_ban_id' then a.p_ban_id else NULL::bigint end,case when args?'p_reason' then a.p_reason else NULL::text end,case when args?'p_command_text' then a.p_command_text else NULL::text end)) into answer from jsonb_to_record(args) as a(p_action text,p_target_user_id uuid,p_item_kind text,p_item_key text,p_stat_key text,p_value bigint,p_ban_scopes text[],p_device_id uuid,p_duration_seconds bigint,p_permanent boolean,p_ban_id bigint,p_reason text,p_command_text text);
    when op='admin_get_player' and args-array['p_user_id']::text[]='{}'::jsonb and args ?& array['p_user_id']::text[] then
      if not has_function_privilege('authenticated','public.admin_get_player(uuid)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.admin_get_player(a.p_user_id)) into answer from jsonb_to_record(args) as a(p_user_id uuid);
    when op='admin_get_player_record' and args-array['p_user_id']::text[]='{}'::jsonb and args ?& array['p_user_id']::text[] then
      if not has_function_privilege('authenticated','public.admin_get_player_record(uuid)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.admin_get_player_record(a.p_user_id)) into answer from jsonb_to_record(args) as a(p_user_id uuid);
    when op='admin_give_catalog_v1' and args-array['p_target_user_id','p_item_kind','p_command_text']::text[]='{}'::jsonb and args ?& array['p_target_user_id','p_item_kind']::text[] then
      if not has_function_privilege('authenticated','public.admin_give_catalog_v1(uuid,text,text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.admin_give_catalog_v1(a.p_target_user_id,a.p_item_kind,case when args?'p_command_text' then a.p_command_text else NULL::text end)) into answer from jsonb_to_record(args) as a(p_target_user_id uuid,p_item_kind text,p_command_text text);
    when op='admin_player_command_v23' and args-array['p_action','p_target_user_id','p_item_kind','p_item_key','p_stat_key','p_value','p_ban_scopes','p_device_id','p_duration_seconds','p_permanent','p_ban_id','p_reason','p_command_text']::text[]='{}'::jsonb and args ?& array['p_action','p_target_user_id']::text[] then
      if not has_function_privilege('authenticated','public.admin_player_command_v23(text,uuid,text,text,text,bigint,text[],uuid,bigint,boolean,bigint,text,text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.admin_player_command_v23(a.p_action,a.p_target_user_id,case when args?'p_item_kind' then a.p_item_kind else NULL::text end,case when args?'p_item_key' then a.p_item_key else NULL::text end,case when args?'p_stat_key' then a.p_stat_key else NULL::text end,case when args?'p_value' then a.p_value else NULL::bigint end,case when args?'p_ban_scopes' then a.p_ban_scopes else NULL::text[] end,case when args?'p_device_id' then a.p_device_id else NULL::uuid end,case when args?'p_duration_seconds' then a.p_duration_seconds else NULL::bigint end,case when args?'p_permanent' then a.p_permanent else false end,case when args?'p_ban_id' then a.p_ban_id else NULL::bigint end,case when args?'p_reason' then a.p_reason else NULL::text end,case when args?'p_command_text' then a.p_command_text else NULL::text end)) into answer from jsonb_to_record(args) as a(p_action text,p_target_user_id uuid,p_item_kind text,p_item_key text,p_stat_key text,p_value bigint,p_ban_scopes text[],p_device_id uuid,p_duration_seconds bigint,p_permanent boolean,p_ban_id bigint,p_reason text,p_command_text text);
    when op='admin_player_command_v24' and args-array['p_action','p_target_user_id','p_item_kind','p_item_key','p_stat_key','p_value','p_ban_scopes','p_device_id','p_duration_seconds','p_permanent','p_ban_id','p_reason','p_command_text']::text[]='{}'::jsonb and args ?& array['p_action','p_target_user_id']::text[] then
      if not has_function_privilege('authenticated','public.admin_player_command_v24(text,uuid,text,text,text,bigint,text[],uuid,bigint,boolean,bigint,text,text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.admin_player_command_v24(a.p_action,a.p_target_user_id,case when args?'p_item_kind' then a.p_item_kind else NULL::text end,case when args?'p_item_key' then a.p_item_key else NULL::text end,case when args?'p_stat_key' then a.p_stat_key else NULL::text end,case when args?'p_value' then a.p_value else NULL::bigint end,case when args?'p_ban_scopes' then a.p_ban_scopes else NULL::text[] end,case when args?'p_device_id' then a.p_device_id else NULL::uuid end,case when args?'p_duration_seconds' then a.p_duration_seconds else NULL::bigint end,case when args?'p_permanent' then a.p_permanent else false end,case when args?'p_ban_id' then a.p_ban_id else NULL::bigint end,case when args?'p_reason' then a.p_reason else NULL::text end,case when args?'p_command_text' then a.p_command_text else NULL::text end)) into answer from jsonb_to_record(args) as a(p_action text,p_target_user_id uuid,p_item_kind text,p_item_key text,p_stat_key text,p_value bigint,p_ban_scopes text[],p_device_id uuid,p_duration_seconds bigint,p_permanent boolean,p_ban_id bigint,p_reason text,p_command_text text);
    when op='admin_player_search' and args-array['p_query','p_limit']::text[]='{}'::jsonb and args ?& array['p_query']::text[] then
      if not has_function_privilege('authenticated','public.admin_player_search(text,integer)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) into answer from jsonb_to_record(args) as a(p_query text,p_limit integer), lateral public.admin_player_search(a.p_query,case when args?'p_limit' then a.p_limit else 20 end) as x;
    when op='admin_set_account_playtime_v1' and args-array['p_target_user_id','p_minutes','p_command_text']::text[]='{}'::jsonb and args ?& array['p_target_user_id','p_minutes']::text[] then
      if not has_function_privilege('authenticated','public.admin_set_account_playtime_v1(uuid,integer,text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.admin_set_account_playtime_v1(a.p_target_user_id,a.p_minutes,case when args?'p_command_text' then a.p_command_text else NULL::text end)) into answer from jsonb_to_record(args) as a(p_target_user_id uuid,p_minutes integer,p_command_text text);
    when op='admin_unban_player' and args-array['p_target_user_id','p_reason','p_command_text']::text[]='{}'::jsonb and args ?& array['p_target_user_id']::text[] then
      if not has_function_privilege('authenticated','public.admin_unban_player(uuid,text,text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.admin_unban_player(a.p_target_user_id,case when args?'p_reason' then a.p_reason else NULL::text end,case when args?'p_command_text' then a.p_command_text else NULL::text end)) into answer from jsonb_to_record(args) as a(p_target_user_id uuid,p_reason text,p_command_text text);
    when op='apply_1v1_mirage_damage' and args-array['p_match_id','p_damage']::text[]='{}'::jsonb and args ?& array['p_match_id','p_damage']::text[] then
      if not has_function_privilege('authenticated','public.apply_1v1_mirage_damage(uuid,numeric)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.apply_1v1_mirage_damage(a.p_match_id,a.p_damage)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_damage numeric);
    when op='apply_mastery_heal' and args-array['p_match_id','p_event_id','p_kind']::text[]='{}'::jsonb and args ?& array['p_match_id','p_event_id','p_kind']::text[] then
      if not has_function_privilege('authenticated','public.apply_mastery_heal(uuid,uuid,text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.apply_mastery_heal(a.p_match_id,a.p_event_id,a.p_kind)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_event_id uuid,p_kind text);
    when op='award_1v1_mushroom' and args-array['p_match_id','p_wave','p_pickup_id']::text[]='{}'::jsonb and args ?& array['p_match_id','p_wave','p_pickup_id']::text[] then
      if not has_function_privilege('authenticated','public.award_1v1_mushroom(uuid,integer,text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.award_1v1_mushroom(a.p_match_id,a.p_wave,a.p_pickup_id)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_wave integer,p_pickup_id text);
    when op='award_completed_run_v2' and args-array['p_run_id','p_score','p_scope']::text[]='{}'::jsonb and args ?& array['p_run_id','p_score','p_scope']::text[] then
      if not has_function_privilege('authenticated','public.award_completed_run_v2(uuid,bigint,text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.award_completed_run_v2(a.p_run_id,a.p_score,a.p_scope)) into answer from jsonb_to_record(args) as a(p_run_id uuid,p_score bigint,p_scope text);
    when op='ban_1v1_map' and args-array['p_match_id','p_map_key']::text[]='{}'::jsonb and args ?& array['p_match_id','p_map_key']::text[] then
      if not has_function_privilege('authenticated','public.ban_1v1_map(uuid,text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.ban_1v1_map(a.p_match_id,a.p_map_key)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_map_key text);
    when op='begin_mastery_session' and args-array['p_context_id','p_context_type','p_character_key','p_trial_key']::text[]='{}'::jsonb and args ?& array['p_context_id','p_context_type','p_character_key']::text[] then
      if not has_function_privilege('authenticated','public.begin_mastery_session(uuid,text,text,text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.begin_mastery_session(a.p_context_id,a.p_context_type,a.p_character_key,case when args?'p_trial_key' then a.p_trial_key else NULL::text end)) into answer from jsonb_to_record(args) as a(p_context_id uuid,p_context_type text,p_character_key text,p_trial_key text);
    when op='begin_mastery_smoke_charge' and args-array['p_match_id','p_action_id']::text[]='{}'::jsonb and args ?& array['p_match_id','p_action_id']::text[] then
      if not has_function_privilege('authenticated','public.begin_mastery_smoke_charge(uuid,uuid)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.begin_mastery_smoke_charge(a.p_match_id,a.p_action_id)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_action_id uuid);
    when op='begin_photon_character_run' and args-array['p_character_key']::text[]='{}'::jsonb and args ?& array['p_character_key']::text[] then
      if not has_function_privilege('authenticated','public.begin_photon_character_run(text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.begin_photon_character_run(a.p_character_key)) into answer from jsonb_to_record(args) as a(p_character_key text);
    when op='bind_six_class_run_v1' and args-array['p_run_id','p_mode','p_character_key']::text[]='{}'::jsonb and args ?& array['p_run_id','p_mode','p_character_key']::text[] then
      if not has_function_privilege('authenticated','public.bind_six_class_run_v1(uuid,text,text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.bind_six_class_run_v1(a.p_run_id,a.p_mode,a.p_character_key)) into answer from jsonb_to_record(args) as a(p_run_id uuid,p_mode text,p_character_key text);
    when op='choose_1v1_character' and args-array['p_match_id','p_character_key']::text[]='{}'::jsonb and args ?& array['p_match_id','p_character_key']::text[] then
      if not has_function_privilege('authenticated','public.choose_1v1_character(uuid,text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.choose_1v1_character(a.p_match_id,a.p_character_key)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_character_key text);
    when op='claim_mastery_blue_gem' and args-array['p_context_id','p_pickup_id']::text[]='{}'::jsonb and args ?& array['p_context_id','p_pickup_id']::text[] then
      if not has_function_privilege('authenticated','public.claim_mastery_blue_gem(uuid,text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.claim_mastery_blue_gem(a.p_context_id,a.p_pickup_id)) into answer from jsonb_to_record(args) as a(p_context_id uuid,p_pickup_id text);
    when op='claim_player_gem' and args-array['p_context_id','p_pickup_id']::text[]='{}'::jsonb and args ?& array['p_context_id','p_pickup_id']::text[] then
      if not has_function_privilege('authenticated','public.claim_player_gem(uuid,text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.claim_player_gem(a.p_context_id,a.p_pickup_id)) into answer from jsonb_to_record(args) as a(p_context_id uuid,p_pickup_id text);
    when op='consume_1v1_heatfeast' and args-array['p_match_id','p_amount']::text[]='{}'::jsonb and args ?& array['p_match_id']::text[] then
      if not has_function_privilege('authenticated','public.consume_1v1_heatfeast(uuid,integer)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.consume_1v1_heatfeast(a.p_match_id,case when args?'p_amount' then a.p_amount else 100 end)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_amount integer);
    when op='credit_mastery_events' and args-array['p_session_id','p_batch']::text[]='{}'::jsonb and args ?& array['p_session_id','p_batch']::text[] then
      if not has_function_privilege('authenticated','public.credit_mastery_events(uuid,jsonb)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.credit_mastery_events(a.p_session_id,a.p_batch)) into answer from jsonb_to_record(args) as a(p_session_id uuid,p_batch jsonb);
    when op='discard_1v1_gambit_cards' and args-array['p_match_id','p_card_ids']::text[]='{}'::jsonb and args ?& array['p_match_id','p_card_ids']::text[] then
      if not has_function_privilege('authenticated','public.discard_1v1_gambit_cards(uuid,text[])'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.discard_1v1_gambit_cards(a.p_match_id,a.p_card_ids)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_card_ids text[]);
    when op='draw_1v1_gambit_wave' and args-array['p_match_id','p_wave']::text[]='{}'::jsonb and args ?& array['p_match_id','p_wave']::text[] then
      if not has_function_privilege('authenticated','public.draw_1v1_gambit_wave(uuid,integer)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.draw_1v1_gambit_wave(a.p_match_id,a.p_wave)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_wave integer);
    when op='equip_photon_character' and args-array['p_character_key']::text[]='{}'::jsonb and args ?& array['p_character_key']::text[] then
      if not has_function_privilege('authenticated','public.equip_photon_character(text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.equip_photon_character(a.p_character_key)) into answer from jsonb_to_record(args) as a(p_character_key text);
    when op='extract_items' and args-array['pull_count','box_type']::text[]='{}'::jsonb and args ?& array['pull_count']::text[] then
      if not has_function_privilege('authenticated','public.extract_items(integer,text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.extract_items(a.pull_count,case when args?'box_type' then a.box_type else 'regular'::text end)) into answer from jsonb_to_record(args) as a(pull_count integer,box_type text);
    when op='finish_mastery_trial' and args-array['p_session_id']::text[]='{}'::jsonb and args ?& array['p_session_id']::text[] then
      if not has_function_privilege('authenticated','public.finish_mastery_trial(uuid)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.finish_mastery_trial(a.p_session_id)) into answer from jsonb_to_record(args) as a(p_session_id uuid);
    when op='finish_photon_character_run' and args-array['p_run_id','p_active_seconds','p_reflections','p_extra_points']::text[]='{}'::jsonb and args ?& array['p_run_id','p_active_seconds','p_reflections','p_extra_points']::text[] then
      if not has_function_privilege('authenticated','public.finish_photon_character_run(uuid,numeric,integer,integer)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.finish_photon_character_run(a.p_run_id,a.p_active_seconds,a.p_reflections,a.p_extra_points)) into answer from jsonb_to_record(args) as a(p_run_id uuid,p_active_seconds numeric,p_reflections integer,p_extra_points integer);
    when op='finish_six_class_run_v1' and args-array['p_run_id']::text[]='{}'::jsonb and args ?& array['p_run_id']::text[] then
      if not has_function_privilege('authenticated','public.finish_six_class_run_v1(uuid)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.finish_six_class_run_v1(a.p_run_id)) into answer from jsonb_to_record(args) as a(p_run_id uuid);
    when op='get_1v1_ability_state' and args-array['p_match_id']::text[]='{}'::jsonb and args ?& array['p_match_id']::text[] then
      if not has_function_privilege('authenticated','public.get_1v1_ability_state(uuid)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.get_1v1_ability_state(a.p_match_id)) into answer from jsonb_to_record(args) as a(p_match_id uuid);
    when op='get_1v1_gambit_state' and args-array['p_match_id']::text[]='{}'::jsonb and args ?& array['p_match_id']::text[] then
      if not has_function_privilege('authenticated','public.get_1v1_gambit_state(uuid)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.get_1v1_gambit_state(a.p_match_id)) into answer from jsonb_to_record(args) as a(p_match_id uuid);
    when op='get_1v1_leaderboard' and args-array['p_limit','p_offset']::text[]='{}'::jsonb then
      if not has_function_privilege('authenticated','public.get_1v1_leaderboard(integer,integer)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) into answer from jsonb_to_record(args) as a(p_limit integer,p_offset integer), lateral public.get_1v1_leaderboard(case when args?'p_limit' then a.p_limit else 50 end,case when args?'p_offset' then a.p_offset else 0 end) as x;
    when op='get_1v1_state' and args-array['p_match_id']::text[]='{}'::jsonb and args ?& array['p_match_id']::text[] then
      if not has_function_privilege('authenticated','public.get_1v1_state(uuid)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.get_1v1_state(a.p_match_id)) into answer from jsonb_to_record(args) as a(p_match_id uuid);
    when op='get_admin_ban_appeals' and args-array['p_status']::text[]='{}'::jsonb then
      if not has_function_privilege('authenticated','public.get_admin_ban_appeals(text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) into answer from jsonb_to_record(args) as a(p_status text), lateral public.get_admin_ban_appeals(case when args?'p_status' then a.p_status else 'pending'::text end) as x;
    when op='get_admin_reports' and args='{}'::jsonb then
      if not has_function_privilege('authenticated','public.get_admin_reports()'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) into answer from public.get_admin_reports() as x;
    when op='get_admin_role' and args='{}'::jsonb then
      if not has_function_privilege('authenticated','public.get_admin_role()'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.get_admin_role()) into answer;
    when op='get_leaderboard' and args='{}'::jsonb then
      if not has_function_privilege('authenticated','public.get_leaderboard()'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) into answer from public.get_leaderboard() as x;
    when op='get_mastery_profile' and args='{}'::jsonb then
      if not has_function_privilege('authenticated','public.get_mastery_profile()'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.get_mastery_profile()) into answer;
    when op='get_mastery_salve_uses' and args-array['p_context_id']::text[]='{}'::jsonb and args ?& array['p_context_id']::text[] then
      if not has_function_privilege('authenticated','public.get_mastery_salve_uses(uuid)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.get_mastery_salve_uses(a.p_context_id)) into answer from jsonb_to_record(args) as a(p_context_id uuid);
    when op='get_mastery_smoke_effect' and args-array['p_match_id']::text[]='{}'::jsonb and args ?& array['p_match_id']::text[] then
      if not has_function_privilege('authenticated','public.get_mastery_smoke_effect(uuid)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.get_mastery_smoke_effect(a.p_match_id)) into answer from jsonb_to_record(args) as a(p_match_id uuid);
    when op='get_my_pixel_identity' and args='{}'::jsonb then
      if not has_function_privilege('authenticated','public.get_my_pixel_identity()'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.get_my_pixel_identity()) into answer;
    when op='get_photon_fury_profile' and args='{}'::jsonb then
      if not has_function_privilege('authenticated','public.get_photon_fury_profile()'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.get_photon_fury_profile()) into answer;
    when op='get_photon_race_profile' and args='{}'::jsonb then
      if not has_function_privilege('authenticated','public.get_photon_race_profile()'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.get_photon_race_profile()) into answer;
    when op='get_photon_race_state' and args-array['p_match_id']::text[]='{}'::jsonb and args ?& array['p_match_id']::text[] then
      if not has_function_privilege('authenticated','public.get_photon_race_state(uuid)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.get_photon_race_state(a.p_match_id)) into answer from jsonb_to_record(args) as a(p_match_id uuid);
    when op='get_player_account_preferences' and args-array['p_expected_user']::text[]='{}'::jsonb and args ?& array['p_expected_user']::text[] then
      if not has_function_privilege('authenticated','public.get_player_account_preferences(uuid)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.get_player_account_preferences(a.p_expected_user)) into answer from jsonb_to_record(args) as a(p_expected_user uuid);
    when op='get_player_progression' and args='{}'::jsonb then
      if not has_function_privilege('authenticated','public.get_player_progression()'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.get_player_progression()) into answer;
    when op='get_rotating_mode' and args='{}'::jsonb then
      if not has_function_privilege('authenticated','public.get_rotating_mode()'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.get_rotating_mode()) into answer;
    when op='is_admin' and args='{}'::jsonb then
      if not has_function_privilege('authenticated','public.is_admin()'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.is_admin()) into answer;
    when op='join_1v1_queue' and args-array['p_mode']::text[]='{}'::jsonb and args ?& array['p_mode']::text[] then
      if not has_function_privilege('authenticated','public.join_1v1_queue(text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.join_1v1_queue(a.p_mode)) into answer from jsonb_to_record(args) as a(p_mode text);
    when op='join_photon_race' and args='{}'::jsonb then
      if not has_function_privilege('authenticated','public.join_photon_race()'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.join_photon_race()) into answer;
    when op='leave_1v1' and args='{}'::jsonb then
      if not has_function_privilege('authenticated','public.leave_1v1()'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.leave_1v1()) into answer;
    when op='leave_photon_race' and args-array['p_match_id']::text[]='{}'::jsonb and args ?& array['p_match_id']::text[] then
      if not has_function_privilege('authenticated','public.leave_photon_race(uuid)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.leave_photon_race(a.p_match_id)) into answer from jsonb_to_record(args) as a(p_match_id uuid);
    when op='list_admins' and args='{}'::jsonb then
      if not has_function_privilege('authenticated','public.list_admins()'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) into answer from public.list_admins() as x;
    when op='manage_admin' and args-array['target','admin_action']::text[]='{}'::jsonb and args ?& array['target','admin_action']::text[] then
      if not has_function_privilege('authenticated','public.manage_admin(text,text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      perform public.manage_admin(a.target,a.admin_action) from jsonb_to_record(args) as a(target text,admin_action text); answer:='null'::jsonb;
    when op='purchase_1v1_comet_removal' and args-array['p_match_id','p_purchase_id','p_obstacle_type']::text[]='{}'::jsonb and args ?& array['p_match_id','p_purchase_id','p_obstacle_type']::text[] then
      if not has_function_privilege('authenticated','public.purchase_1v1_comet_removal(uuid,text,text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.purchase_1v1_comet_removal(a.p_match_id,a.p_purchase_id,a.p_obstacle_type)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_purchase_id text,p_obstacle_type text);
    when op='purchase_catalog_item' and args-array['p_item_key']::text[]='{}'::jsonb and args ?& array['p_item_key']::text[] then
      if not has_function_privilege('authenticated','public.purchase_catalog_item(text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.purchase_catalog_item(a.p_item_key)) into answer from jsonb_to_record(args) as a(p_item_key text);
    when op='purchase_mastery_quest' and args-array['p_character_key']::text[]='{}'::jsonb and args ?& array['p_character_key']::text[] then
      if not has_function_privilege('authenticated','public.purchase_mastery_quest(text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.purchase_mastery_quest(a.p_character_key)) into answer from jsonb_to_record(args) as a(p_character_key text);
    when op='record_1v1_ruins_pumpkin' and args-array['p_match_id','p_wave','p_collected']::text[]='{}'::jsonb and args ?& array['p_match_id','p_wave','p_collected']::text[] then
      if not has_function_privilege('authenticated','public.record_1v1_ruins_pumpkin(uuid,integer,boolean)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.record_1v1_ruins_pumpkin(a.p_match_id,a.p_wave,a.p_collected)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_wave integer,p_collected boolean);
    when op='record_1v1_terminal_contact' and args-array['p_match_id','p_item_id','p_kind']::text[]='{}'::jsonb and args ?& array['p_match_id','p_item_id','p_kind']::text[] then
      if not has_function_privilege('authenticated','public.record_1v1_terminal_contact(uuid,text,text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.record_1v1_terminal_contact(a.p_match_id,a.p_item_id,a.p_kind)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_item_id text,p_kind text);
    when op='record_six_class_run_v1' and args-array['p_run_id','p_nonce','p_checkpoint']::text[]='{}'::jsonb and args ?& array['p_run_id','p_nonce','p_checkpoint']::text[] then
      if not has_function_privilege('authenticated','public.record_six_class_run_v1(uuid,uuid,jsonb)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.record_six_class_run_v1(a.p_run_id,a.p_nonce,a.p_checkpoint)) into answer from jsonb_to_record(args) as a(p_run_id uuid,p_nonce uuid,p_checkpoint jsonb);
    when op='redeem_1v1_comet_removal' and args-array['p_match_id','p_receipt_id','p_obstacle_id']::text[]='{}'::jsonb and args ?& array['p_match_id','p_receipt_id','p_obstacle_id']::text[] then
      if not has_function_privilege('authenticated','public.redeem_1v1_comet_removal(uuid,uuid,text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.redeem_1v1_comet_removal(a.p_match_id,a.p_receipt_id,a.p_obstacle_id)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_receipt_id uuid,p_obstacle_id text);
    when op='reflect_1v1_attack' and args-array['p_match_id','p_reflection_id','p_obstacle_type']::text[]='{}'::jsonb and args ?& array['p_match_id','p_reflection_id','p_obstacle_type']::text[] then
      if not has_function_privilege('authenticated','public.reflect_1v1_attack(uuid,text,text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.reflect_1v1_attack(a.p_match_id,a.p_reflection_id,a.p_obstacle_type)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_reflection_id text,p_obstacle_type text);
    when op='reflect_1v1_attack' and args-array['p_match_id','p_reflection_id','p_obstacle_type','p_source_attack_id']::text[]='{}'::jsonb and args ?& array['p_match_id','p_reflection_id','p_obstacle_type','p_source_attack_id']::text[] then
      if not has_function_privilege('authenticated','public.reflect_1v1_attack(uuid,text,text,uuid)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.reflect_1v1_attack(a.p_match_id,a.p_reflection_id,a.p_obstacle_type,a.p_source_attack_id)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_reflection_id text,p_obstacle_type text,p_source_attack_id uuid);
    when op='reset_endless_gem_streak' and args-array['p_run_id']::text[]='{}'::jsonb and args ?& array['p_run_id']::text[] then
      if not has_function_privilege('authenticated','public.reset_endless_gem_streak(uuid)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.reset_endless_gem_streak(a.p_run_id)) into answer from jsonb_to_record(args) as a(p_run_id uuid);
    when op='resolve_ban_appeal' and args-array['p_appeal_id','p_action','p_admin_note']::text[]='{}'::jsonb and args ?& array['p_appeal_id','p_action']::text[] then
      if not has_function_privilege('authenticated','public.resolve_ban_appeal(bigint,text,text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.resolve_ban_appeal(a.p_appeal_id,a.p_action,case when args?'p_admin_note' then a.p_admin_note else NULL::text end)) into answer from jsonb_to_record(args) as a(p_appeal_id bigint,p_action text,p_admin_note text);
    when op='resolve_player_report' and args-array['report_id']::text[]='{}'::jsonb and args ?& array['report_id']::text[] then
      if not has_function_privilege('authenticated','public.resolve_player_report(bigint)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      perform public.resolve_player_report(a.report_id) from jsonb_to_record(args) as a(report_id bigint); answer:='null'::jsonb;
    when op='select_cartographer_map_v1' and args-array['p_match_id','p_map_key']::text[]='{}'::jsonb and args ?& array['p_match_id','p_map_key']::text[] then
      if not has_function_privilege('authenticated','public.select_cartographer_map_v1(uuid,text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.select_cartographer_map_v1(a.p_match_id,a.p_map_key)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_map_key text);
    when op='send_1v1_attack' and args-array['p_match_id','p_obstacle_type','p_cost']::text[]='{}'::jsonb and args ?& array['p_match_id','p_obstacle_type']::text[] then
      if not has_function_privilege('authenticated','public.send_1v1_attack(uuid,text,integer)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.send_1v1_attack(a.p_match_id,a.p_obstacle_type,case when args?'p_cost' then a.p_cost else NULL::integer end)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_obstacle_type text,p_cost integer);
    when op='set_1v1_terminal_facing' and args-array['p_match_id','p_facing']::text[]='{}'::jsonb and args ?& array['p_match_id','p_facing']::text[] then
      if not has_function_privilege('authenticated','public.set_1v1_terminal_facing(uuid,integer)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.set_1v1_terminal_facing(a.p_match_id,a.p_facing)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_facing integer);
    when op='set_endless_randomizer' and args-array['p_enabled']::text[]='{}'::jsonb and args ?& array['p_enabled']::text[] then
      if not has_function_privilege('authenticated','public.set_endless_randomizer(boolean)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.set_endless_randomizer(a.p_enabled)) into answer from jsonb_to_record(args) as a(p_enabled boolean);
    when op='set_loadout' and args-array['p_slot','p_item']::text[]='{}'::jsonb and args ?& array['p_slot','p_item']::text[] then
      if not has_function_privilege('authenticated','public.set_loadout(text,text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      perform public.set_loadout(a.p_slot,a.p_item) from jsonb_to_record(args) as a(p_slot text,p_item text); answer:='null'::jsonb;
    when op='set_mastery_guard_mode' and args-array['p_context_id','p_enabled']::text[]='{}'::jsonb and args ?& array['p_context_id','p_enabled']::text[] then
      if not has_function_privilege('authenticated','public.set_mastery_guard_mode(uuid,boolean)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.set_mastery_guard_mode(a.p_context_id,a.p_enabled)) into answer from jsonb_to_record(args) as a(p_context_id uuid,p_enabled boolean);
    when op='set_mastery_toggle' and args-array['p_character_key','p_which','p_enabled']::text[]='{}'::jsonb and args ?& array['p_character_key','p_which','p_enabled']::text[] then
      if not has_function_privilege('authenticated','public.set_mastery_toggle(text,text,boolean)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.set_mastery_toggle(a.p_character_key,a.p_which,a.p_enabled)) into answer from jsonb_to_record(args) as a(p_character_key text,p_which text,p_enabled boolean);
    when op='set_player_account_preferences' and args-array['p_expected_user','p_expected_revision','p_avatar_color','p_avatar_font','p_soundtrack','p_music_volume','p_sfx_volume']::text[]='{}'::jsonb and args ?& array['p_expected_user','p_expected_revision','p_avatar_color','p_avatar_font','p_soundtrack','p_music_volume','p_sfx_volume']::text[] then
      if not has_function_privilege('authenticated','public.set_player_account_preferences(uuid,bigint,text,text,text,double precision,double precision)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.set_player_account_preferences(a.p_expected_user,a.p_expected_revision,a.p_avatar_color,a.p_avatar_font,a.p_soundtrack,a.p_music_volume,a.p_sfx_volume)) into answer from jsonb_to_record(args) as a(p_expected_user uuid,p_expected_revision bigint,p_avatar_color text,p_avatar_font text,p_soundtrack text,p_music_volume double precision,p_sfx_volume double precision);
    when op='set_player_flair' and args-array['p_flair_key']::text[]='{}'::jsonb and args ?& array['p_flair_key']::text[] then
      if not has_function_privilege('authenticated','public.set_player_flair(text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.set_player_flair(a.p_flair_key)) into answer from jsonb_to_record(args) as a(p_flair_key text);
    when op='set_player_username' and args-array['new_username']::text[]='{}'::jsonb and args ?& array['new_username']::text[] then
      if not has_function_privilege('authenticated','public.set_player_username(text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.set_player_username(a.new_username)) into answer from jsonb_to_record(args) as a(new_username text);
    when op='settle_solo_run_v1' and args-array['p_run_id','p_payload']::text[]='{}'::jsonb and args ?& array['p_run_id','p_payload']::text[] then
      if not has_function_privilege('authenticated','public.settle_solo_run_v1(uuid,jsonb)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.settle_solo_run_v1(a.p_run_id,a.p_payload)) into answer from jsonb_to_record(args) as a(p_run_id uuid,p_payload jsonb);
    when op='six_class_ability_v1' and args-array['p_match_id','p_command_id','p_action','p_values']::text[]='{}'::jsonb and args ?& array['p_match_id','p_command_id','p_action']::text[] then
      if not has_function_privilege('authenticated','public.six_class_ability_v1(uuid,uuid,text,jsonb)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.six_class_ability_v1(a.p_match_id,a.p_command_id,a.p_action,case when args?'p_values' then a.p_values else '{}'::jsonb end)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_command_id uuid,p_action text,p_values jsonb);
    when op='six_class_checkpoint_v1' and args-array['p_match_id','p_nonce','p_checkpoint']::text[]='{}'::jsonb and args ?& array['p_match_id','p_nonce','p_checkpoint']::text[] then
      if not has_function_privilege('authenticated','public.six_class_checkpoint_v1(uuid,uuid,jsonb)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.six_class_checkpoint_v1(a.p_match_id,a.p_nonce,a.p_checkpoint)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_nonce uuid,p_checkpoint jsonb);
    when op='start_progression_run' and args='{}'::jsonb then
      if not has_function_privilege('authenticated','public.start_progression_run()'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.start_progression_run()) into answer;
    when op='start_solo_run_v1' and args-array['p_nonce']::text[]='{}'::jsonb and args ?& array['p_nonce']::text[] then
      if not has_function_privilege('authenticated','public.start_solo_run_v1(uuid)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.start_solo_run_v1(a.p_nonce)) into answer from jsonb_to_record(args) as a(p_nonce uuid);
    when op='step_photon_race' and args-array['p_match_id','p_command_id','p_direction']::text[]='{}'::jsonb and args ?& array['p_match_id','p_command_id','p_direction']::text[] then
      if not has_function_privilege('authenticated','public.step_photon_race(uuid,uuid,integer)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.step_photon_race(a.p_match_id,a.p_command_id,a.p_direction)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_command_id uuid,p_direction integer);
    when op='sync_1v1_intermission_coins' and args-array['p_match_id','p_pickup_ids']::text[]='{}'::jsonb and args ?& array['p_match_id','p_pickup_ids']::text[] then
      if not has_function_privilege('authenticated','public.sync_1v1_intermission_coins(uuid,text[])'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.sync_1v1_intermission_coins(a.p_match_id,a.p_pickup_ids)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_pickup_ids text[]);
    when op='sync_1v1_progression' and args-array['p_match_id','p_wave','p_active']::text[]='{}'::jsonb and args ?& array['p_match_id','p_wave','p_active']::text[] then
      if not has_function_privilege('authenticated','public.sync_1v1_progression(uuid,integer,boolean)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.sync_1v1_progression(a.p_match_id,a.p_wave,a.p_active)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_wave integer,p_active boolean);
    when op='sync_1v1_score' and args-array['p_match_id','p_score']::text[]='{}'::jsonb and args ?& array['p_match_id','p_score']::text[] then
      if not has_function_privilege('authenticated','public.sync_1v1_score(uuid,bigint)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.sync_1v1_score(a.p_match_id,a.p_score)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_score bigint);
    when op='sync_progression_run' and args-array['p_run_id','p_wave','p_active']::text[]='{}'::jsonb and args ?& array['p_run_id','p_wave','p_active']::text[] then
      if not has_function_privilege('authenticated','public.sync_progression_run(uuid,integer,boolean)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.sync_progression_run(a.p_run_id,a.p_wave,a.p_active)) into answer from jsonb_to_record(args) as a(p_run_id uuid,p_wave integer,p_active boolean);
    when op='unlock_photon_fury' and args='{}'::jsonb then
      if not has_function_privilege('authenticated','public.unlock_photon_fury()'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.unlock_photon_fury()) into answer;
    when op='unlock_photon_race' and args='{}'::jsonb then
      if not has_function_privilege('authenticated','public.unlock_photon_race()'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.unlock_photon_race()) into answer;
    when op='unlock_ranked_1v1' and args='{}'::jsonb then
      if not has_function_privilege('authenticated','public.unlock_ranked_1v1()'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.unlock_ranked_1v1()) into answer;
    when op='update_1v1_position' and args-array['p_match_id','p_lane_index']::text[]='{}'::jsonb and args ?& array['p_match_id','p_lane_index']::text[] then
      if not has_function_privilege('authenticated','public.update_1v1_position(uuid,integer)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.update_1v1_position(a.p_match_id,a.p_lane_index)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_lane_index integer);
    when op='update_1v1_state' and args-array['p_match_id','p_hearts','p_wave','p_score','p_status']::text[]='{}'::jsonb and args ?& array['p_match_id','p_hearts','p_wave','p_score']::text[] then
      if not has_function_privilege('authenticated','public.update_1v1_state(uuid,numeric,integer,bigint,text)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.update_1v1_state(a.p_match_id,a.p_hearts,a.p_wave,a.p_score,case when args?'p_status' then a.p_status else 'playing'::text end)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_hearts numeric,p_wave integer,p_score bigint,p_status text);
    when op='update_1v1_terminal_state' and args-array['p_match_id','p_hearts','p_wave','p_score','p_status','p_sword_damage_seen']::text[]='{}'::jsonb and args ?& array['p_match_id','p_hearts','p_wave','p_score','p_status','p_sword_damage_seen']::text[] then
      if not has_function_privilege('authenticated','public.update_1v1_terminal_state(uuid,numeric,integer,bigint,text,numeric)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.update_1v1_terminal_state(a.p_match_id,a.p_hearts,a.p_wave,a.p_score,a.p_status,a.p_sword_damage_seen)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_hearts numeric,p_wave integer,p_score bigint,p_status text,p_sword_damage_seen numeric);
    when op='use_1v1_terminal_sword' and args-array['p_match_id']::text[]='{}'::jsonb and args ?& array['p_match_id']::text[] then
      if not has_function_privilege('authenticated','public.use_1v1_terminal_sword(uuid)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.use_1v1_terminal_sword(a.p_match_id)) into answer from jsonb_to_record(args) as a(p_match_id uuid);
    when op='use_mastery_smoke' and args-array['p_match_id','p_hold_seconds','p_action_id']::text[]='{}'::jsonb and args ?& array['p_match_id','p_hold_seconds','p_action_id']::text[] then
      if not has_function_privilege('authenticated','public.use_mastery_smoke(uuid,integer,uuid)'::regprocedure,'execute') then raise exception 'Skyway action unavailable' using errcode='42501'; end if;
      select to_jsonb(public.use_mastery_smoke(a.p_match_id,a.p_hold_seconds,a.p_action_id)) into answer from jsonb_to_record(args) as a(p_match_id uuid,p_hold_seconds integer,p_action_id uuid);
    else raise exception 'Unsupported Skyway action' using errcode='22023';
 end case;
 return answer;
end $call$;
revoke all on function app_private.skyway_portal_call(uuid,text,jsonb) from public,anon,anonymous,authenticated,skyway_server_api,skyway_server_runtime;

-- Only the original game's service calls these private routines. Email
-- locates possible accounts. Only a fresh verified session can bind one.
create function app_private.skyway_portal_candidate(address text)
 returns jsonb language sql stable security definer set search_path='' as $candidate$
 select jsonb_build_object(
   'id',a.id,'verified',a."emailVerified",
   'password',bool_or(p."providerId"='credential' and p.password is not null),
   'google',bool_or(p."providerId"='google'),
   'version',encode(extensions.digest(convert_to(jsonb_agg(jsonb_build_array(
     p.id,p."providerId",extract(epoch from case when p."providerId"='google' then p."createdAt" else p."updatedAt" end),
     a."emailVerified",app_private.pixel_native_credential_stamp(a.id)) order by p.id)::text,'UTF8'),'sha256'),'hex')
 )
 from neon_auth."user" a join neon_auth.account p on p."userId"=a.id
 where lower(btrim(a.email))=address and app_private.pixel_native_admission(a.id)
  and not app_private.has_active_ban(a.id,'account',null)
  and ((p."providerId"='credential' and p.password is not null) or p."providerId"='google')
  and not exists(select from app_private.pixel_links x where x.user_id=a.id or lower(trim(x.email))=address)
  and not exists(select from neon_auth."user" x where lower(trim(x.email))=address and x.id<>a.id)
 group by a.id,a."emailVerified" having count(distinct p."providerId")=count(*)
$candidate$;
revoke all on function app_private.skyway_portal_candidate(text) from public,anon,anonymous,authenticated,skyway_server_runtime,skyway_server_api;

create function app_private.skyway_portal_first(s uuid, cv bigint, device bytea, payload jsonb, expires timestamptz)
 returns jsonb language plpgsql security definer set search_path='' as $first$
declare
 p jsonb:=payload->'profile'; how text:=payload->>'action';
 address text:=lower(btrim(p->>'email')); proof uuid:=(p->>'proof_id')::uuid;
 proof_start timestamptz:=to_timestamp((p->>'authenticated')::bigint);
 proof_end timestamptz:=to_timestamp((p->>'deadline')::bigint/1000.0);
 native jsonb:=payload->'native'; player uuid; owner_ref uuid; current_owner jsonb;
 short_hash text:=encode(extensions.gen_random_bytes(32),'hex');
begin
 if session_user<>'skyway_server_runtime' or not app_private.pixel_valid_profile(p)
   or p->>'subject' is distinct from s::text or (p->>'credential_version')::bigint is distinct from cv
   or (p->>'email_verified')::boolean is not true or p->>'email' is distinct from address
   or proof is null or proof_start is null or proof_start>clock_timestamp() or proof_end is null or expires is null
   or proof_end>proof_start+interval '90 seconds' or expires>proof_end or clock_timestamp()>=expires
   or coalesce(p->>'flow','')!~'^[a-f0-9]{64}$' then raise exception 'Refresh your connection' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended('skyway-pixel:'||s::text,0));
 perform pg_advisory_xact_lock(hashtextextended('skyway-pixel-email:'||address,0));
 if exists(select from app_private.pixel_first_link_receipts where proof_jti=proof)
   or exists(select from app_private.pixel_links where subject=s or lower(trim(email))=address)
   or exists(select from public.player_devices d where d.token_hash=device
       and app_private.has_active_ban(null,'device',d.id))
 then raise exception 'Skyway connection changed' using errcode='23505';end if;
 if how='link' then
   player:=(native->>'id')::uuid;
   if player is null or native->>'session' is null then raise exception 'Existing player required' using errcode='42501';end if;
   perform pg_advisory_xact_lock(hashtextextended('skyway-pixel-native:'||player::text,0));
   perform 1 from neon_auth."user" where id=player and "emailVerified" and lower(btrim(email))=address for update;
   if not found then raise exception 'Verify both accounts' using errcode='42501';end if;
   perform 1 from neon_auth.session where "userId"=player and id::text=native->>'session' and
      "expiresAt">expires and "createdAt">=proof_start-interval '1 second' and "createdAt"<=clock_timestamp() for share;
   if not found then raise exception 'Verify your original account again' using errcode='42501';end if;
   perform 1 from neon_auth.account where "userId"=player and "providerId" in ('credential','google') for share;
   current_owner:=app_private.skyway_portal_candidate(address);
   if current_owner is null or current_owner->>'id' is distinct from player::text
     or (current_owner->>'verified')::boolean is not true
     or current_owner->>'version' is distinct from native->>'version'
   then raise exception 'Account ownership changed' using errcode='42501';end if;
 elsif how='create' and not (payload?'native') then
   if exists(select from neon_auth."user" where lower(trim(email))=address)
   then raise exception 'A player already exists' using errcode='23505';end if;
 else raise exception 'Invalid connection' using errcode='22023';end if;
 if clock_timestamp()>=expires then raise exception 'Confirmation expired' using errcode='42501';end if;

 -- Keep the game's username, uniqueness, reserved-account and permission
 -- checks. The legacy routine requires a hash. Remove the temporary row in
 -- the same transaction. No independent login can be used or committed.
 perform app_private.pixel_bind_account_v2(s,p->>'username',address,true,player,short_hash,how,
    (p->>'profile_version')::bigint,cv,false);
 select user_id into strict owner_ref from app_private.pixel_links
   where issuer='https://pixel-pulse-websites.vercel.app/api/sso' and subject=s and credential_version=cv and email_verified;
 if (player is not null and player<>owner_ref) or not app_private.pixel_native_admission(owner_ref)
    or app_private.has_active_ban(owner_ref,'account',null) then raise exception 'Account changed' using errcode='42501';end if;
 perform app_private.pixel_ensure_auth_identity(s,owner_ref);
 delete from app_private.pixel_sessions where token_hash=short_hash and subject=s;
 if not found then raise exception 'Player confirmation was not saved';end if;
 insert into app_private.pixel_first_link_receipts(proof_jti,subject,user_id,target_mode)
 values(proof,s,owner_ref,how);
 if clock_timestamp()>=expires then raise exception 'Confirmation expired' using errcode='42501';end if;
 return jsonb_build_object('state','ready');
end $first$;
revoke all on function app_private.skyway_portal_first(uuid,bigint,bytea,jsonb,timestamptz) from public,anon,anonymous,authenticated,skyway_server_api,skyway_server_runtime;

-- Single statement. All mutations, including the replay receipt, roll
-- back on any stale deadline, changed owner, or denied gameplay action.
create function app_private.skyway_portal(payload jsonb, trusted jsonb)
 returns jsonb language plpgsql security definer set search_path='' as $portal$
declare
 op text:=payload->>'kind';
 host text:='https://pixel-pulse-websites.vercel.app/api/sso';
 s uuid:=(trusted->>'subject')::uuid;
 cv bigint:=(trusted->>'epoch')::bigint;
 j uuid:=(trusted->>'nonce')::uuid;
 issued timestamptz:=to_timestamp((trusted->>'issued')::bigint);
 expires timestamptz:=to_timestamp((trusted->>'until')::bigint/1000.0);
 device text:=trusted->>'installation';
 h bytea:=extensions.digest(convert_to(device,'UTF8'),'sha256');
 link app_private.pixel_links%rowtype;
 member uuid; username text;
 candidate jsonb; address text:=payload->>'address';
 prior text:=current_setting('request.jwt.claims',true);
 item jsonb; out_item jsonb; answers jsonb:='[]';
begin
 if session_user<>'skyway_server_runtime' or op is null or op is distinct from trusted->>'operation'
    or issued is null or expires is null or clock_timestamp()<issued
    or clock_timestamp()>=expires or expires>issued+interval '5 seconds' or j is null
 then raise exception 'Session expired' using errcode='42501';end if;
 if op='availability' and payload='{"kind":"availability"}'::jsonb and s is null then
   -- No player, credential or database values leave this probe.
   perform set_config('request.jwt.claims','{"scope":"pixel-check"}',true);
   if (auth.jwt()->>'scope') is distinct from 'pixel-check' or auth.uid() is not null or
      not has_function_privilege('skyway_server_runtime','app_private.skyway_portal(jsonb,jsonb)','execute')
      or has_table_privilege('skyway_server_runtime','app_private.skyway_portal_receipts','select')
   then raise exception 'Runtime check unavailable';end if;
   perform set_config('request.jwt.claims',coalesce(nullif(prior,''),'{}'),true);
   return jsonb_build_object('ready',clock_timestamp()<expires);
 end if;
 if s is null or cv is null or cv not between 0 and 9007199254740991
    or device is null or device!~'^[a-f0-9]{64}$'
 then raise exception 'Invalid session' using errcode='42501';end if;
 if op='connect' then return app_private.skyway_portal_first(s,cv,h,payload,expires);end if;

 select * into link from app_private.pixel_links l where l.issuer=host and l.subject=s;
 if link.user_id is null then
   if op='lookup' then
     if address is null or address<>lower(btrim(address)) or length(address)>254 or address!~'^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
     then raise exception 'Verify your address' using errcode='42501';end if;
     candidate:=app_private.skyway_portal_candidate(address);
     if candidate is not null then
       return jsonb_build_object('state',case when (candidate->>'verified')::boolean then 'native'
         when (candidate->>'password')::boolean then 'unverified' else 'conflict' end, 'candidate',candidate);
     end if;
     if exists(select from neon_auth."user" where lower(btrim(email))=address)
        or exists(select from app_private.pixel_links where lower(btrim(email))=address or subject=s)
     then return '{"state":"conflict"}';end if;
     return '{"state":"new"}';
   end if;
   return '{"state":"connect"}';
 end if;
 if op in ('lookup','session') and cv>link.credential_version then
   -- Only an authenticated current Pixel epoch can retire an older binding.
   -- No update to a credential or username is performed here.
   if not app_private.pixel_native_admission(link.user_id) or not link.email_verified or
      not exists(select from neon_auth."user" a where a.id=link.user_id and a."emailVerified") or
      app_private.has_active_ban(link.user_id,'account',null) or
      exists(select from public.player_devices d where d.token_hash=h and app_private.has_active_ban(link.user_id,'device',d.id))
   then raise exception 'Player unavailable' using errcode='42501';end if;
   perform app_private.pixel_retire_credentials(s,cv);
 end if;
 select l.user_id,l.username into member,username
 from app_private.pixel_links l join neon_auth."user" a on a.id=l.user_id
 where l.issuer=host and l.subject=s and l.credential_version=cv and l.email_verified and a."emailVerified"
   and app_private.pixel_native_admission(l.user_id)
   and not app_private.has_active_ban(l.user_id,'account',null)
   and not exists(select from public.player_devices d where d.token_hash=h and app_private.has_active_ban(l.user_id,'device',d.id))
 for share of l,a;
 if member is null or member<>link.user_id or clock_timestamp()>=expires
 then raise exception 'Player unavailable' using errcode='42501';end if;
 if op='lookup' then return '{"state":"ready"}';end if;
 if op='session' then return jsonb_build_object('state','ready','player',jsonb_build_object('id',member,'name',username));end if;
 if op<>'game' or payload->>'player' is distinct from member::text
    or jsonb_typeof(payload->'calls') is distinct from 'array' or jsonb_array_length(payload->'calls') not between 1 and 12
 then raise exception 'Invalid command' using errcode='42501';end if;
 if left(j::text,2) in ('00','44','88','cc') then
    delete from app_private.skyway_portal_receipts where nonce in (
       select nonce from app_private.skyway_portal_receipts
       where expires_at<clock_timestamp()-interval '1 minute' order by expires_at limit 250 for update skip locked);
 end if;
 insert into app_private.skyway_portal_receipts(nonce,tx,player,subject,epoch,device_hash,expires_at)
 values(j,pg_current_xact_id()::text,member,s,cv,h,expires);
 perform set_config('request.jwt.claims',jsonb_build_object('iss',host,'sub',member,
    'skyway_auth','pixel-portal-transaction-v1','jti',j)::text,true);
 if auth.uid() is distinct from member then raise exception 'Unrecognized game identity' using errcode='42501';end if;
 for item in select value from jsonb_array_elements(payload->'calls') loop
    if jsonb_array_length(payload->'calls')>1 and coalesce(item->>'name','') not in (
      'player_stats','player_profiles','player_unlocks','player_loadouts','extraction_catalog','is_admin',
      'get_admin_role','get_player_progression','get_my_pixel_identity','get_player_account_preferences','get_mastery_profile')
    then raise exception 'Submit this command separately' using errcode='22023';end if;
    out_item:=app_private.skyway_portal_call(member,device,item);
    answers:=answers||jsonb_build_array(out_item);
 end loop;
 if not app_private.skyway_portal_live(member,j) or clock_timestamp()>=expires
 then raise exception 'Game session expired' using errcode='42501';end if;
 perform set_config('request.jwt.claims',coalesce(nullif(prior,''),'{}'),true);
 return jsonb_build_object('state','ok','answers',answers);
end $portal$;

revoke all on function app_private.skyway_portal(jsonb,jsonb) from public,anon,anonymous,authenticated,skyway_server_runtime,skyway_server_api;
grant execute on function app_private.skyway_portal(jsonb,jsonb) to skyway_server_api;
do $verify$
begin
 if exists(select 1 from pg_proc p where p.pronamespace='app_private'::regnamespace
   and p.proname like 'skyway_portal%' and (has_function_privilege('authenticated',p.oid,'execute')
    or has_function_privilege('anon',p.oid,'execute') or has_function_privilege('anonymous',p.oid,'execute')
    or (p.proname='skyway_portal') is distinct from has_function_privilege('skyway_server_runtime',p.oid,'execute')))
   or has_table_privilege('skyway_server_runtime','app_private.skyway_portal_receipts','select,insert,update,delete')
 then raise exception 'Portal grants changed';end if;
end $verify$;
commit;
