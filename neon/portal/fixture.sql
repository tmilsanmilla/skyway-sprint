-- Isolated PostgreSQL fixture. Reproduces the deployed signatures and
-- the runtime, player settings, identity and device routines. Non-exercised
-- game mechanics are stubs, never an installation script.
create schema auth;
create schema app_private;
create schema neon_auth;
create schema extensions;
create extension pgcrypto with schema extensions;
grant usage on schema app_private to skyway_server_api;
grant usage on schema auth to public;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;

create table neon_auth."user"(id uuid primary key default gen_random_uuid(),email text unique,name text,"emailVerified" boolean,banned boolean,"banExpires" timestamptz,"updatedAt" timestamptz default now());
create table neon_auth.account(id uuid primary key default gen_random_uuid(),"userId" uuid,"providerId" text,"accountId" text,password text,"createdAt" timestamptz default now(),"updatedAt" timestamptz default now());
create table neon_auth.session(id uuid primary key default gen_random_uuid(),"userId" uuid,"createdAt" timestamptz default now(),"expiresAt" timestamptz default now()+interval '1 minute');
create table app_private.pixel_links(issuer text, subject uuid, user_id uuid unique,username text, email text,email_verified boolean, profile_version bigint,credential_version bigint,primary key(issuer,subject));
create table app_private.pixel_sessions(token_hash text primary key,subject uuid,issuer text,credential_version bigint);
create table app_private.pixel_first_link_receipts(proof_jti uuid primary key, subject uuid,user_id uuid,target_mode text check(target_mode in ('create','link')));
create table public.player_profiles(user_id uuid primary key, username text unique, username_changed_at timestamptz);
create table public.player_devices(id uuid primary key default gen_random_uuid(), token_hash bytea unique,token_hint text,label text,first_seen_at timestamptz,last_seen_at timestamptz);
create table public.player_device_links(user_id uuid,device_id uuid,first_seen_at timestamptz,last_seen_at timestamptz,primary key(user_id,device_id));
create table public.player_bans(id bigint generated always as identity primary key,scope text,created_at timestamptz default clock_timestamp(),starts_at timestamptz default clock_timestamp(),expires_at timestamptz,reason text,target_user_id uuid,target_device_id uuid,revoked_at timestamptz);
create table public.player_stats(user_id uuid primary key,total_gems bigint,high_score bigint,stardust bigint);
create table public.player_unlocks(user_id uuid,item_key text,item_type text,rarity text);
create table public.player_loadouts(user_id uuid,character_key text);
create table public.extraction_catalog(item_key text,item_type text,rarity text,display_name text,extractable boolean,active boolean);
create table public.player_reports(user_id uuid,report_type text,message text);
create table app_private.player_account_preferences(user_id uuid primary key, avatar_color text, avatar_font text, soundtrack text, music_volume double precision,sfx_volume double precision,revision bigint default 1,updated_at timestamptz);
create table app_private.solo_run_receipts(run_id uuid primary key,user_id uuid,start_nonce uuid,unique(user_id,start_nonce));
create function app_private.photon_user() returns uuid language sql stable as $$select auth.uid()$$;
-- Test seam for the prior private login writer. No real accounts or tokens.
create function app_private.pixel_bind_account_v2(s uuid,n text,e text,ok boolean,uid uuid,h text,how text,p bigint,c bigint,adopt boolean) returns jsonb language plpgsql as $$
begin
 if adopt or not ok or (uid is null)<>(how='create') then raise exception 'No adoption';end if;
 if uid is null then insert into neon_auth."user"(name,email,"emailVerified") values(n,e,true) returning id into uid;end if;
 insert into app_private.pixel_links values('https://pixel-pulse-websites.vercel.app/api/sso',s,uid,n,e,true,p,c);
 insert into public.player_profiles(user_id,username) values(uid,n) on conflict(user_id) do update set username=excluded.username;
 insert into app_private.pixel_sessions(token_hash,subject) values(h,s);
 return jsonb_build_object('user_id',uid);
end $$;

CREATE OR REPLACE FUNCTION app_private.pixel_native_admission(p_user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select p_user_id is not null and exists(select 1 from neon_auth."user" u where u.id=p_user_id
   and(not coalesce(u.banned,false) or(u."banExpires" is not null and u."banExpires"<clock_timestamp())))

$function$;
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
 return false;
exception when invalid_text_representation or numeric_value_out_of_range then return false;
end $function$;
CREATE OR REPLACE FUNCTION app_private.require_pixel_runtime()
 RETURNS void
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if not app_private.pixel_runtime_admitted() then
  raise exception 'Sign in again with Skyway to continue' using errcode='42501';
 end if;
end $function$;
CREATE OR REPLACE FUNCTION app_private.has_active_ban(p_user_id uuid, p_scope text, p_device_id uuid DEFAULT NULL::uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1
    from public.player_bans ban
    where ban.scope = p_scope
      and ban.starts_at <= now()
      and ban.revoked_at is null
      and (ban.expires_at is null or ban.expires_at > now())
      and (
        (p_scope in ('account', 'leaderboard')
          and ban.target_user_id = p_user_id)
        or
        (p_scope = 'device'
          and p_device_id is not null
          and ban.target_device_id = p_device_id)
      )
  );
$function$;
CREATE OR REPLACE FUNCTION app_private.pixel_native_credential_stamp(u uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select md5(coalesce(jsonb_agg(jsonb_build_array(a.id,a.password) order by a.id)::text,'[]'))
 from neon_auth.account a where a."userId"=u and a."providerId"='credential';
$function$;
CREATE OR REPLACE FUNCTION app_private.pixel_native_session_stamp(u uuid, s text)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select md5(jsonb_build_array(id,"userId",extract(epoch from "createdAt"),extract(epoch from "expiresAt"))::text)
 from neon_auth.session where id::text=s and "userId"=u
 and "expiresAt">clock_timestamp();
$function$;
CREATE OR REPLACE FUNCTION app_private.pixel_valid_profile(p jsonb)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
 select coalesce(jsonb_typeof(p)='object' and
  p->>'subject'~'^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' and
  p->>'username'~'^[a-z0-9_ ]{3,25}$' and p->>'email'~'^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  and length(p->>'email')<=254 and jsonb_typeof(p->'email_verified')='boolean'
  and jsonb_typeof(p->'profile_version')='number' and jsonb_typeof(p->'credential_version')='number'
  and (p->>'profile_version')~'^[0-9]{1,16}$' and (p->>'credential_version')~'^[0-9]{1,16}$'
  and (p->>'profile_version')::numeric<=9007199254740991
  and (p->>'credential_version')::numeric<=9007199254740991,false);
$function$;
CREATE OR REPLACE FUNCTION app_private.pixel_ensure_auth_identity(s uuid, u uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare k text:='https://pixel-pulse-websites.vercel.app/api/sso#'||s::text;
begin
 if s is null or u is null or not exists(select 1 from app_private.pixel_links where subject=s and user_id=u)
 then raise exception 'The verified immutable binding is unavailable';end if;
 perform pg_advisory_xact_lock(hashtextextended('skyway-pixel-auth-directory:'||s::text,0));
 if exists(select 1 from neon_auth.account where "providerId"='pixel-pulse' and "accountId"=k and "userId"<>u)
 then raise exception 'This Pixel identity belongs to another game account';end if;
 insert into neon_auth.account("accountId","providerId","userId","updatedAt")
 select k,'pixel-pulse',u,clock_timestamp() where not exists(select 1 from neon_auth.account where "providerId"='pixel-pulse' and "accountId"=k);
end $function$;
CREATE OR REPLACE FUNCTION app_private.pixel_retire_credentials(s uuid, cv bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare p app_private.pixel_links;
begin
 if s is null or cv is null or cv not between 0 and 9007199254740991 then raise exception 'Invalid Pixel Pulse credential version';end if;
 perform pg_advisory_xact_lock(hashtextextended('skyway-pixel:'||s::text,0));
 select * into p from app_private.pixel_links where issuer='https://pixel-pulse-websites.vercel.app/api/sso' and subject=s for update;
 if p.user_id is null then return null;end if;
 if cv<p.credential_version then raise exception 'This Pixel Pulse credential version is older than the saved version';end if;
 update app_private.pixel_links set credential_version=cv where issuer=p.issuer and subject=s;
 delete from app_private.pixel_sessions where issuer=p.issuer and subject=s and credential_version<cv;
 return jsonb_build_object('state','linked','localAccountId',p.user_id,'profileVersion',p.profile_version,'credentialVersion',cv);
end $function$;
CREATE OR REPLACE FUNCTION public.register_player_device(p_device_token text, p_label text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  -- Pixel runtime boundary: before original variable initializers or writes.
  perform app_private.require_pixel_runtime();
  <<skyway_original>>
declare
  v_uid uuid := auth.uid();
  v_hash bytea;
  v_device_id uuid;
  v_label text := nullif(trim(p_label), '');
  v_bans jsonb;
begin
  if v_uid is null then
    raise exception 'Sign in required';
  end if;
  if p_device_token is null
     or p_device_token !~ '^[A-Za-z0-9._~+/=-]{24,128}$' then
    raise exception 'Invalid app device token';
  end if;
  if v_label is not null and char_length(v_label) > 80 then
    raise exception 'Device label must be 80 characters or fewer';
  end if;

  v_hash := extensions.digest(
    convert_to(p_device_token, 'UTF8'),
    'sha256'
  );

  insert into public.player_devices(
    token_hash, token_hint, label, first_seen_at, last_seen_at
  ) values (
    v_hash,
    left(p_device_token, 4) || '…' || right(p_device_token, 4),
    v_label,
    now(),
    now()
  )
  on conflict (token_hash) do update
  set label = coalesce(excluded.label, public.player_devices.label),
      last_seen_at = now()
  returning id into v_device_id;

  insert into public.player_device_links(
    user_id, device_id, first_seen_at, last_seen_at
  ) values (
    v_uid, v_device_id, now(), now()
  )
  on conflict (user_id, device_id) do update
  set last_seen_at = now();

  select coalesce(
    jsonb_agg(jsonb_build_object(
      'id', ban.id,
      'scope', ban.scope,
      'expires_at', ban.expires_at,
      'reason', ban.reason
    ) order by ban.created_at),
    '[]'::jsonb
  )
  into v_bans
  from public.player_bans ban
  where ban.starts_at <= now()
    and ban.revoked_at is null
    and (ban.expires_at is null or ban.expires_at > now())
    and (
      ban.target_user_id = v_uid
      or ban.target_device_id = v_device_id
    );

  return jsonb_build_object(
    'device_id', v_device_id,
    'account_banned', app_private.has_active_ban(v_uid, 'account', null),
    'device_banned', app_private.has_active_ban(v_uid, 'device', v_device_id),
    'leaderboard_banned', app_private.has_active_ban(v_uid, 'leaderboard', null),
    'active_bans', v_bans
  );
end;
end
$function$;
CREATE OR REPLACE FUNCTION public.get_my_pixel_identity()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
#variable_conflict use_column
begin
  perform app_private.require_pixel_runtime();
  return (select jsonb_build_object('linked',true,'username',username,'profileVersion',profile_version,'credentialVersion',credential_version) from app_private.pixel_links where user_id=auth.uid());
end
$function$;
create function public.acknowledge_1v1_attacks(p_match_id uuid, p_attack_ids uuid[]) returns integer language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return null;end$$;
create function public.acknowledge_six_class_events(p_match_id uuid, p_event_ids uuid[]) returns void language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return;end$$;
create function public.activate_1v1_katana(p_match_id uuid) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','activate_1v1_katana','user',auth.uid());end$$;
create function public.activate_1v1_mirage(p_match_id uuid, p_lane_index integer) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','activate_1v1_mirage','user',auth.uid());end$$;
create function public.activate_1v1_zenith_time_stop(p_match_id uuid, p_score bigint) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','activate_1v1_zenith_time_stop','user',auth.uid());end$$;
create function public.activate_mastery_quest(p_character_key text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','activate_mastery_quest','user',auth.uid());end$$;
create function public.admin_command_suggestions(p_fragment text DEFAULT ''::text, p_kind text DEFAULT NULL::text, p_selected_user_id uuid DEFAULT NULL::uuid, p_limit integer DEFAULT 12) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','admin_command_suggestions','user',auth.uid());end$$;
create function public.admin_execute_player_command(p_action text, p_target_user_id uuid, p_item_kind text DEFAULT NULL::text, p_item_key text DEFAULT NULL::text, p_stat_key text DEFAULT NULL::text, p_value bigint DEFAULT NULL::bigint, p_ban_scopes text[] DEFAULT NULL::text[], p_device_id uuid DEFAULT NULL::uuid, p_duration_seconds bigint DEFAULT NULL::bigint, p_permanent boolean DEFAULT false, p_ban_id bigint DEFAULT NULL::bigint, p_reason text DEFAULT NULL::text, p_command_text text DEFAULT NULL::text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','admin_execute_player_command','user',auth.uid());end$$;
create function public.admin_get_player(p_user_id uuid) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','admin_get_player','user',auth.uid());end$$;
create function public.admin_get_player_record(p_user_id uuid) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','admin_get_player_record','user',auth.uid());end$$;
create function public.admin_give_catalog_v1(p_target_user_id uuid, p_item_kind text, p_command_text text DEFAULT NULL::text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','admin_give_catalog_v1','user',auth.uid());end$$;
create function public.admin_player_command_v23(p_action text, p_target_user_id uuid, p_item_kind text DEFAULT NULL::text, p_item_key text DEFAULT NULL::text, p_stat_key text DEFAULT NULL::text, p_value bigint DEFAULT NULL::bigint, p_ban_scopes text[] DEFAULT NULL::text[], p_device_id uuid DEFAULT NULL::uuid, p_duration_seconds bigint DEFAULT NULL::bigint, p_permanent boolean DEFAULT false, p_ban_id bigint DEFAULT NULL::bigint, p_reason text DEFAULT NULL::text, p_command_text text DEFAULT NULL::text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','admin_player_command_v23','user',auth.uid());end$$;
create function public.admin_player_command_v24(p_action text, p_target_user_id uuid, p_item_kind text DEFAULT NULL::text, p_item_key text DEFAULT NULL::text, p_stat_key text DEFAULT NULL::text, p_value bigint DEFAULT NULL::bigint, p_ban_scopes text[] DEFAULT NULL::text[], p_device_id uuid DEFAULT NULL::uuid, p_duration_seconds bigint DEFAULT NULL::bigint, p_permanent boolean DEFAULT false, p_ban_id bigint DEFAULT NULL::bigint, p_reason text DEFAULT NULL::text, p_command_text text DEFAULT NULL::text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','admin_player_command_v24','user',auth.uid());end$$;
create function public.admin_player_search(p_query text, p_limit integer DEFAULT 20) returns TABLE(user_id uuid, username text, email text, created_at timestamp with time zone, last_sign_in_at timestamp with time zone, account_banned boolean, leaderboard_banned boolean, is_online boolean, presence_status text) language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return;end$$;
create function public.admin_set_account_playtime_v1(p_target_user_id uuid, p_minutes integer, p_command_text text DEFAULT NULL::text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','admin_set_account_playtime_v1','user',auth.uid());end$$;
create function public.admin_unban_player(p_target_user_id uuid, p_reason text DEFAULT NULL::text, p_command_text text DEFAULT NULL::text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','admin_unban_player','user',auth.uid());end$$;
create function public.apply_1v1_mirage_damage(p_match_id uuid, p_damage numeric) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','apply_1v1_mirage_damage','user',auth.uid());end$$;
create function public.apply_mastery_heal(p_match_id uuid, p_event_id uuid, p_kind text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','apply_mastery_heal','user',auth.uid());end$$;
create function public.award_1v1_mushroom(p_match_id uuid, p_wave integer, p_pickup_id text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','award_1v1_mushroom','user',auth.uid());end$$;
create function public.award_completed_run_v2(p_run_id uuid, p_score bigint, p_scope text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','award_completed_run_v2','user',auth.uid());end$$;
create function public.ban_1v1_map(p_match_id uuid, p_map_key text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','ban_1v1_map','user',auth.uid());end$$;
create function public.begin_mastery_session(p_context_id uuid, p_context_type text, p_character_key text, p_trial_key text DEFAULT NULL::text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','begin_mastery_session','user',auth.uid());end$$;
create function public.begin_mastery_smoke_charge(p_match_id uuid, p_action_id uuid) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','begin_mastery_smoke_charge','user',auth.uid());end$$;
create function public.begin_photon_character_run(p_character_key text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','begin_photon_character_run','user',auth.uid());end$$;
create function public.bind_six_class_run_v1(p_run_id uuid, p_mode text, p_character_key text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','bind_six_class_run_v1','user',auth.uid());end$$;
create function public.choose_1v1_character(p_match_id uuid, p_character_key text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','choose_1v1_character','user',auth.uid());end$$;
create function public.claim_mastery_blue_gem(p_context_id uuid, p_pickup_id text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','claim_mastery_blue_gem','user',auth.uid());end$$;
create function public.claim_player_gem(p_context_id uuid, p_pickup_id text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','claim_player_gem','user',auth.uid());end$$;
create function public.consume_1v1_heatfeast(p_match_id uuid, p_amount integer DEFAULT 100) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','consume_1v1_heatfeast','user',auth.uid());end$$;
create function public.credit_mastery_events(p_session_id uuid, p_batch jsonb) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','credit_mastery_events','user',auth.uid());end$$;
create function public.discard_1v1_gambit_cards(p_match_id uuid, p_card_ids text[]) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','discard_1v1_gambit_cards','user',auth.uid());end$$;
create function public.draw_1v1_gambit_wave(p_match_id uuid, p_wave integer) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','draw_1v1_gambit_wave','user',auth.uid());end$$;
create function public.equip_photon_character(p_character_key text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','equip_photon_character','user',auth.uid());end$$;
create function public.extract_items(pull_count integer, box_type text DEFAULT 'regular'::text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','extract_items','user',auth.uid());end$$;
create function public.finish_mastery_trial(p_session_id uuid) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','finish_mastery_trial','user',auth.uid());end$$;
create function public.finish_photon_character_run(p_run_id uuid, p_active_seconds numeric, p_reflections integer, p_extra_points integer) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','finish_photon_character_run','user',auth.uid());end$$;
create function public.finish_six_class_run_v1(p_run_id uuid) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','finish_six_class_run_v1','user',auth.uid());end$$;
create function public.get_1v1_ability_state(p_match_id uuid) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','get_1v1_ability_state','user',auth.uid());end$$;
create function public.get_1v1_gambit_state(p_match_id uuid) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','get_1v1_gambit_state','user',auth.uid());end$$;
create function public.get_1v1_leaderboard(p_limit integer DEFAULT 50, p_offset integer DEFAULT 0) returns TABLE(rank bigint, username text, rating integer, provisional boolean, matches_played bigint, wins bigint, losses bigint, draws bigint, win_rate numeric, current_streak bigint, best_streak bigint, best_wave integer, best_score bigint, coins_collected bigint, obstacle_points_spent bigint, is_self boolean) language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return;end$$;
create function public.get_1v1_state(p_match_id uuid) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','get_1v1_state','user',auth.uid());end$$;
create function public.get_admin_ban_appeals(p_status text DEFAULT 'pending'::text) returns TABLE(id bigint, user_id uuid, username text, email text, ban_id bigint, ban_scope text, ban_note text, player_note text, status text, created_at timestamp with time zone, reviewed_at timestamp with time zone, reviewed_by_username text, reviewed_by_email text, admin_note text, appealed_ban_count integer, snapshot_active_ban_count bigint, active_ban_count bigint) language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return;end$$;
create function public.get_admin_reports() returns TABLE(id bigint, user_id uuid, username text, report_type text, message text, status text, created_at timestamp with time zone) language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return;end$$;
create function public.get_admin_role() returns text language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return null;end$$;
create function public.get_leaderboard() returns TABLE(rank bigint, username text, high_score bigint) language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return;end$$;
create function public.get_mastery_profile() returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','get_mastery_profile','user',auth.uid());end$$;
create function public.get_mastery_salve_uses(p_context_id uuid) returns integer language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return null;end$$;
create function public.get_mastery_smoke_effect(p_match_id uuid) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','get_mastery_smoke_effect','user',auth.uid());end$$;
create function public.get_photon_fury_profile() returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','get_photon_fury_profile','user',auth.uid());end$$;
create function public.get_photon_race_profile() returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','get_photon_race_profile','user',auth.uid());end$$;
create function public.get_photon_race_state(p_match_id uuid) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','get_photon_race_state','user',auth.uid());end$$;
CREATE OR REPLACE FUNCTION public.get_player_account_preferences(p_expected_user uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid; p app_private.player_account_preferences;
begin
 perform app_private.require_pixel_runtime();
 u:=app_private.photon_user();
 if p_expected_user is null or p_expected_user<>u then raise exception 'Signed-in account changed';end if;
 select * into p from app_private.player_account_preferences where user_id=u;
 return jsonb_build_object('avatarColor',coalesce(p.avatar_color,'#6b7280'),
  'avatarFont',coalesce(p.avatar_font,'pixel'),'soundtrack',coalesce(p.soundtrack,'energetic'),
  'musicVolume',coalesce(p.music_volume,0.45),'sfxVolume',coalesce(p.sfx_volume,0.7),
  'revision',coalesce(p.revision,0));
end
$function$;
create function public.get_player_progression() returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','get_player_progression','user',auth.uid());end$$;
create function public.get_rotating_mode() returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','get_rotating_mode','user',auth.uid());end$$;
create function public.is_admin() returns boolean language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return false;end$$;
create function public.join_1v1_queue(p_mode text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','join_1v1_queue','user',auth.uid());end$$;
create function public.join_photon_race() returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','join_photon_race','user',auth.uid());end$$;
create function public.leave_1v1() returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','leave_1v1','user',auth.uid());end$$;
create function public.leave_photon_race(p_match_id uuid) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','leave_photon_race','user',auth.uid());end$$;
create function public.list_admins() returns TABLE(user_id uuid, email text, username text, role text) language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return;end$$;
create function public.manage_admin(target text, admin_action text) returns void language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return;end$$;
create function public.purchase_1v1_comet_removal(p_match_id uuid, p_purchase_id text, p_obstacle_type text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','purchase_1v1_comet_removal','user',auth.uid());end$$;
create function public.purchase_catalog_item(p_item_key text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','purchase_catalog_item','user',auth.uid());end$$;
create function public.purchase_mastery_quest(p_character_key text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','purchase_mastery_quest','user',auth.uid());end$$;
create function public.record_1v1_ruins_pumpkin(p_match_id uuid, p_wave integer, p_collected boolean) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','record_1v1_ruins_pumpkin','user',auth.uid());end$$;
create function public.record_1v1_terminal_contact(p_match_id uuid, p_item_id text, p_kind text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','record_1v1_terminal_contact','user',auth.uid());end$$;
create function public.record_six_class_run_v1(p_run_id uuid, p_nonce uuid, p_checkpoint jsonb) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','record_six_class_run_v1','user',auth.uid());end$$;
create function public.redeem_1v1_comet_removal(p_match_id uuid, p_receipt_id uuid, p_obstacle_id text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','redeem_1v1_comet_removal','user',auth.uid());end$$;
create function public.reflect_1v1_attack(p_match_id uuid, p_reflection_id text, p_obstacle_type text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','reflect_1v1_attack','user',auth.uid());end$$;
create function public.reflect_1v1_attack(p_match_id uuid, p_reflection_id text, p_obstacle_type text, p_source_attack_id uuid) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','reflect_1v1_attack','user',auth.uid());end$$;
create function public.reset_endless_gem_streak(p_run_id uuid) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','reset_endless_gem_streak','user',auth.uid());end$$;
create function public.resolve_ban_appeal(p_appeal_id bigint, p_action text, p_admin_note text DEFAULT NULL::text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','resolve_ban_appeal','user',auth.uid());end$$;
create function public.resolve_player_report(report_id bigint) returns void language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return;end$$;
create function public.select_cartographer_map_v1(p_match_id uuid, p_map_key text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','select_cartographer_map_v1','user',auth.uid());end$$;
create function public.send_1v1_attack(p_match_id uuid, p_obstacle_type text, p_cost integer DEFAULT NULL::integer) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','send_1v1_attack','user',auth.uid());end$$;
create function public.set_1v1_terminal_facing(p_match_id uuid, p_facing integer) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','set_1v1_terminal_facing','user',auth.uid());end$$;
create function public.set_endless_randomizer(p_enabled boolean) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','set_endless_randomizer','user',auth.uid());end$$;
create function public.set_loadout(p_slot text, p_item text) returns void language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return;end$$;
create function public.set_mastery_guard_mode(p_context_id uuid, p_enabled boolean) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','set_mastery_guard_mode','user',auth.uid());end$$;
create function public.set_mastery_toggle(p_character_key text, p_which text, p_enabled boolean) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','set_mastery_toggle','user',auth.uid());end$$;
CREATE OR REPLACE FUNCTION public.set_player_account_preferences(p_expected_user uuid, p_expected_revision bigint, p_avatar_color text, p_avatar_font text, p_soundtrack text, p_music_volume double precision, p_sfx_volume double precision)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid; p app_private.player_account_preferences;
begin
 perform app_private.require_pixel_runtime();
 u:=app_private.photon_user();
 if p_expected_user is null or p_expected_user<>u then raise exception 'Signed-in account changed';end if;
 if p_expected_revision is null or p_expected_revision<0 or p_expected_revision>=9007199254740991
    or p_avatar_color is null or p_avatar_color!~*'^#[a-f0-9]{6}$'
    or p_avatar_font is null or p_avatar_font not in('pixel','sans','serif','mono')
    or p_soundtrack is null or p_soundtrack not in('energetic','jazz','calm')
    or p_music_volume is null or p_music_volume not between 0 and 1
    or p_sfx_volume is null or p_sfx_volume not between 0 and 1 then
  raise exception 'Invalid account settings';
 end if;
 if p_expected_revision=0 then
  insert into app_private.player_account_preferences(user_id,avatar_color,avatar_font,soundtrack,music_volume,sfx_volume)
   values(u,lower(p_avatar_color),p_avatar_font,p_soundtrack,p_music_volume,p_sfx_volume)
   on conflict(user_id) do nothing returning * into p;
 else
  update app_private.player_account_preferences set avatar_color=lower(p_avatar_color),avatar_font=p_avatar_font,
   soundtrack=p_soundtrack,music_volume=p_music_volume,sfx_volume=p_sfx_volume,
   revision=revision+1,updated_at=clock_timestamp()
   where user_id=u and revision=p_expected_revision returning * into p;
 end if;
 if p.user_id is null then raise exception using errcode='40001',message='Account settings changed; reload before saving';end if;
 return public.get_player_account_preferences(u);
end
$function$;
create function public.set_player_flair(p_flair_key text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','set_player_flair','user',auth.uid());end$$;
create function public.set_player_username(new_username text) returns player_profiles language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return null;end$$;
create function public.settle_solo_run_v1(p_run_id uuid, p_payload jsonb) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','settle_solo_run_v1','user',auth.uid());end$$;
create function public.six_class_ability_v1(p_match_id uuid, p_command_id uuid, p_action text, p_values jsonb DEFAULT '{}'::jsonb) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','six_class_ability_v1','user',auth.uid());end$$;
create function public.six_class_checkpoint_v1(p_match_id uuid, p_nonce uuid, p_checkpoint jsonb) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','six_class_checkpoint_v1','user',auth.uid());end$$;
create function public.start_progression_run() returns uuid language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return gen_random_uuid();end$$;
CREATE OR REPLACE FUNCTION public.start_solo_run_v1(p_nonce uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid;id uuid;
begin
 perform app_private.require_pixel_runtime();u:=app_private.photon_user();
 if p_nonce is null then raise exception 'Original run request required';end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,0));
 select run_id into id from app_private.solo_run_receipts where user_id=u and start_nonce=p_nonce;
 if id is not null then return id;end if;
 id:=public.start_progression_run();
 insert into app_private.solo_run_receipts(run_id,user_id,start_nonce)values(id,u,p_nonce);
 return id;
end $function$;
create function public.step_photon_race(p_match_id uuid, p_command_id uuid, p_direction integer) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','step_photon_race','user',auth.uid());end$$;
create function public.sync_1v1_intermission_coins(p_match_id uuid, p_pickup_ids text[]) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','sync_1v1_intermission_coins','user',auth.uid());end$$;
create function public.sync_1v1_progression(p_match_id uuid, p_wave integer, p_active boolean) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','sync_1v1_progression','user',auth.uid());end$$;
create function public.sync_1v1_score(p_match_id uuid, p_score bigint) returns bigint language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return null;end$$;
create function public.sync_progression_run(p_run_id uuid, p_wave integer, p_active boolean) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','sync_progression_run','user',auth.uid());end$$;
create function public.unlock_photon_fury() returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','unlock_photon_fury','user',auth.uid());end$$;
create function public.unlock_photon_race() returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','unlock_photon_race','user',auth.uid());end$$;
create function public.unlock_ranked_1v1() returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','unlock_ranked_1v1','user',auth.uid());end$$;
create function public.update_1v1_position(p_match_id uuid, p_lane_index integer) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','update_1v1_position','user',auth.uid());end$$;
create function public.update_1v1_state(p_match_id uuid, p_hearts numeric, p_wave integer, p_score bigint, p_status text DEFAULT 'playing'::text) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','update_1v1_state','user',auth.uid());end$$;
create function public.update_1v1_terminal_state(p_match_id uuid, p_hearts numeric, p_wave integer, p_score bigint, p_status text, p_sword_damage_seen numeric) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','update_1v1_terminal_state','user',auth.uid());end$$;
create function public.use_1v1_terminal_sword(p_match_id uuid) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','use_1v1_terminal_sword','user',auth.uid());end$$;
create function public.use_mastery_smoke(p_match_id uuid, p_hold_seconds integer, p_action_id uuid) returns jsonb language plpgsql security definer as $$begin perform app_private.require_pixel_runtime();return jsonb_build_object('action','use_mastery_smoke','user',auth.uid());end$$;
revoke all on all functions in schema app_private from public;
revoke all on all functions in schema public from public;
grant execute on all functions in schema public to authenticated;
revoke all on schema app_private from public;
