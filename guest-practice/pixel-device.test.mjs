import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { deviceHandler, pulse, classic, service, checkPath, approvalPath } from "../lib/classic-device.ts";

function fixture() {
  let secret = randomBytes(32).toString("hex");
  let clock = Date.UTC(2026,11,15);
  const state = {enabled:true, tokens:[], inspect:async()=>"allowed"};
  const deps = {
    enabled:()=>state.enabled, now:()=>clock,secret:()=>secret,
    inspect:async(_,token)=>{state.tokens.push(token);return state.inspect();},
  };
  const approval=deviceHandler("approve",deps),check=deviceHandler("service",deps);
  const token=randomUUID(), jar=new Map();
  async function send(body,opts={}) {
    const dst=opts.approve?classic+approvalPath:service+checkPath;
    const defaultHeaders={host:new URL(dst).host,origin:opts.approve?classic:pulse,"Content-Type":"application/json"};
    if(!opts.approve) defaultHeaders.cookie=[...jar].map(([k,v])=>k+"="+v).join("; ");
    const method=opts.method||"POST";
    const req=new Request(opts.url??dst,{method,headers:{...defaultHeaders,...opts.headers},
      body:method==="POST"?JSON.stringify(body):undefined});
    const res=await (opts.approve?approval:check)(req);
    for(const h of res.headers.getSetCookie()){
      assert.match(h,/^__Host-skywayClassic(?:Device|Start)=.*; Path=\/; Secure; HttpOnly; SameSite=None; Partitioned; Max-Age=[0-9]+$/);
      assert.equal(h.includes(token),false);
      const [k,v]=h.split(";")[0].split("=");
      if(v)jar.set(k,v);else jar.delete(k);
    }
    assert.ok(res.headers.get("cache-control").includes("no-store"));
    const data=res.status===204?{}:await res.json();
    assert.equal(JSON.stringify(data).includes(token),false);
    return {status:res.status,data,headers:res.headers};
  }
  const start=async()=>{const {data}=await send({op:"check"});return data.challenge;};
  const approve=async challenge=>(await send({deviceToken:token,challenge},{approve:true})).data.ticket;
  const finish=ticket=>send({op:"finish",ticket});
  const connect=async()=>finish(await approve(await start()));
  return {state,send,jar,start,approve,finish,connect,token,advance:ms=>clock+=ms,rotate:()=>secret=randomBytes(32).toString("hex")};
}

test("reopen uses only the service cookie and original guest device, no new token, sliding window or account",async()=>{
  const f=fixture();
  assert.deepEqual((await f.connect()).data,{state:"stored"});
  const receipt=[...f.jar];
  assert.equal(receipt.length,1);
  const check=async()=>f.send({op:"check"});
  assert.deepEqual((await check()).data,{state:"allowed",validMs:30000});
  f.advance(60*86400000-1);
  assert.deepEqual((await check()).data,{state:"allowed",validMs:1});
  assert.deepEqual([...f.jar],receipt);
  f.advance(1);
  assert.equal((await check()).status,409);
  assert.equal(f.jar.size,0);
  assert.deepEqual(f.state.tokens,[f.token,f.token,f.token,f.token]);
});

test("old service cookies never reset the device on a ban, outage or rate limit",async()=>{
  const f=fixture();await f.connect();
  for(const [decision,status] of [["blocked",403],["unavailable",503],["limited",429]]){
    f.state.inspect=async()=>decision;
    const result=await f.send({op:"check"});
    assert.equal(result.status,status);
    assert.equal(result.data.state,decision);
    assert.equal(result.headers.has("set-cookie"),false);
  }
  f.state.inspect=async()=>{throw Error("database down");};
  assert.equal((await f.send({op:"check"})).status,503);
  f.rotate();assert.equal((await f.send({op:"check"})).status,409);
});

test("tickets bind to this browser challenge and cannot change a stored device",async()=>{
  const f=fixture();
  const old=await f.approve(await f.start());
  const newer=await f.start();
  assert.equal((await f.finish(old)).status,403);
  const ticket=await f.approve(newer);
  assert.equal((await f.finish(ticket.slice(0,-4)+"_err")).status,403);
  assert.equal((await f.finish(ticket)).status,200);
  assert.equal((await f.finish(ticket)).status,403);
  assert.deepEqual(f.state.tokens,[f.token,f.token,f.token]);
  const cookie=[...f.jar][0].join("=");
  assert.equal((await f.send({op:"check"},{headers:{cookie:cookie+"; "+cookie}})).status,403);
});

test("Pixel may call only the device service. Skyway alone can approve the device", async()=>{
  const f=fixture();
  for(const opts of [{headers:{origin:"https://other.test"}},{headers:{host:"elsewhere.test"}},{headers:{origin:classic}},
    {headers:{authorization:"Bearer example"}},{url:service+checkPath+"?a=1"},{url:"http://"+new URL(service).host+checkPath},
    {url:service+approvalPath},{headers:{host:"incorrect.test","x-forwarded-host":new URL(service).host}},{headers:{"content-type":"text/plain"}}]){
    assert.ok((await f.send({op:"check"},opts)).status>=400);
  }
  const command={deviceToken:f.token,challenge:"x".repeat(43)};
  assert.equal((await f.send(command,{approve:true,headers:{origin:pulse}})).status,403);
  assert.equal((await f.send({...command,account:1},{approve:true})).status,403);
  assert.equal((await f.send({op:"check",deviceToken:f.token})).status,403);
  const preflight=await f.send(null,{method:"OPTIONS",headers:{"access-control-request-method":"POST","access-control-request-headers":"content-type"}});
  assert.equal(preflight.status,204);
  assert.equal(preflight.headers.get("access-control-allow-origin"),pulse);
  assert.equal(preflight.headers.get("access-control-allow-credentials"),"true");
  f.state.enabled=false;
  assert.equal((await f.send({op:"check"})).status,404);
  assert.equal(f.state.tokens.length,0);
});

test("stale checks, disabled runtimes and elapsed tickets do not deliver new device cookies",async()=>{
  for(const advance of [5000,30000]){
    const f=fixture();
    const ticket=await f.approve(await f.start());
    if(advance===5000)f.state.inspect=async()=>{f.advance(advance);return "allowed";};
    else f.advance(advance);
    const out=await f.finish(ticket);
    assert.ok(out.status>=400);
    assert.equal(out.headers.has("set-cookie"),false);
  }
  const f=fixture();
  f.state.inspect=async()=>{f.state.enabled=false;return "allowed";};
  assert.equal(await f.approve(await f.start()),undefined);
});
