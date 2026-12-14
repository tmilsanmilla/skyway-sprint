import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { runInNewContext } from "node:vm";
import * as session from "./versus-session-rules.ts";
import * as maps from "./arena-map-rules.ts";
import * as network from "./overhaul-network.ts";
import * as roster from "./overhaul-catalog.ts";
import { OverhaulRuntime } from "./overhaul-runtime.ts";

const source = readFileSync(new URL("./page.tsx", import.meta.url), "utf8");
function between(start, end) {
  const from = source.indexOf(start), to = source.indexOf(end, from + start.length);
  assert.ok(from !== -1 && to > from, start);
  return source.slice(from, to);
}
// Exercise the real page handler and score writer. React, audio and transport
// are isolated so delayed packets can be delivered in a deterministic order.
const code = stripTypeScriptTypes([
  between("const setScore = useCallback", "waveRef.current = wave;"),
  between("const getCharacterClassKey =", "const CHARACTER_ABILITIES:"),
  between("const getValidatedVersusCharacter =", "const getCharacterMaxHearts ="),
  between("const hydrateVersusState = async (", "hydrateVersusStateRef.current = hydrateVersusState;"),
  "({hydrateVersusState,setScore})",
].join("\n"));
const noop = () => {};
const ref = current => ({ current });
const uuid = "c00f1e2a-0000-4000-8111-000000000001";
const now = Date.now();
function bundle(mode, map, score, status = "playing", key = "runner_ace", events = []) {
  return {
    match: { status, mode, map_key: map },
    self: { wave:1, hearts:3, max_hearts:3, score, character_key:key, status:"playing" },
    opponent: { hearts:3, score:210, character_key:"runner_ace" },
    six_class: { wave:1, server_now:new Date(now).toISOString(),
      wave_started_at:new Date(now - 2600).toISOString(), events },
  };
}
function fixture() {
  const results = {}, calls = [];
  let pending;
  const ctx = { ...maps, ...session, ...network, ...roster, OverhaulRuntime };
  for (const [key] of code.matchAll(/\b\w+Ref(?=\.current\b)/g)) ctx[key] = ref(null);
  for (const [key] of code.matchAll(/\bset[A-Z]\w*(?=\()/g))
    if (key !== "setScore") ctx[key] = value => { results[key] = value; };
  Object.assign(ctx, {
    useCallback: fn => fn, supabase:{rpc:async name => ({data:name==="get_1v1_state" ? await pending : null})},
    versusMatchRef:ref("match"), userIdRef:ref("self"), scoreRef:ref(0), waveRef:ref(1),
    state:ref({ lane:2,hearts:3,wavePause:false }), incomingAttacksRef:ref([]),
    processedPickupIdsRef:ref(new Set()), pendingVersusCoinPickupIdsRef:ref(new Set()),
    pitchKatanaRef:ref(maps.createPitchKatanaState()), last:ref(0), id:ref(0),
    WAVE_PROGRESS_LENGTH:4000, VERSUS_MAX_HEARTS:100, VERSUS_INTERMISSION_SECONDS:10,
    CLASS_CHARACTERS:roster.OVERHAUL_CLASSES,
    CHARACTER_ABILITIES:Object.fromEntries(roster.OVERHAUL_CHARACTERS.map(c=>[c.key,c.ability])),
    normalizeMapId:value=>value, isCharacterAvailable:owned=>owned,
    isCharacterOwned:()=>true, isAdmin:false, unlocks:[], ownedCharacterKeys:["runner_ace"],
    normalizeVersusHearts:value=>value, masteries:{account:{quests:{}}},
    resetCharacterAbilityState:wave=>calls.push(["reset",wave]), clearFreezeEffect:noop,
    applyVersusTimeStopState:noop, applyAuthoritativeVersusPoints:noop,
    applyRuinsPumpkinSnapshot:noop, applyTerminalSnapshot:noop, hydrateVersusAbilityState:noop,
    receiveOverhaulDeliveries:noop, overhaulApplyEffectsRef:ref(noop),
    audioEngine:{start:noop}, soundtrack:"", announceWave:noop, forgetActiveVersusSession:noop,
    parseServerTime:()=>now, secondsUntil:()=>9, readFactoryConveyorFromWaveRules:()=>null,
    queueOverhaulNetwork:(_runtime,name,args)=>calls.push([name,args]),
  });
  const handlers = runInNewContext(code, ctx);
  return {ctx, results, calls, add:amount=>handlers.setScore(value=>value+amount),
    refresh(data,background=true){ pending=data; return handlers.hydrateVersusState("match",background); }};
}

for (const mode of ["casual","ranked","unlimited","rng","hardcore_duel","quicksand","mundane"]) {
  test(mode + " preserves earned points on stale polls, retries and intermissions", async () => {
    for (const map of maps.MAP_IDS) {
      const f = fixture(), packet = bundle(mode,map,0);
      await f.refresh(packet, false);
      for (const points of [199,200,201,255,256,501,100000]) {
        f.add(points-f.ctx.scoreRef.current);
        assert.equal(f.ctx.scoreRef.current,points,"heartbeat sees this frame immediately");
        await f.refresh(packet,points!==201);
        assert.equal(f.results.setRenderedScore,points,map);
      }
      await f.refresh(bundle(mode,map,0,"countdown"),false);
      assert.equal(f.results.setVersusPhase,"playing");
      await f.refresh(bundle(mode,map,5,"intermission"));
      assert.equal(f.results.setRenderedScore,100000);
      assert.equal(f.calls.filter(c=>c[0]==="reset").length,1);
    }
  });
}

test("a poll can win startup; the confirmed character gets fresh first-wave abilities", async () => {
  const f=fixture();
  await f.refresh(bundle("casual","classic",0,"countdown"));
  await f.refresh(bundle("casual","pitch",0,"playing","runner_dash"));
  const runtime=f.ctx.overhaulRef.current;
  assert.equal(runtime.originalKey,"runner_dash");
  assert.equal(runtime.map,"pitch");
  assert.equal(f.calls.at(-1)[1],undefined);
  f.add(223);
  await f.refresh(bundle("casual","pitch",0,"playing","runner_dash"),false);
  assert.equal(f.ctx.overhaulRef.current,runtime);
  assert.equal(f.results.setRenderedScore,223);
});

test("an early wave completion waits for the clock then resyncs until accepted",async()=>{
  const f=fixture(), packet=bundle("casual","classic",2650);
  let retries=0;
  f.ctx.setVersusSyncRetry=inc=>{retries=inc(retries);};
  await f.refresh(packet,false);
  f.ctx.waveRef.current=2;
  await f.refresh(packet);
  assert.equal(f.results.setVersusPhase,"intermission");
  assert.equal(retries,0);
  packet.six_class.wave_started_at=new Date(now-40_000).toISOString();
  packet.six_class.paused=true;
  await f.refresh(packet);
  assert.equal(retries,0);
  packet.six_class.paused=false;
  await f.refresh(packet);
  assert.equal(retries,1);
  packet.self.status="intermission";
  packet.self.wave=2;
  await f.refresh(packet);
  assert.equal(retries,1);
  assert.equal(f.results.setRenderedScore,2650);
});

test("missing scores never become a synthetic zero, and genuine finals are authoritative",async()=>{
  const f=fixture();
  await f.refresh(bundle("casual","classic",222));
  const packet=bundle("casual","classic",0,"finished");
  packet.self.final_score=null;
  packet.opponent.score=null;
  await f.refresh(packet);
  assert.equal(f.results.setRenderedScore,222);
  assert.equal(f.results.setVersusOpponentScore,210);
  packet.self.final_score=0;
  packet.opponent.final_score="1124";
  await f.refresh(packet);
  assert.equal(f.results.setRenderedScore,0);
  assert.equal(f.results.setVersusOpponentScore,1124);
});

test("an old playing packet cannot put an eliminated runner back on the road",async()=>{
  const f=fixture();
  await f.refresh(bundle("casual","classic",320));
  f.ctx.versusSelfEliminatedRef.current=true;
  await f.refresh(bundle("casual","classic",0));
  assert.equal(f.results.setVersusPhase,"eliminated");
  assert.equal(f.results.setRunning,false);
  assert.equal(f.results.setRenderedScore,320);
});

test("a stale read cannot replace a newer completed run or cross player identity",async()=>{
  const f=fixture();
  let release;
  const pending=f.refresh(new Promise(resolve=>{release=resolve;}),false);
  await f.refresh(bundle("casual","classic",4321,"finished"));
  release(bundle("casual","classic",0));
  await pending;
  assert.equal(f.results.setRenderedScore,4321);
  assert.equal(f.results.setVersusPhase,"finished");
  const moved=f.refresh(bundle("casual","classic",9999,"finished"));
  f.ctx.userIdRef.current="other";
  assert.equal(await moved,false);
  assert.equal(f.results.setRenderedScore,4321);
});

for (const amount of [-300,500,1000]) {
  test("replayed score transfer "+amount+" applies only once, including on restore",async()=>{
    const event={id:uuid,action:"score",values:{amount},due_at:new Date(now-1).toISOString(),
      expires_at:new Date(now+10000).toISOString()};
    const packet=bundle("casual","pitch",1200+amount,"playing","runner_ace",[event]);
    const f=fixture();
    await f.refresh(bundle("casual","pitch",1200));
    f.add(60);
    await f.refresh(packet);
    await f.refresh(packet);
    assert.equal(f.results.setRenderedScore,1260+amount);
    assert.equal(f.ctx.overhaulDeliveriesRef.current.length,0);
    const restored=fixture();
    await restored.refresh(packet,false);
    assert.equal(restored.results.setRenderedScore,1200+amount);
  });
}
