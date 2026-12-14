import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { advanceGemStreak, formatGemStreakNotice } from "./gem-streak-rules.ts";
import { guardBlueGemPickup } from "./mastery-engine.ts";
import { OVERHAUL_CHARACTERS } from "./overhaul-catalog.ts";
import { OverhaulRuntime } from "./overhaul-runtime.ts";

// Run the page's collision, wave and receipt handlers against real character
// engines without mounting account or provider code.
const source = readFileSync(new URL("./page.tsx", import.meta.url), "utf8");
function between(start, end) {
  const from = source.indexOf(start);
  const until = source.indexOf(end, from + start.length);
  assert.ok(from !== -1 && until > from, start);
  return source.slice(from, until);
}
const handlers = stripTypeScriptTypes(`(() => {
  ${between("const queueGemClaim =", "const applyVersusTimeStopState =")}
  return {
    claim: queueGemClaim,
    damage: resetRunGemStreak,
    collect(n) {
      ${between("const streakPickup =", "const adjustedGemAward =")}
      return gemAward;
    },
    nextWave(next) {
      ${between("setWave(next);", "volcanoStationaryMsRef.current = 0;")}
    }
  };
})()`);
const ref = current => ({ current });
const noop = () => {};
function fixture(playScope, name = "Warrior") {
  const isOnlineVersus = playScope === "versus";
  const key = OVERHAUL_CHARACTERS.find(c => c.name === name).key;
  const overhaul = new OverhaulRuntime({ key, owned: [], online: isOnlineVersus, laneCount: 5 });
  const calls = [];
  const state = {
    playScope, isOnlineVersus, isVersusRun: playScope !== "single", overhaul,
    advanceGemStreak, formatGemStreakNotice, guardBlueGemPickup,
    useCallback: callback => callback, audioEngine: { playSfx: noop },
    masteryRuntime: { resolvedMisses: new Set() }, setWave: n => overhaul.beginWave(n),
    gemStreakRef: ref(0), gemStreakGenerationRef: ref(0), gemStreakResetPendingRef: ref(false),
    gemClaimQueueRef: ref(Promise.resolve()), overhaulRef: ref(overhaul),
    progressionHeartbeatQueueRef: ref(Promise.resolve()), overhaulNetworkQueueRef: ref(Promise.resolve()),
    waveRef: ref(1), userIdRef: ref("player"), progressionRunIdRef: ref("context"),
    versusMatchRef: ref(isOnlineVersus ? "context" : null), gemsRef: ref(0),
    showAbilityNotice: noop, setGems: noop, applyProgressionPayload: noop, recordMastery: noop,
    supabase: { rpc: async (name,args) => {
      calls.push([name,args]);
      return { data:{ is_new:true, streak:1, gems_awarded:1, total_gems:1 }, error:null };
    } },
  };
  return { ...runInNewContext(handlers, state), state, calls };
}

for (const scope of ["versus", "practice", "single"]) {
  test(scope + " carries hitless Warrior bonuses across waves and past x7, until damage", () => {
    const { collect, damage, nextWave, state } = fixture(scope);
    for (let i = 1; i <= 15; i++) {
      if (i === 7 || i === 13) nextWave(state.overhaul.wave + 1);
      const award = collect({ id:i });
      const tier = i <= 5 ? i : i <= 10 ? 5 : i-5;
      assert.equal(state.gemStreakRef.current, i);
      assert.equal(state.overhaul.counters.gemStreak, i);
      assert.equal(award, scope === "single" ? tier : 1);
      const score = state.overhaul.drain().find(e => e.type === "score");
      assert.equal(score.amount, state.overhaul.wave ** 3 * tier ** 2);
    }
    damage();
    assert.equal(state.overhaul.counters.gemStreak, 0);
    assert.equal(collect({ id:16 }), 1);
    assert.equal(state.gemStreakRef.current, 1);
  });
}

test("the match receipt waits for the match heartbeat and cannot restart a broken streak", async () => {
  const { claim, damage, state, calls } = fixture("versus");
  let resume;
  state.progressionHeartbeatQueueRef.current = new Promise(resolve => { resume = resolve; });
  claim("context", 34, "player");
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls.length, 0);
  damage();
  resume();
  await state.gemClaimQueueRef.current;
  assert.deepEqual(calls.map(([name]) => name), ["claim_player_gem"]);
  assert.equal(calls[0][1].p_context_id, "context");
  assert.equal(state.gemsRef.current, 1);
  assert.equal(state.gemStreakRef.current, 0);
});

test("a late duel receipt cannot overwrite the next match", async () => {
  const { claim, state } = fixture("versus");
  let finish;
  state.supabase.rpc = () => new Promise(resolve => { finish = resolve; });
  claim("context", 35, "player");
  await new Promise(resolve => setImmediate(resolve));
  state.versusMatchRef.current = "other-match";
  state.gemsRef.current = 32;
  finish({ data: { is_new:true, total_gems:2, streak:1 }, error:null });
  await state.gemClaimQueueRef.current;
  assert.equal(state.gemsRef.current, 32);
});

test("Guard's double tier and Prospector's odd reward both continue above seven", () => {
  const guard = fixture("single", "Guard");
  guard.state.gemStreakRef.current = 12;
  assert.equal(guard.collect({ id:13, guardBlue:true }), 9);
  assert.equal(guard.collect({ id:14 }), 10);
  const prospector = fixture("single", "Prospector");
  for(let i=1;i<=6;i++) assert.equal(prospector.collect({ id:i }), i*2-1);
});

test("solo damage resets only after all earlier pickup receipts and before the next pickup", async () => {
  const { claim, damage, state, calls } = fixture("single");
  claim("context", 8, "player");
  damage();
  claim("context", 9, "player");
  await state.gemClaimQueueRef.current;
  assert.deepEqual(calls.map(([name]) => name).filter(n => !n.startsWith("sync_")), [
    "claim_player_gem", "reset_endless_gem_streak", "claim_player_gem",
  ]);
});

test("a valid match checkpoint restores the counter after clearing the previous run", () => {
  const { state: previous, collect } = fixture("versus");
  for (let i=1; i<=12; i++) collect({id:i});
  const checkpoint = { ...previous.overhaul.checkpoint(), gemStreak: previous.gemStreakRef.current };
  const { state, collect: resume } = fixture("versus");
  const restored = state.overhaul.restoreCheckpoint(checkpoint);
  assert.equal(restored, true);
  const hydrate = between("const hydrateVersusState =", "const restoredWaveProgress =");
  const reset = hydrate.indexOf("resetCharacterAbilityState(");
  const restore = hydrate.indexOf("Number.isSafeInteger(checkpoint.gemStreak)");
  assert.ok(reset >= 0 && restore > reset);
  runInNewContext(hydrate.slice(hydrate.lastIndexOf("if(",restore), hydrate.indexOf(";",restore)+1),
    { checkpoint, restored, gemStreakRef: state.gemStreakRef });
  resume({id:13});
  assert.equal(state.gemStreakRef.current, 13);
});
