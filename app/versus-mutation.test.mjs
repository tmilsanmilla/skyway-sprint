import assert from "node:assert/strict";
import {test} from "node:test";
import {readFileSync} from "node:fs";
import {notifyVersusMutation, rejectedBeforeAbility} from "./versus-mutation.ts";
import {activatePitchKatana,confirmPitchKatana,createPitchKatanaState,resolvePitchKatanaCollision} from "./arena-map-rules.ts";

const uid = "11111111-1111-4111-8111-111111111111";
const other = "22222222-2222-4222-8222-222222222222";
const args = {p_match_id:"33333333-3333-4333-8333-333333333333"};
const exp = Math.floor(Date.now()/1000) + 3600;
const token = (sub,serial) => "e30."+ Buffer.from(JSON.stringify({
  sub, serial, exp,
})).toString("base64url")+".synthetic";
const success = {data:{ok:true},error:null};

test("six-class effects and mastery mutations notify the other player after success",async () => {
  const events = [];
  const emit = name => events.push(name);
  const mutations = ["six_class_ability_v1","use_mastery_smoke","apply_mastery_heal","activate_1v1_katana","reflect_1v1_attack"];
  for (const name of mutations) {
    assert.equal(await notifyVersusMutation(Promise.resolve(success),name,args,emit),success);
    await notifyVersusMutation(Promise.resolve({error:{message:"failed"}}),name,args,emit);
    await notifyVersusMutation(Promise.resolve(success),name,{},emit);
  }
  for(const name of ["get_1v1_state","six_class_checkpoint_v1","acknowledge_six_class_events"])
    await notifyVersusMutation(Promise.resolve(success),name,args,emit);
  assert.deepEqual(events,mutations);
});

test("a closing peer channel cannot undo a successful action",async () => {
  const result=await notifyVersusMutation(Promise.resolve(success),"reflect_1v1_attack",args,()=>{throw Error("closed");});
  assert.equal(result,success);
});

test("role recovery is scoped to the exact requested action and definite authentication failures",()=>{
  const denied = {code:"42501",message:"permission denied for function reflect_1v1_attack"};
  const expired = {code:"PGRST301",message:"JWT expired"};
  assert.equal(rejectedBeforeAbility("reflect_1v1_attack",403,denied),true);
  assert.equal(rejectedBeforeAbility("activate_1v1_katana",403,denied),false);
  assert.equal(rejectedBeforeAbility("reflect_1v1_attack",401,expired),true);
  assert.equal(rejectedBeforeAbility("reflect_1v1_attack",502,denied),false);
  assert.equal(rejectedBeforeAbility("reflect_1v1_attack",403,{code:"42501",message:"This account is banned from gameplay"}),false);
  assert.equal(rejectedBeforeAbility("send_1v1_attack",401,expired),false);
  assert.equal(rejectedBeforeAbility("six_class_ability_v1",403,{code:"42501",message:"permission denied"}),false);
});

test("real SDK recovers a rejected Katana request once with the same player and fresh credential", async t=>{
  process.env.NEXT_PUBLIC_NEON_DATA_API_URL="https://synthetic.invalid/rest/v1";
  const calls=[], hints=[];
  let status=403, issued=token(uid,2), refreshes=0, rejectAgain=false, changeSession=false;
  t.mock.method(globalThis,"fetch",async (input,init)=>{
    const url=new URL(String(input));
    assert.equal(url.origin,"https://synthetic.invalid");
    assert.equal(url.pathname,"/rest/v1/rpc/activate_1v1_katana");
    calls.push({args:JSON.parse(init.body),auth:new Headers(init.headers).get("Authorization")});
    if(calls.length===1||rejectAgain)
      return Response.json({code:"42501",message:"permission denied for function activate_1v1_katana"},{status});
    return Response.json({ok:true});
  });
  const client=await import("./skyway-client.ts");
  const setSession=()=>client.setDataSession({user:{id:uid,app_metadata:{}},access_token:token(uid,1)});
  t.mock.method(client.supabase.auth,"getBetterAuthInstance",()=>({
    token:async () => {
      refreshes++;
      if(changeSession) setSession();
      return {data:{token:issued},error:null};
    },
  }));
  client.setRealtimeMutationListener(name=>hints.push(name));
  t.after(()=>{client.setDataSession(null,null);client.setRealtimeMutationListener(null);});
  const run=()=>{
    setSession();
    calls.length=hints.length=refreshes=0;
    return client.supabase.rpc("activate_1v1_katana",args);
  };
  assert.equal((await run()).data.ok,true);
  assert.equal(refreshes,1);
  assert.equal(calls.length,2);
  assert.deepEqual(calls[0].args,calls[1].args);
  assert.notEqual(calls[0].auth,calls[1].auth);
  assert.deepEqual(hints,["activate_1v1_katana"]);
  rejectAgain=true;
  assert.ok((await run()).error);
  assert.deepEqual([calls.length,refreshes,hints.length],[2,1,0]);
  rejectAgain=false;
  status=503;
  assert.ok((await run()).error);
  assert.deepEqual([calls.length,refreshes,hints.length],[1,0,0]);
  status=403;
  for(const next of [token(other,2),token(uid,1),null]){
    issued=next;
    assert.ok((await run()).error);
    assert.deepEqual([calls.length,refreshes,hints.length],[1,1,0]);
  }
  issued=token(uid,3);
  changeSession=true;
  assert.ok((await run()).error);
  assert.deepEqual([calls.length,refreshes,hints.length],[1,1,0]);
});

test("a Pitch activation can only spend one collision and never creates a second block",()=>{
  const armed=activatePitchKatana(createPitchKatanaState(),1000,false,1.25);
  const first=resolvePitchKatanaCollision(armed.state,"barrel",1050);
  assert.equal(first.kind,"deflected");
  assert.equal(resolvePitchKatanaCollision(first.state,"barrel",1051).kind,"inactive");
  assert.equal(resolvePitchKatanaCollision(armed.state,"rock",1050).state.broken,true);
  assert.equal(resolvePitchKatanaCollision(armed.state,"barrel",1320).kind,"inactive");
});

test("only Pitch collisions use reflection requests",()=>{
  const page=readFileSync(new URL("./page.tsx",import.meta.url),"utf8");
  assert.equal((page.match(/\.rpc\("reflect_1v1_attack"/g)||[]).length,1);
  assert.doesNotMatch(page,/p_reflection_id:\s*\x60(?:hex|relay|flare):/);
  assert.match(page,/p_source_attack_id: n\.attackToken \?\? null/);
  assert.match(page,/data\?\.reflection_id !== reflectionId/);
});

test("a snapshot racing the approved guard cannot cancel it or re-open its expired window",()=>{
  const start = activatePitchKatana(createPitchKatanaState(),1000,false,1);
  const reply = {match_id:args.p_match_id, active_until:new Date(1420).toISOString(),
    katana_cooldown_until:new Date(7420).toISOString()};
  const polled = {...start.state,activeUntilMs:0,cooldownUntilMs:7420};
  assert.equal(activatePitchKatana(polled,1150,false).activated,false);
  const current = confirmPitchKatana(start.state,args.p_match_id,reply,1150);
  assert.equal(current.activeUntilMs,1420);
  assert.equal(current.cooldownUntilMs,7420);
  assert.equal(resolvePitchKatanaCollision(current,"barrel",1200).kind,"deflected");
  assert.equal(confirmPitchKatana(start.state,args.p_match_id,reply,1420),null);
  assert.equal(confirmPitchKatana(start.state,"other",reply,1150),null);
  assert.equal(confirmPitchKatana(start.state,args.p_match_id,{},1150),null);
});
