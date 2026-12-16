import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {runPortal,serviceOptions} from '../../lib/portal/skyway-store.mjs';
import {native,proof,contextSQL,portalSQL} from './test-app.mjs';

const host='ep-tiny-tooth-ax0800jo.c-4.us-east-2.aws.neon.tech';
const uri='postgresql://skyway_server_runtime:offline-fixture@'+host+'/neondb';
let db,a,b,conn;
before(async()=>{db=await native();a=await db.player();b=await db.player();conn=await db.cluster.connect('skyway_server_runtime')});
after(async()=>{await conn?.end();await db?.close()});
const store={connect:async()=>({query:(q,params)=>conn.query(q,params),release:()=>{}})};
const request=async(cmd,token)=> (await runPortal(store,contextSQL,portalSQL,[JSON.stringify(cmd),JSON.stringify(token)],cmd.kind==='availability'))[0].result;
test('Server connection is restricted to the original endpoint and verifies the server certificate',()=>{
 const opt=serviceOptions(new URL(uri+'?sslmode=disable&host=elsewhere.invalid&user=other'));
 assert.equal(opt.user,'skyway_server_runtime');
 assert.deepEqual(opt.ssl,{rejectUnauthorized:true,servername:host});assert.equal(opt.host,host);
 assert.equal(opt.database,'neondb');assert.equal(opt.enableChannelBinding,true);assert.equal(opt.port,5432);
 for(const bad of [uri.replace(host,'untrusted.example'),uri.replace('skyway_server_runtime','neondb_owner'),uri.replace('/neondb','/other'),uri.replace(host,host+':5439'),uri.replace(':offline-fixture','')])
  assert.throws(()=>serviceOptions(new URL(bad)));
});
test('A read-only readiness transaction selects no player and leaves no ambient claim',async()=>{
 assert.deepEqual(await request({kind:'availability'},proof(null,'availability')),{ready:true});
 assert.equal((await conn.query("select nullif(current_setting('request.jwt.claims',true),'') is null as empty")).rows[0].empty,true);
});
test('Pooled session obeys the immutable owner, rejects a change or replay and clears on abort',async()=>{
 for(const p of [a,b])assert.equal((await request({kind:'session'},proof(p,'session'))).player.id,p.id);
 const ask={kind:'game',player:a.id,calls:[{name:'player_stats',args:{}}]};
 const pass=proof(a,'game');
 assert.equal((await request(ask,pass)).answers[0].total_gems,135);
 await assert.rejects(()=>request(ask,pass));
 await assert.rejects(()=>request(ask,proof(b,'game')),{code:'42501'});
 assert.equal((await conn.query("select nullif(current_setting('request.jwt.claims',true),'') is null as empty")).rows[0].empty,true);
 assert.equal((await request({kind:'session'},proof(b,'session'))).player.id,b.id);
});
test('Failed setup never runs the player operation, rolls back and discards the connection',async()=>{
 const trace=[];
 const fail={connect:async()=>({query:async s=>{trace.push(s);if(s==='scope')throw Error('expired')},release:discard=>trace.push(discard)})};
 await assert.rejects(()=>runPortal(fail,'scope','game',[]),/expired/);
 assert.ok(!trace.includes('game'));assert.deepEqual(trace.slice(-2),['ROLLBACK',true]);
});
test('A lost commit confirmation is not sent twice',async()=>{
 const trace=[];
 const disconnect={connect:async()=>({query:async s=>{trace.push(s);if(s==='COMMIT')throw Error('lost');return {rows:[{initialized:true}]}},release:discard=>trace.push(discard)})};
 await assert.rejects(()=>runPortal(disconnect,'scope','game',[]),/lost/);
 assert.equal(trace.filter(s=>s==='game').length,1);
 assert.deepEqual(trace.slice(-2),['COMMIT',true]);
});
