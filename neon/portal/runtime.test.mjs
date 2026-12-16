import {readFileSync} from "node:fs";
import assert from 'node:assert/strict';
import {before,after,test} from 'node:test';
import {randomUUID} from 'node:crypto';
import {native,proof,portalSQL,contextSQL} from './test-app.mjs';
let db,first,second;
before(async()=>{db=await native();first=await db.player();second=await db.player()});
after(async()=>await db?.close());
const game=(a,calls,token=proof(a,'game'))=>db.invoke({kind:'game',player:a.id,calls},token);
const rpc=(a,name,args={},token)=>game(a,[{name,args}],token).then(v=>v.answers[0]);
test('runtime has the minimum grant and no direct table access',async()=>{
 assert.deepEqual(await db.invoke({kind:'availability'},proof(null,'availability')),{ready:true});
 await assert.rejects(db.client.query('select * from app_private.skyway_portal_receipts'),{code:'42501'});
 await assert.rejects(db.client.query('select * from public.player_stats'),{code:'42501'});
 await assert.rejects(db.client.query("select app_private.skyway_portal_candidate('a@example.invalid')"),{code:'42501'});
});
test('linked session resolves original UUID, stats, unlock and profile',async()=>{
 const result=await db.invoke({kind:'session'},proof(first,'session'));
 assert.deepEqual(result,{state:'ready',player:{id:first.id,name:first.name}});
 const {answers}=await game(first,['player_stats','player_profiles','player_unlocks','player_loadouts','get_my_pixel_identity'].map(name=>({name,args:{}})));
 assert.equal(answers[0].total_gems,135);
 assert.equal(answers[1].username,first.name);
 assert.equal(answers[2][0].item_key,'racer');
 assert.equal(answers[3],null);
 assert.equal(answers[4].username,first.name);
});

const deny={code:"42501"};
const pref=(user,n=0)=>({p_expected_user:user.id,p_expected_revision:n,p_avatar_color:"#486BA1",p_avatar_font:"mono",p_soundtrack:"jazz",p_music_volume:0.3,p_sfx_volume:0.6});
test('settings survive a new database client, stale saves cannot overwrite',async()=>{
 const save=await rpc(first,'set_player_account_preferences',pref(first));
 assert.equal(save.revision,1);
 const fresh=await db.cluster.connect("skyway_server_runtime");
 try{
  const payload={kind:"game",player:first.id,calls:[{name:"get_player_account_preferences",args:{p_expected_user:first.id}}]};
  const saved=(await db.transact([payload,proof(first,'game')],contextSQL,fresh)).rows[0].result;
  assert.deepEqual(saved.answers,[save]);assert.equal(saved.answers[0].soundtrack,'jazz');
 }finally{await fresh.end()}
 await assert.rejects(rpc(first,"set_player_account_preferences",pref(first)));
 const other=await rpc(second,'get_player_account_preferences',{p_expected_user:second.id});
 assert.equal(other.revision,0);assert.notEqual(other.avatarColor,save.avatarColor);
});
test('cross-player commands and account switches fail at both layers',async()=>{
 await assert.rejects(rpc(first,'set_player_account_preferences',pref(second)),/account changed/i);
 await assert.rejects(rpc(second,'player_profiles',{},proof(first,"game")),deny);
 await assert.rejects(rpc(first,'player_unlocks',{user_id:second.id}),{code:"22023"});
 for(const epoch of [5,7])await assert.rejects(rpc(first,'player_stats',{},proof(first,"game",{epoch})),deny);
});
test('a private installation is fixed by server and preserved across game tabs',async()=>{
 const registered=await rpc(first,'register_player_device');
 assert.ok(registered.device_id);assert.equal(registered.device_banned,false);
 assert.equal((await rpc(first,'register_player_device')).device_id,registered.device_id);
 await assert.rejects(rpc(first,'register_player_device',{p_device_token:second.device}),{code:'22023'});
 await db.query("insert into public.player_bans(scope,target_device_id)values('device',$1)",[registered.device_id]);
 try{
   await assert.rejects(rpc(first,'register_player_device'),deny);
   await assert.rejects(rpc(second,'player_profiles',{},proof(second,"game",{installation:first.device})),deny);
   assert.equal((await rpc(second,'player_profiles')).username,second.name);
 }finally{await db.query("delete from public.player_bans where scope='device'")}
});
test('account and native bans and verification loss block another call',async()=>{
 const a=await db.player();
 await db.query("insert into public.player_bans(scope,target_user_id) values('account',$1)",[a.id]);
 await assert.rejects(rpc(a,'get_my_pixel_identity'),deny);
 await db.query("delete from public.player_bans where target_user_id=$1",[a.id]);
 await db.query('update neon_auth."user" set banned=true where id=$1',[a.id]);
 await assert.rejects(db.invoke({kind:"session"},proof(a,"session")),deny);
 await db.query('update neon_auth."user" set banned=false,"emailVerified"=false where id=$1',[a.id]);
 await assert.rejects(rpc(a,'get_my_pixel_identity'),deny);
});
test('reused receipt cannot apply a second command and arbitrary dispatch fails',async()=>{
 const pair=proof(first,'game'),args={p_nonce:randomUUID()};
 await rpc(first,'start_solo_run_v1',args,pair);
 await assert.rejects(rpc(first,'start_solo_run_v1',args,pair),{code:'23505'});
 assert.equal(await db.value('select count(*)::integer from app_private.solo_run_receipts where user_id=$1',[first.id]),1);
 for(const name of ["player_reports","submit_ban_appeal","current_user","get_my_ban_appeal","pixel_bind_account_v2","player_stats; select 1","skyway_runtime_admitted","__proto__"]){
   await assert.rejects(rpc(first,name),{code:"22023"});
 }
 await assert.rejects(game(first,[{name:'register_player_device',args:{}},{name:"get_admin_role",args:{}}]),{code:"22023"});
});
test('a run nonce resolves the original run only for that player',async()=>{
 const p_nonce=randomUUID();
 const run=await rpc(first,'start_solo_run_v1',{p_nonce});
 assert.equal(run,await rpc(first,'start_solo_run_v1',{p_nonce}));
 assert.notEqual(run,await rpc(second,'start_solo_run_v1',{p_nonce}));
});
test('slow write rolls back both effects and receipt after the five-second authority ends',async()=>{
 await db.cluster.exec(`create function public.delay_commit()returns trigger language plpgsql as $$begin perform pg_sleep(0.75);return new;end$$;
 create trigger delay_test before insert on app_private.solo_run_receipts for each row execute function public.delay_commit()`);
 const a=await db.player(), ticket=proof(a,'game',{until:Date.now()+410});
 try{
   await assert.rejects(rpc(a,'start_solo_run_v1',{p_nonce:randomUUID()},ticket),deny);
   assert.equal(await db.value('select count(*)::int from app_private.solo_run_receipts where user_id=$1',[a.id]),0);
   assert.equal(await db.value('select count(*)::int from app_private.skyway_portal_receipts where nonce=$1',[ticket.nonce]),0);
 }finally{await db.query('drop trigger delay_test on app_private.solo_run_receipts')}
});
test('missing, future, expired and overlong authority is refused',async()=>{
 const sec=Math.floor(Date.now()/1000);
 for(const options of [{epoch:null},{issued:sec+4},{until:Date.now()},{until:(sec+6)*1000},{nonce:null},{installation:null}]){
   await assert.rejects(rpc(first,'get_my_pixel_identity',{},proof(first,"game",options)),deny);
 }
});
test('session claim in a different transaction cannot reuse a consumed receipt',async()=>{
 const token=proof(first,'game');
 await rpc(first,'player_profiles',{},token);
 const fake={sub:first.id,iss:'https://pixel-pulse-websites.vercel.app/api/sso',jti:token.nonce,skyway_auth:'pixel-portal-transaction-v1'};
 const conn=await db.cluster.connect();
 try{
   await conn.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify(fake)]);
   assert.equal((await conn.query('select app_private.pixel_runtime_admitted() as p')).rows[0].p,false);
   await conn.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({iss:"https://ep-tiny-tooth-ax0800jo.neonauth.c-4.us-east-2.aws.neon.tech",sub:first.id})]);
   assert.equal((await conn.query('select app_private.pixel_runtime_admitted() as p')).rows[0].p,true);
 }finally{await conn.end()}
});

const lookup=a=>db.invoke({kind:'lookup',address:a.address},proof(a,'lookup'));
const profile=a=>({subject:a.sub,username:a.name,email:a.address,email_verified:true,profile_version:3,
 credential_version:6,flow:'1'.repeat(64),proof_id:randomUUID(),authenticated:Math.floor(Date.now()/1000),deadline:Date.now()+32000});
const attempt=async a=>{
 const {state,candidate}=await lookup(a);assert.equal(state,'native');
 const session=await db.value('insert into neon_auth.session("userId")values($1)returning id',[a.id]);
 return {kind:'connect',action:'link',profile:profile(a),native:{id:a.id,version:candidate.version,session}};
};
test('lookup cannot link by email and stale native credentials do not prove ownership',async()=>{
 const a=await db.player(false);
 const t=await attempt(a);
 assert.equal((await db.invoke({kind:'session'},proof(a,'session'))).state,'connect');
 await assert.rejects(db.invoke({kind:'connect',action:'create',profile:t.profile},proof(a,'connect')),{code:'23505'});
 await assert.rejects(db.invoke({...t,native:{...t.native,session:randomUUID()}},proof(a,'connect')),deny);
 await db.query('update neon_auth.account set password=$2 where "userId"=$1',[a.id,"temporary-local-fixture"]);
 await assert.rejects(db.invoke(t,proof(a,'connect')),deny);
 assert.equal((await lookup(a)).state,'native');
});
test('first link preserves original ID, inventory and durable owner with no local login row',async()=>{
 const a=await db.player(false);
 const t=await attempt(a);
 assert.equal((await db.invoke(t,proof(a,'connect'))).state,'ready');
 await assert.rejects(db.invoke(t,proof(a,'connect')),{code:'23505'});
 assert.equal((await db.invoke({kind:'session'},proof(a,'session'))).player.id,a.id);
 assert.equal((await rpc(a,'player_stats')).high_score,685);
 assert.equal((await rpc(a,'player_unlocks'))[0].item_key,'racer');
 assert.equal(await db.value('select count(*)::int from app_private.pixel_sessions'),0);
});
test('new player requires explicit fresh Create and may not silently claim another player',async()=>{
 const a={...first,sub:randomUUID(),name:"newsky",address:'newsky@example.invalid'};
 const t={kind:'connect',action:'create',profile:profile(a)};
 assert.equal((await lookup(a)).state,'new');
 await assert.rejects(db.invoke({...t,profile:{...t.profile,authenticated:Math.floor(Date.now()/1000)-93}},proof(a,"connect")),deny);
 assert.equal((await db.invoke(t,proof(a,"connect"))).state,'ready');
 assert.equal((await lookup(a)).state,'ready');
 const saved=(await db.invoke({kind:'session'},proof(a,"session"))).player;
 assert.notEqual(saved.id,first.id);assert.equal(saved.name,a.name);
});
test('fresh credential retires the old epoch, which cannot take over a newer game',async()=>{
 const a=await db.player();
 assert.equal((await db.invoke({kind:"session"},proof(a,"session",{epoch:7}))).player.id,a.id);
 await assert.rejects(rpc(a,"get_my_pixel_identity"),deny);
 assert.equal((await rpc(a,"get_my_pixel_identity",{},proof(a,"game",{epoch:7}))).credentialVersion,7);
});

test('the fixed dispatcher compiles every typed overload using local signature stubs',async()=>{
 const methods=JSON.parse(readFileSync(new URL("commands.json",import.meta.url)));
 const exercised=new Set(["get_player_account_preferences","set_player_account_preferences","start_solo_run_v1","get_my_pixel_identity"]);
 const samples={uuid:randomUUID(),"uuid[]":[randomUUID()],integer:2,bigint:33,text:'sample',"text[]":["a","b"],jsonb:{foo:42},numeric:3.2,"double precision":4.2,boolean:true};
 let n=0;
 for(const m of methods)if(!exercised.has(m.name)){
   const args=Object.fromEntries(m.keys.map((k,i)=>[k,samples[m.types[i]]]));
   const minimal=Object.fromEntries(Object.entries(args).slice(0,m.keys.length-m.defaults.length));
   try{
    await rpc(first,m.name,args);
    if(m.defaults.length)await rpc(first,m.name,minimal);
    n++;
   }catch(e){throw new Error(m.name+" "+e.message+" "+e.where)}
 }
 assert.equal(n,98);
});

test("a retired authenticated grant also closes the hosted gameplay command",async()=>{
  await db.query("revoke execute on function public.start_solo_run_v1(uuid) from authenticated,public");
  try{
    await assert.rejects(rpc(first,"start_solo_run_v1",{p_nonce:randomUUID()}),{code:"42501"});
  }finally{
    await db.query("grant execute on function public.start_solo_run_v1(uuid) to authenticated");
  }
});

test("The restricted Neon setting runs only at ordinary service scope",async()=>{
 const src=await db.value("select prosrc from pg_proc where oid='app_private.skyway_portal(jsonb,jsonb)'::regprocedure");
 assert.doesNotMatch(src,/set_config|set\s+request[.]/i);
 assert.doesNotMatch(portalSQL,/set_config/);
 assert.match(contextSQL,/request\.jwt\.claims/);
 await assert.rejects(db.client.query('select app_private.skyway_portal($1,$2)',[{kind:'availability'},proof(null,'availability')]),/Runtime check unavailable/);
 assert.equal((await db.invoke({kind:'availability'},proof(null,'availability'))).ready,true);
 const result=await db.client.query("select nullif(current_setting('request.jwt.claims',true),'') is null as empty");
 assert.equal(result.rows[0].empty,true);
});
test("The subject and nonce in a gameplay transaction must match the checked owner receipt",async()=>{
 const a=await db.player(),b=await db.player();
 const payload={kind:'game',player:a.id,calls:[{name:'player_stats',args:{}}]};
 const token=proof(a,'game');
 for(const altered of [contextSQL.replace("$1::jsonb->>'player'","'"+b.id+"'"),contextSQL.replace("$2::jsonb->>'nonce'","'"+randomUUID()+"'")]){
   assert.notEqual(altered,contextSQL);
   await assert.rejects(db.transact([payload,token],altered),deny);
   assert.equal((await db.client.query("select nullif(current_setting('request.jwt.claims',true),'') is null as empty")).rows[0].empty,true);
   assert.equal(await db.value('select count(*)::int from app_private.skyway_portal_receipts where nonce=$1',[token.nonce]),0);
 }
 assert.equal((await db.invoke(payload,token)).state,'ok');
 await assert.rejects(db.invoke(payload,token),{code:'23505'});
});

test('Fresh sessions initialize the Neon reader before any game claim and never reuse an ambient identity',async()=>{
 assert.match(contextSQL,/^with identity_reader as materialized/i);
 assert.ok(contextSQL.indexOf('"kind":"initialize"') < contextSQL.indexOf("set_config"));
 const other=await db.cluster.connect('skyway_server_runtime');
 try {
   const setup=[{kind:'initialize'},proof(null,'initialize',{epoch:undefined})];
   assert.deepEqual((await other.query(portalSQL,setup)).rows,[{result:{initialized:true}}]);
   const read=()=>db.transact([{kind:'availability'},proof(null,'availability')],contextSQL,other);
   assert.equal((await read()).rows[0].result.ready,true);
   assert.equal((await read()).rows[0].result.ready,true);
   await other.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:first.id})]);
   await assert.rejects(read,{code:'42501'});
 }finally{await other.end()}
});
test('Initialization accepts no player, rejects expired proof, never creates a receipt',async()=>{
 const count=()=>db.value("select count(*)::int from app_private.skyway_portal_receipts");
 const start=await count();
 for(const token of [proof(first,'initialize'),proof(null,'initialize',{until:Date.now()-1}),proof(null,'session')])
   await assert.rejects(db.client.query(portalSQL,[{kind:'initialize'},token]),{code:'42501'});
 assert.equal(await count(),start);
});
