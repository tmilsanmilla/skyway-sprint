-- Load the Neon identity reader before assigning the transaction-local game context.
begin;
set local lock_timeout='2s';
set local statement_timeout='12s';
do $check$
begin
 if not exists(select from pg_proc where oid='app_private.skyway_portal(jsonb,jsonb)'::regprocedure
  and prosecdef and proowner=current_user::regrole and proconfig=ARRAY['search_path=""']
  and encode(sha256(convert_to(prosrc,'UTF8')),'hex')='dd9d099458b9e7f724aacef1d5215ffc7ee39967bc77a235b6930197583da3d8')
 then raise exception 'Skyway build does not match';end if;
end $check$;

create or replace function app_private.skyway_portal(payload jsonb, trusted jsonb)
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
 item jsonb; out_item jsonb; answers jsonb:='[]';
begin
 if session_user<>'skyway_server_runtime' or op is null or op is distinct from trusted->>'operation'
    or issued is null or expires is null or clock_timestamp()<issued
    or clock_timestamp()>=expires or expires>issued+interval '5 seconds' or j is null
 then raise exception 'Session expired' using errcode='42501';end if;
 if op='initialize' and payload='{"kind":"initialize"}'::jsonb and s is null and device is null and cv is null then
   -- Load the Neon identity extension before the ordinary service role
   -- assigns the transaction-local setting on a fresh Postgres connection.
   -- This operation reads no player. A non-empty session cannot be reused.
   if auth.uid() is not null or coalesce(auth.jwt(),'null'::jsonb) not in ('null'::jsonb,'{}'::jsonb)
      or nullif(current_setting('request.jwt.claims',true),'') is not null
   then raise exception 'Unexpected session state' using errcode='42501';end if;
   return '{"initialized":true}'::jsonb;
 end if;
 if op='availability' and payload='{"kind":"availability"}'::jsonb and s is null then
   -- Private probes never return settings, account details or credentials.
   if not has_function_privilege('skyway_server_runtime','app_private.skyway_portal(jsonb,jsonb)','execute')
      or has_table_privilege('skyway_server_runtime','app_private.skyway_portal_receipts','select')
   then raise exception 'Readiness permission drift' using errcode='55000';end if;
   if nullif(current_setting('request.jwt.claims',true),'')::jsonb is distinct from '{"scope":"pixel-check"}'::jsonb
   then raise exception 'Runtime check unavailable: missing transaction claim' using errcode='22023';end if;
   if auth.uid() is not null then raise exception 'Unexpected player' using errcode='42501';end if;
   if auth.jwt() is null or auth.jwt()='null'::jsonb
   then raise exception 'Runtime check unavailable: missing provider context';end if;
   if auth.jwt() is distinct from '{"scope":"pixel-check"}'::jsonb
   then raise exception 'Runtime check unavailable';end if;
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
 if auth.uid() is distinct from member or auth.jwt() is distinct from
    jsonb_build_object('iss',host,'sub',member,'skyway_auth','pixel-portal-transaction-v1','jti',j)
 then raise exception 'Unrecognized game identity' using errcode='42501';end if;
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
 return jsonb_build_object('state','ok','answers',answers);
end $portal$;

do $verify$
begin
 if exists(select 1 from pg_proc p where p.pronamespace='app_private'::regnamespace
   and p.proname like 'skyway_portal%' and (has_function_privilege('authenticated',p.oid,'execute')
    or has_function_privilege('anon',p.oid,'execute') or has_function_privilege('anonymous',p.oid,'execute')
    or (p.proname='skyway_portal') is distinct from has_function_privilege('skyway_server_runtime',p.oid,'execute')))
   or has_table_privilege('skyway_server_runtime','app_private.skyway_portal_receipts','select,insert,update,delete')
 then raise exception 'Portal grants changed';end if;
end $verify$;

do $confirm$
begin
 if not exists(select from pg_proc where oid='app_private.skyway_portal(jsonb,jsonb)'::regprocedure
   and encode(sha256(convert_to(prosrc,'UTF8')),'hex')='f093a1aaa6285fe2d47cb689e09a4c9e1b810b8ed64f56217b4d95b01bd600fb'
   and prosecdef and proowner=current_user::regrole and proconfig=ARRAY['search_path=""'])
 then raise exception 'Revision mismatch';end if;
end $confirm$;
commit;
