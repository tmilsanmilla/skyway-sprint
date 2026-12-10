import { ENDLESS_MAP_ID, getMapRules, chooseNaturalObstacle, getFrozenTurnDelaySeconds } from "../app/arena-map-rules";
import { getWaveSpeedMultiplier } from "../app/attack-delivery-rules";
import { advanceGemStreak } from "../app/gem-streak-rules";
import { overhaulModifiers, overhaulWaveSeconds, overhaulWaveSpeed } from "../app/overhaul-passives";
import { HARDCORE_SCORE_MULTIPLIER } from "../app/progression-rules";
import { melonBaseScore } from "../app/update-19-rules";

// The Classic/Ace specialization of SkywayGame's Endless loop. All state
// belongs to this run; no lobby, account, inventory, or storage is needed.
type Hazard = "log" | "spikes" | "rock" | "barrel" | "snowflake";
type Kind = Hazard | "gem" | "melon";
type Item = { id: number; kind: Kind; lane: number; y: number };
const map = getMapRules(ENDLESS_MAP_ID);
const lanes = Array.from({ length: map.laneCount }, (_, i) => i);
const center = Math.floor(lanes.length / 2);
const ace = overhaulModifiers({
  name: "Ace", hp: 1, maxHp: 1, wave: 1, lane: center, laneCount: lanes.length,
  online: false, elapsed: 0, waveElapsed: 0, sinceLaneChange: 0, counters: {}, timers: {},
});
const modeScore = HARDCORE_SCORE_MULTIPLIER * ace.score;
const waveMs = overhaulWaveSeconds("Ace", false) * 1000;
const velocity: Record<Kind, number> = {
  log: .72, rock: .3, barrel: 1.75, spikes: 1, snowflake: 1, gem: 1, melon: 1,
};
const hazard = (kind: Kind): kind is Hazard => kind !== "melon" && kind !== "gem";

export function createPractice(random: () => number = Math.random) {
  return {
    status: "running" as "running" | "wave" | "over", lane: center, hearts: 1,
    score: 0, gems: 0, wave: 1, waveProgress: 0, frozenMs: 0, items: [] as Item[],
    elapsedInWave: 0, spawnMs: 0, waveBreakMs: 0, recoveryMs: 0, scoreCarry: 0,
    pendingTurn: 0, turnDelayMs: 0, gemStreak: 0, previousHazard: null as Hazard | null,
    hazardStreak: 0, nextItemId: 1, random,
  };
}
export type Practice = ReturnType<typeof createPractice>;

function moveLane(state: Practice, direction: number) {
  state.lane = Math.max(0, Math.min(lanes.length - 1, state.lane + direction));
}

export function movePractice(state: Practice, direction: number) {
  if (state.status !== "running" || state.recoveryMs > 0 || state.turnDelayMs > 0 ||
      (direction !== -1 && direction !== 1)) return;
  if (state.frozenMs > 0) {
    state.pendingTurn = direction;
    state.turnDelayMs = getFrozenTurnDelaySeconds(ENDLESS_MAP_ID) * 1000;
  } else {
    moveLane(state, direction);
  }
}

function chooseHazard(state: Practice): Hazard {
  for (let attempt = 0; attempt < 8; attempt++) {
    const result = chooseNaturalObstacle(ENDLESS_MAP_ID, state.random);
    const kind = result === "spike" ? "spikes" : result;
    if (!(kind in velocity) || (state.hazardStreak >= 4 && state.previousHazard === kind)) continue;
    return kind as Hazard;
  }
  // This is the first alternative in Classic's native weight-table order.
  return state.previousHazard === "log" ? "spikes" : "log";
}

function spawn(state: Practice) {
  const roll = state.random();
  const kind = roll < .27 ? "melon" : roll > .9 ? "gem" : chooseHazard(state);
  if (hazard(kind) && state.items.filter(i => hazard(i.kind) && i.y < 18).length >= 3) return;
  const available = lanes.filter(lane => !state.items.some(i => i.lane === lane && i.y < 108));
  if (!available.length) return;
  const lane = available[Math.floor(state.random() * available.length)];
  state.items.push({ kind, lane, id: state.nextItemId++, y: -10 });
  if (hazard(kind)) {
    state.hazardStreak = state.previousHazard === kind ? state.hazardStreak + 1 : 1;
    state.previousHazard = kind;
  }
}

function contact(state: Practice, kind: Kind) {
  if (kind === "melon") {
    state.score += Math.round(melonBaseScore(state.wave) * modeScore);
  } else if (kind === "gem") {
    const pickup = advanceGemStreak({ consecutivePickups: state.gemStreak });
    state.gems += pickup.gemsAwarded;
    state.gemStreak = pickup.state.consecutivePickups;
  } else if (kind === "snowflake") {
    state.frozenMs = ace.snowflakeSeconds * 1000;
  } else {
    const damage = kind === "barrel" ? .5 : kind === "rock" ? 2 : 1;
    state.hearts = Math.max(0, state.hearts - damage);
    state.gemStreak = 0;
    state.recoveryMs = 480;
    state.turnDelayMs = 0;
    state.pendingTurn = 0;
    if (state.hearts === 0) {
      state.status = "over";
      state.gems = 0;
    }
  }
}

export function resumeWave(state: Practice) {
  if (state.status !== "wave") return;
  state.status = "running";
  state.waveBreakMs = 0;
}

export function advancePractice(state: Practice, elapsedMs: number) {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0 || state.status === "over") return;
  const elapsed = Math.min(1000, elapsedMs);
  state.frozenMs = Math.max(0, state.frozenMs - elapsed);
  if (state.status === "wave") {
    state.waveBreakMs -= elapsed;
    if (state.waveBreakMs <= 0) resumeWave(state);
    return;
  }
  if (state.recoveryMs > 0) {
    state.recoveryMs = Math.max(0, state.recoveryMs - elapsed);
    return;
  }
  if (state.turnDelayMs > 0) {
    state.turnDelayMs = Math.max(0, state.turnDelayMs - elapsed);
    if (state.turnDelayMs === 0) {
      moveLane(state, state.pendingTurn);
      state.pendingTurn = 0;
    }
  }
  state.spawnMs += elapsed;
  if (state.spawnMs > Math.max(330, 980 - state.wave * 55) / map.totalObstacleMultiplier) {
    state.spawnMs = 0;
    spawn(state);
  }
  const dt = Math.min(32, elapsed);
  const distance = .0452 * overhaulWaveSpeed("Ace", state.wave) * dt;
  state.items = state.items.filter(item => {
    const previousY = item.y;
    item.y += distance * velocity[item.kind];
    if (item.lane === state.lane && previousY < 91 && item.y >= 65 && !state.recoveryMs) {
      contact(state, item.kind);
      return false;
    }
    return item.y < 108;
  });
  if (state.recoveryMs > 0) {
    state.items = state.items.filter(item => item.y <= 45 || item.y >= 105);
    if (state.hearts === 0) return;
  }
  state.scoreCarry += elapsed / 12 * (1 + state.wave * .01) * getWaveSpeedMultiplier(state.wave) * modeScore;
  const gain = Math.floor(state.scoreCarry);
  state.score += gain;
  state.scoreCarry -= gain;
  state.elapsedInWave += elapsed;
  state.waveProgress = Math.min(1, state.elapsedInWave / waveMs);
  if (state.elapsedInWave >= waveMs) {
    state.wave++;
    state.status = "wave";
    state.waveBreakMs = 1250;
    state.elapsedInWave = 0;
    state.waveProgress = 0;
    state.pendingTurn = 0;
    state.turnDelayMs = 0;
  }
}
