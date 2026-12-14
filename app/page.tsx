"use client";
import {
  type CSSProperties,
  FormEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import dynamic from "next/dynamic";
import { audioEngine, type Soundtrack } from "./audio-engine";
import { AdminPlayerEditor } from "./admin-player-editor";
import { AdminCommandDocumentation } from "./admin-command-documentation";
import { isMigrationMaintenanceMode } from "./migration-maintenance";
import { accountNoticeTone } from "./account-presentation";
import { AccountPreferencesPanel } from "./account-preferences-panel";
import { useAccountPreferences } from "./use-account-preferences";
import { getRecentUpdates } from "./update-log";
import { OVERHAUL_CLASSES, OVERHAUL_CHARACTERS, OVERHAUL_STARTERS, overhaulCharacter } from "./overhaul-catalog";
import {PHOENIX_CLIP} from "./overhaul-song-library";
import {OverhaulSongPlayer} from "./overhaul-song-player";
import {OverhaulInterference} from "./overhaul-interference";
import {readCheckpointItems,type VisibleRival,readOverhaulNetwork,sharedWaveElapsed,type OverhaulClock,type OverhaulDelivery} from "./overhaul-network";
import {OverhaulCharacterArt} from "./overhaul-character-art";
import {OverhaulHud} from "./overhaul-hud";
import { OverhaulRuntime, type OverhaulChallengeKind, type OverhaulEffect } from "./overhaul-runtime";
import { overhaulWaveSeconds, overhaulWaveSpeed, overhaulItemSpeed } from "./overhaul-passives";
const OverhaulChallengePanel=dynamic(()=>import("./overhaul-challenge-panel").then(module=>module.OverhaulChallengePanel));
import { PhotonFury } from "./photon-fury";
import { QuestHub } from "./quest-hub";
import { useMasteries } from "./use-masteries";
import {setSoloRunView,retryPendingSoloRuns,captureSoloRun} from "./skyway-client";
import { CharacterMasteryToggle } from "./mastery-menu";
import { getFlairEffects } from "./flair-rules";
import { masteryDefinition, roundedHealthForConditions, strideShieldSeconds, salveWaveHeal, salveLowHealthMultipliers, guardBlueDamage, type MasteryKey } from "./mastery-rules";
import { createMasteryRuntime, startMasteryWave, decorateMasteryItem, pruneMasteryRuntime, resolveBloomCollection, resolveMasteryMiss, consumeBloomAbility, guardBlueGemPickup, vaultAvailable, resolveMasteryVault, resolveGuardContact, smokeNearMissSeconds, spendLocalSmoke, smokeOverlayBands, type SmokeStrength } from "./mastery-engine";
import "./mastery.css";
import { MasteryTrialDisclaimer } from "./mastery-trial";
import { MasteryTrialGame } from "./mastery-trial-game";
import {
  cumulativeXpForLevel,
  HARDCORE_SCORE_MULTIPLIER,
  HARD_SCORE_MULTIPLIER,
  HARD_STARTING_HEARTS,
  endlessCharacter,
  isOlderProgression,
  mergeModeOwnership,
  type EndlessMode,
} from "./progression-rules";
import {
  EXTRACTION_BOXES,
  directUnlockCost,
  canOpenBox,
  affordableBoxQuantity,
  type ExtractionOption,
  type PullProfile,
} from "./extraction-rules";
import { ExtractionBoxCards } from "./extraction-box-cards";
import { PLAYTIME, accountCharacterAvailable, mergeSavedPlaytime } from "./account-playtime";
import { ProgressPanel } from "./progress-panel";
import { DuelHub, MatchSetupPanel, type SetupView } from "./duel-menus";
import {
  activeRotatingMode,
  nextRotationAt,
  melonBaseScore,
  isDuelCharacterAllowed,
  unlimitedRequirements,
  type DuelMode,
  type RotatingMode,
} from "./update-19-rules";
import { Obstacle } from "./obstacle-sprite";
import { addTurnDelays } from "./photon-fury-rules";
import {
  ACTIVE_VERSUS_SESSION_STORAGE_KEY,
  isResumableVersusMatchStatus,
  parseActiveVersusSessionStorageValue,
  serializeActiveVersusSession,
  shouldAnnounceHydratedVersusWave,
  shouldBlockNonVersusStart,
  shouldNotifyServerBeforeVersusExit,
  reconcileVersusProgress,
  reconcileScoreDeliveries,
  readMatchScore,
  updateRunScore,
  versusHydrationPlan,
} from "./versus-session-rules";
import { CloudflareVersusRealtime, realtimeMode } from "./cloudflare-realtime";
import {
  createVersusSnapshotRefresh,
  type VersusSnapshotRefresh,
} from "./versus-snapshot-refresh";
import {
  changeManagedPassword,
  checkGuestDeviceAccess,
  completeManagedPasswordReset,
  ensureNeonCompatibleSession,
  continueWithPixelPulse,
  isPixelPulseAvailable,
  isPixelPulseReturnAvailable,
  getRealtimeAccessToken,
  isNeonDataEnabled,
  revokeDataSessionForSignOut,
  setDataSession,
  setRealtimeMutationListener,
  supabase,
  verifyCurrentNeonSession,
} from "./skyway-client";
import {
  getEffectiveCharacterTestMode,
  isAdminTestModeActive,
  isCharacterAvailable,
} from "./admin-test-mode-rules";
import {
  ECHO_QUESTS,
  HEX_CHAKRAM_COOLDOWN_MS,
  HEX_DAMNATION_PER_VOID_CAP,
  HEX_HADES_DODGE_INTERVAL_MS,
  HEX_HADES_MAX_MISSES,
  HEX_HADES_REQUIRED_DODGES,
  activateEchoMirrorRealm,
  advanceHexVoidCut,
  beginEchoKnowingCharge,
  addHeatfeastSpending,
  advanceEchoQuest,
  advanceMirageInvasion,
  becomeHexGod,
  collectHexDamnedForVoid,
  consumeHeatfeast,
  completeEchoKnowingCharge,
  cancelEchoKnowingCharge,
  createEchoQuestState,
  createEchoKnowingState,
  createGambitState,
  createHeatfeastState,
  createHexHadesChallenge,
  createHexState,
  createHexVoidCutState,
  createWildcardState,
  discardGambitCards,
  drawGambitWave,
  drawWildcard,
  enterHexVoid,
  evaluateGambitHand,
  getEchoEligiblePassives,
  getEchoKnowingBenefits,
  getEchoKnowingChargeProgress,
  getCometNaturalRemovalPrice,
  getCometSendPurchase,
  getGambitReward,
  getGambitRewardSchedule,
  getGambitWaveEffects,
  getHeatfeastBenefits,
  getHexDamnationBenefits,
  getHexVoidCutEffect,
  resolveHexGodDeath,
  resolveHexSoulHit,
  resolveEchoKnowingDeath,
  resolveEchoKnowingHit,
  resolveGambitVersusCoins,
  resolveHexChakram,
  resolveHexHadesInput,
  splitCometIncomingObstacles,
  startMirageInvasion,
  summonHexSouls,
  activateHexThrone,
  type EchoQuestId,
  type EchoQuestProgress,
  type EchoQuestState,
  type EchoKnowingState,
  type GambitState,
  type GambitHand,
  type GambitRewardSchedule,
  type HexState,
  type HexHadesRune,
  type HexVoidCutState,
  type HeatfeastState,
  type MirageInvasionState,
  type PassiveCandidate,
  type StandardCard,
  type WildcardCard,
  type WildcardRoundEffect,
  type WildcardState,
} from "./advanced-character-rules";
import {
  ATLAS_STARTING_HEARTS,
  MUSE_RHYTHM_DURATION_MS,
  MUSE_RHYTHM_MAX_HITS,
  addToBrokerFund,
  clampMuseRhythmHits,
  calculateTankDamage,
  claimBrokerCoinFund,
  generateJesterWaveEffect,
  getCitadelOpeningBlocks,
  getFortuneGemSpawnChance,
  getMuseReward,
  getMuseRemainingObstacleSlots,
  getProspectorGemWarningSchedule,
  getScribeHazardCap,
  moveBrokerFundsForWave,
  resolveWeaverSnowflake,
  selectSentinelAnalyzedSource,
  settleBrokerFundsOnDeath,
  type HazardKind,
  type TankCharacterKey,
} from "./character-balance-rules";
import {
  ATTACK_POINT_COSTS,
  CURRENT_RULES,
  GROVE_RULES,
  MAP_IDS,
  VOLCANO_RULES,
  activatePitchKatana,
  confirmPitchKatana,
  applyMapHealthModifiers,
  chooseNaturalObstacle,
  createFactoryConveyorState,
  createPitchKatanaState,
  getAttackPointsForCoin,
  getAttackPointCost,
  getAllowedHealing,
  planBotAttackPurchases,
  canPurchaseAttack,
  countPriorAttackPurchases,
  getFrozenTurnDelaySeconds,
  resolveRuinsPumpkin,
  getAvailableAttacks,
  getCurrentAllowedLaneIndexes,
  getFactoryObstacleSpeedMultiplier,
  getMapRules,
  pitchKatanaActiveSeconds,
  getNewVolcanoStationaryDamage,
  isCharacterClassAllowed,
  isPitchKatanaMovementLocked,
  resetPitchKatanaAtWaveEnd,
  resolveCurrentInteraction,
  resolvePitchKatanaCollision,
  settlePitchKatanaWindow,
  type AttackId,
  type FactoryConveyorState,
  type MapId,
  type PitchKatanaState,
  type PurchasableAttackId,
} from "./arena-map-rules";
import { MAP_GUIDES } from "./gameplay-guide";
import {
  VORTEX_SPEED_FACTOR,
  createTerminalCourse,
  combineTerminalCourse,
  visibleTerminalCourse,
  mapContactDamage,
  mapScoreBonus,
  vortexBlocksTurn,
  resolveTerminalSword,
  terminalMelonScore,
  terminalFacingForKey,
  isTerminalMoveAllowed,
  type TerminalFacing,
  type SwordState,
  type CourseItem,
} from "./meadow-terminal-rules";
import {
  WAVE_PROGRESS_LENGTH,
  canReleasePurchasedAttack,
  getAttackReleaseProgresses,
  getWaveSpeedMultiplier,
} from "./attack-delivery-rules";
import { advanceGemStreak, formatGemStreakNotice } from "./gem-streak-rules";
import { resolveMobileLaneIntent } from "./mobile-lane-controls";
import { mapRequestIsCurrent, ruinsWaveGate, shouldApplyTerminalFacing } from "./map-refresh-runtime";
type Kind =
  | "pumpkin"
  | "gem"
  | "coin"
  | "melon"
  | "mushroom"
  | "car"
  | "log"
  | "snowflake"
  | "current"
  | "rock"
  | "barrel"
  | "spikes"
  | "vortex";
type Item = {
  id: number;
  lane: number;
  y: number;
  kind: Kind;
  attackToken?: string;
  attackGroup?: number;
  attackEscapeLane?: number;
  attackSafeLanes?: readonly number[];
  formationSpeed?: number;
  seededUntilWave?: number;
  deactivated?: boolean;
  scheduledAt?: number;
  attackReleaseProgress?: number;
  sharedCourse?: boolean;
  attackCoinReplacement?: boolean;
  spawnedWave?: number;
  dashGreen?: boolean;
  guardBlue?: boolean;
  bloomFirst?: boolean;
  special?: import("./overhaul-runtime").OverhaulItem["special"];
  stoppedUntil?: number;
  accelerated?: boolean;
  overhaulDamageMultiplier?:number;
};
type GameMode = EndlessMode;
type OracleProphecy = "no-hit" | "completion" | "near-death";
const ORACLE_PROPHECY_COPY: Record<
  OracleProphecy,
  { condition: string; reward: string; reducedReward: string }
> = {
  "no-hit": {
    condition: "FINISH WITHOUT CONTACT",
    reward: "NEXT WAVE INVINCIBLE",
    reducedReward: "NEXT WAVE 10-SECOND SHIELD",
  },
  completion: {
    condition: "GET HIT · FINISH ABOVE 1 HP",
    reward: "FULL HEAL",
    reducedReward: "+2 HP",
  },
  "near-death": {
    condition: "FINISH AT 1 HP OR LESS",
    reward: "CHOOSE A HEALER PASSIVE",
    reducedReward: "LEARN A RANDOM HEALER PASSIVE",
  },
};
type AbilityChoice =
  | { kind: "lifeline-lane" }
  | { kind: "pacer-character" }
  | { kind: "oracle-prophecy" }
  | { kind: "oracle-passive"; options: CharacterKey[] }
  | {
      kind: "mimic-passives";
      options: CharacterKey[];
      selected: CharacterKey[];
    }
  | {
      kind: "echo-passives";
      quest: EchoQuestId;
      options: CharacterKey[];
      selected: CharacterKey[];
      nextWave: number;
    }
  | { kind: "scribe-hazard"; options: Kind[]; nextWave: number }
  | { kind: "comet-remove"; options: Kind[]; targetWave: number }
  | null;
type PulseGameState = {
  hits: number;
  prompt: "A" | "S" | "D" | "F";
  endsAt: number;
  remaining: number;
};
type MuseGameState = {
  hits: number;
  attempts: number;
  prompt: "A" | "S" | "D" | "F";
  endsAt: number;
  remaining: number;
};
type ProspectorWarning = {
  itemId: number;
  lane: number;
  spawnAt: number;
};
type GambitRunReward = GambitRewardSchedule;
type HexVoidSession = {
  endsAt: number;
  remaining: number;
  encounter: "damned" | "hades";
  collected: number;
  hadesDodges: number;
  hadesMisses: number;
  hadesPrompt: HexHadesRune;
  hadesNextDodgeAt: number;
};
const HEX_HADES_RUNES: readonly HexHadesRune[] = ["A", "S", "D", "F"];
const getNextHexHadesRune = (previous?: HexHadesRune): HexHadesRune => {
  const choices = previous
    ? HEX_HADES_RUNES.filter((rune) => rune !== previous)
    : HEX_HADES_RUNES;
  return choices[Math.floor(Math.random() * choices.length)] ?? "A";
};
type PlayerReport = {
  id: number;
  user_id: string;
  username: string | null;
  report_type: string;
  message: string;
  status: string;
  created_at: string;
};
type AdminUser = {
  user_id: string;
  email: string;
  username: string | null;
  role: "main" | "co_admin";
};
type BanAppeal = {
  id: number;
  user_id: string;
  username: string | null;
  email: string;
  ban_id: number | null;
  ban_scope: string | null;
  ban_note: string | null;
  player_note: string;
  status: "pending" | "approved" | "denied";
  created_at: string;
  reviewed_at: string | null;
  reviewed_by_username: string | null;
  reviewed_by_email: string | null;
  admin_note: string | null;
  appealed_ban_count: number;
  snapshot_active_ban_count: number;
  active_ban_count: number;
};
type MyBanAppeal = {
  has_active_ban: boolean;
  can_appeal: boolean;
  appeal: {
    id: number;
    ban_id: number | null;
    player_note: string;
    status: "pending" | "approved" | "denied";
    created_at: string;
    reviewed_at: string | null;
    admin_note: string | null;
  } | null;
};
type PlayerAccess = {
  device_id?: string;
  account_banned: boolean;
  device_banned: boolean;
  leaderboard_banned: boolean;
  active_bans?: Array<{
    id: number;
    scope: string;
    expires_at: string | null;
    reason: string | null;
  }>;
};
type Leader = { rank: number; username: string; high_score: number };
type VersusLeader = {
  rank: number;
  username: string;
  rating: number;
  provisional: boolean;
  matches_played: number;
  wins: number;
  losses: number;
  win_rate: number | string;
  current_streak: number;
  best_streak: number;
  best_wave: number;
  best_score: number;
  coins_collected: number;
  obstacle_points_spent: number;
  is_self: boolean;
};
type Rarity =
  "default" | "common" | "uncommon" | "rare" | "epic" | "legendary" | "mythic";
const RARITY_ORDER: Readonly<Record<Rarity, number>> = {
  default: -1,
  common: 0,
  uncommon: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
  mythic: 5,
};
type Unlock = {
  item_key: string;
  item_type: "class" | "character" | "player" | "obstacle" | "environment";
  rarity: Rarity;
};
type ExtractionResult = Unlock & {
  is_new: boolean;
  category: "character" | "cosmetic";
  display_name?: string;
  pull_number?: number;
  draw_profile?: PullProfile;
};
type CatalogItem = Unlock & {
  display_name?: string;
  extractable?: boolean;
};
type StoredLoadout = {
  class_key?: string | null;
  character_key?: string | null;
  player_cosmetic?: string | null;
  obstacle_cosmetic?: string | null;
  environment_cosmetic?: string | null;
} | null;
type ExtractionAnimation = "idle" | "shaking" | "opening";
type PlayScope = "single" | "versus" | "practice";
type MainView = "endless" | "versus" | "photon" | "modes" | "quests" | "progress";
type VersusMode = DuelMode;
type PlayerProgression = {
  level: number;
  xp: number;
  xp_required: number;
  lifetime_xp: number;
  completed_runs: number;
  gameplay_seconds: number;
  playtime_revision: number;
  ranked_unlocked: boolean;
  ranked_purchased: boolean;
  casual_unlocked?: boolean;
  rotating_unlocked?: boolean;
  unlimited_unlocked?: boolean;
  photon_unlocked?: boolean;
  progression_version: number;
  xp_awarded?: number;
};
type VersusAttackKind = AttackId;
type PendingVersusAttack = {
  id: string;
  kind: Kind;
  lane?: number;
  laneGroup?: number;
  lanePosition?: number;
  escapeLane?: number;
};
type CometRemovalReceipt = {
  receiptId: string;
  kind: Exclude<
    Kind,
    "gem" | "coin" | "melon" | "mushroom" | "pumpkin" | "current"
  >;
  wave: number;
};
type HeatfeastPayload = {
  stored?: number;
  consumed?: number;
  tracked_wave?: number;
  consumed_this_wave?: number;
};
type VersusAbilityStatePayload = {
  heatfeast?: HeatfeastPayload | null;
  pending_comet_removals?: Array<{
    receipt_id?: string;
    obstacle_type?: string;
    spawn_wave?: number;
  }>;
  self?: {
    purchase_counts?: Record<string, number>;
    ruins_banned_characters?: string[];
    ruins_pumpkins_missed?: number;
    ruins_pumpkin_wave?: number;
    terminal_facing?: number;
    lane_index?: number | null;
    hearts?: number;
    mirage_active?: boolean;
    mirage_used_wave?: number | null;
    mirage_started_at?: string | null;
    mirage_ends_at?: string | null;
    mirage_damage_dealt?: number;
  };
  opponent?: {
    lane_index?: number | null;
    hearts?: number;
    mirage_active?: boolean;
    mirage_started_at?: string | null;
    mirage_ends_at?: string | null;
    mirage_damage_dealt?: number;
  };
};
type OnlineGambitPayload = {
  hand?: StandardCard[];
  hand_size?: number;
  draw_remaining?: number;
  discard_count?: number;
  deck_cycle?: number;
  last_draw_wave?: number;
  best_hand?: ReturnType<typeof evaluateGambitHand>;
  discard_required?: number;
  reward_applied?: boolean;
  reward_wave?: number;
  reward_hand?: NonNullable<ReturnType<typeof evaluateGambitHand>>;
  reward_label?: string;
  stolen_coins?: number;
  doubled_coins?: number;
  self_coins?: number;
  opponent_coins?: number;
  reward_history?: Array<{
    wave?: number;
    hand?: NonNullable<ReturnType<typeof evaluateGambitHand>>;
    label?: string;
    stolen_coins?: number;
    doubled_coins?: number;
  }>;
};
const GAMBIT_HANDS = new Set<GambitHand>([
  "high-card",
  "pair",
  "two-pair",
  "three-of-a-kind",
  "straight",
  "flush",
  "full-house",
  "four-of-a-kind",
  "straight-flush",
  "royal-flush",
]);
const asGambitHand = (value: unknown): GambitHand | null =>
  typeof value === "string" && GAMBIT_HANDS.has(value as GambitHand)
    ? (value as GambitHand)
    : null;
type VersusStatePayload = {
  six_class?:unknown;
  map_rules?: Record<string, unknown> | null;
  wave_rules?: {
    wave?: number;
    conveyor_lane_index?: number | null;
    conveyor_speed_multiplier?: number | null;
    bonus_lane_index?: number | null;
    course_starts_at?: string | null;
    course_seed?: string | null;
  } | null;
  outcome?: string | null;
  match?: {
    status?: string;
    mode?: VersusMode;
    map_key?: string | null;
    map_selection_method?: string | null;
    map_candidates?: string[] | null;
    outcome?: string | null;
    is_draw?: boolean;
    second_death_bonus_points?: number;
    intermission_ends_at?: string | null;
    character_selection_ends_at?: string | null;
    setup_phase?: string | null;
    setup_deadline?: string | null;
    own_map_ban?: string | null;
    revealed_bans?: string[] | null;
    rng_rarity?: string | null;
    winner_user_id?: string | null;
  };
  self?: {
    purchase_counts?: Record<string, number>;
    ruins_banned_characters?: string[];
    obstacle_points?: number;
    ruins_pumpkins_missed?: number;
    ruins_pumpkin_wave?: number;
    ruins_pumpkin_last_wave?: number;
    terminal_facing?: number;
    hearts?: number;
    wave?: number;
    score?: number;
    status?: string;
    character_key?: string | null;
    character_class?: string | null;
    max_hearts?: number | null;
    current_wave_mushrooms?: number;
    total_mushrooms_collected?: number;
    eliminated_at?: string | null;
    death_order?: number | null;
    second_death_bonus_awarded?: boolean;
    character_confirmed?: boolean;
    final_score?: number | null;
    katana_broken?: boolean;
    katana_cooldown_until?: string | null;
    katana_cooldown_ends_at?: string | null;
    zenith_time_stop_until?: string | null;
    zenith_time_stop_used?: boolean;
    obstacle_speed_multiplier?: number;
    lane_index?: number | null;
    test_mode?: boolean;
    sword_durability?: number;
    sword_cooldown_until?: string | null;
    sword_damage_total?: number;
    terminal_wrap_wave?: number;
  };
  opponent?: {
    username?: string;
    character_key?: string | null;
    character_class?: string | null;
    hearts?: number;
    score?: number;
    status?: string;
    current_wave_mushrooms?: number;
    total_mushrooms_collected?: number;
    eliminated_at?: string | null;
    death_order?: number | null;
    second_death_bonus_awarded?: boolean;
    final_score?: number | null;
    zenith_time_stop_until?: string | null;
    zenith_time_stop_used?: boolean;
    obstacle_speed_multiplier?: number;
    lane_index?: number | null;
    sword_durability?: number;
    sword_cooldown_until?: string | null;
  };
  shared_attacks?: Array<{
    id: string;
    obstacle_type: string;
    lane_index?: number | null;
    spawn_wave?: number;
  }>;
  pending_attacks?: Array<{
    id?: string;
    obstacle_type?: string;
    lane_index?: number | null;
    lane_group?: number | null;
    lane_position?: number | null;
    escape_lane_index?: number | null;
    source?: string | null;
  }>;
};
const parseServerTime = (value: unknown, fallback: number) => {
  const parsed = typeof value === "string" ? Date.parse(value) : NaN;
  return Number.isFinite(parsed) ? parsed : fallback;
};
const readHeatfeastState = (
  value: unknown,
  fallbackWave: number,
): HeatfeastState | null => {
  if (!value || typeof value !== "object") return null;
  const payload = value as HeatfeastPayload;
  const stored = Number(payload.stored);
  const consumed = Number(payload.consumed);
  const trackedWave = Number(payload.tracked_wave);
  const consumedThisWave = Number(payload.consumed_this_wave);
  if (!Number.isFinite(stored) || !Number.isFinite(consumed)) return null;
  return {
    stored: Math.max(0, stored),
    consumed: Math.max(0, consumed),
    trackedWave: Number.isFinite(trackedWave)
      ? Math.max(1, Math.floor(trackedWave))
      : Math.max(1, Math.floor(fallbackWave)),
    consumedThisWave: Number.isFinite(consumedThisWave)
      ? Math.max(0, Math.min(100, consumedThisWave))
      : 0,
  };
};
const readFactoryConveyorFromWaveRules = (
  value: VersusStatePayload["wave_rules"],
  laneCount: number,
  expectedWave?: number,
): FactoryConveyorState | null => {
  if (!value) return null;
  const ruleWave = Number(value.wave);
  if (
    expectedWave !== undefined &&
    Number.isFinite(ruleWave) &&
    Math.round(ruleWave) !== expectedWave
  )
    return null;
  const lane = Number(value.conveyor_lane_index);
  const speedMultiplier = Number(value.conveyor_speed_multiplier);
  if (
    !Number.isInteger(lane) ||
    lane < 0 ||
    lane >= laneCount ||
    (speedMultiplier !== 0.5 && speedMultiplier !== 2)
  )
    return null;
  return { lane, speedMultiplier };
};

const isMapId = (value: unknown): value is MapId =>
  typeof value === "string" && (MAP_IDS as readonly string[]).includes(value);
const normalizeMapId = (value: unknown): MapId =>
  isMapId(value) ? value : "classic";

const TRACK_LANES = [0, 1, 2, 3, 4] as const;
const getTrackLanes = (laneCount: number) =>
  Array.from({ length: Math.max(1, Math.round(laneCount)) }, (_, lane) => lane);
const AMBIENT_HAZARDS: ReadonlyArray<Kind> = [
  "log",
  "snowflake",
  "rock",
  "barrel",
  "spikes",
];
const MAX_HAZARD_LANES = TRACK_LANES.length - 1;
const MAX_SAME_HAZARD_STREAK = 4;
// The largest obstacle art (a spiked rock) extends well beyond its body box.
// Keep a full visual footprint between any legacy/carried same-lane items.
const MIN_SAME_LANE_GAP = 24;
const HORIZON_PREVIEW_SIZE = 12;
const WAVE_HAZARD_PLAN_SIZE = 128;
const isHazardKind = (kind: Kind) =>
  kind !== "gem" &&
  kind !== "coin" &&
  kind !== "melon" &&
  kind !== "mushroom" &&
  kind !== "pumpkin";
const getAttackSafeLane = (
  kind: Kind,
  mapId: MapId,
  attackLane: number,
  preferredLane: number,
) =>
  getTrackLanes(getMapRules(mapId).laneCount)
    .filter((candidate) =>
      kind === "current"
        ? resolveCurrentInteraction(mapId, candidate, attackLane).kind ===
          "none"
        : candidate !== attackLane,
    )
    .sort(
      (left, right) =>
        Math.abs(left - preferredLane) - Math.abs(right - preferredLane) ||
        left - right,
    )[0];
const appendSafeAttackWave = (
  current: Item[],
  hazards: readonly Kind[],
  nextId: () => number,
  playerLane: number,
  laneCount: number = TRACK_LANES.length,
  mapId: MapId = "classic",
  attackTokens: readonly (string | undefined)[] = [],
  random: () => number = Math.random,
) => {
  if (hazards.length === 0) return current;
  const trackLanes = getTrackLanes(laneCount);
  const startingLane = Math.max(
    0,
    Math.min(trackLanes.length - 1, Math.round(playerLane)),
  );
  let previousLane = startingLane;
  const attackItems = hazards.map((kind, index): Item => {
    const allowedLanes =
      kind === "current"
        ? [...getCurrentAllowedLaneIndexes(mapId)]
        : trackLanes;
    const laneChoices = allowedLanes.filter((lane) => lane !== previousLane);
    const lane =
      laneChoices[Math.floor(random() * laneChoices.length)] ??
      allowedLanes[0] ??
      startingLane;
    const safeLane =
      getAttackSafeLane(kind, mapId, lane, startingLane) ?? startingLane;
    previousLane = lane;
    return {
      id: nextId(),
      lane,
      y: -12,
      kind,
      attackToken: attackTokens[index],
      attackGroup: index,
      attackEscapeLane: safeLane,
      attackSafeLanes: [safeLane],
    };
  });
  return [...current, ...attackItems];
};
const appendServerAttackGroups = (
  current: Item[],
  attacks: readonly PendingVersusAttack[],
  nextId: () => number,
  laneCount: number,
  playerLane: number,
  mapId: MapId,
) => {
  if (attacks.length === 0) return current;
  const normalizedLaneCount = Math.max(1, Math.round(laneCount));
  const orderedAttacks = [...attacks].sort(
    (left, right) =>
      (left.laneGroup ?? 0) - (right.laneGroup ?? 0) ||
      (left.lanePosition ?? 0) - (right.lanePosition ?? 0),
  );
  let fallbackLane = Math.max(
    0,
    Math.min(normalizedLaneCount - 1, Math.round(playerLane)),
  );
  const spawned = orderedAttacks.map((attack, index): Item => {
    const allowedLanes =
      attack.kind === "current"
        ? [...getCurrentAllowedLaneIndexes(mapId)]
        : getTrackLanes(normalizedLaneCount);
    const proposedLane = Number.isInteger(attack.lane)
      ? Math.max(0, Math.min(normalizedLaneCount - 1, Number(attack.lane)))
      : fallbackLane;
    const lane = allowedLanes.includes(proposedLane)
      ? proposedLane
      : (allowedLanes.find((candidate) => candidate >= fallbackLane) ??
        allowedLanes[0] ??
        fallbackLane);
    const declaredEscapeLane = Number(attack.escapeLane);
    const safeLaneCandidates = getTrackLanes(normalizedLaneCount).filter(
      (candidate) =>
        attack.kind === "current"
          ? resolveCurrentInteraction(mapId, candidate, lane).kind === "none"
          : candidate !== lane,
    );
    const safeLane =
      Number.isInteger(declaredEscapeLane) &&
      safeLaneCandidates.includes(declaredEscapeLane)
        ? declaredEscapeLane
        : (getAttackSafeLane(attack.kind, mapId, lane, playerLane) ??
          playerLane);
    fallbackLane = (lane + 1) % normalizedLaneCount;
    return {
      id: nextId(),
      lane,
      y: -12,
      kind: attack.kind,
      attackToken: attack.id,
      attackGroup: index,
      attackEscapeLane: safeLane,
      attackSafeLanes: [safeLane],
    };
  });
  return [...current, ...spawned];
};

const splitLaneUniqueAttackGroups = (items: readonly Item[]) => {
  return items.map((item) => [{ ...item, y: -12 }]);
};

const countKinds = (kinds: readonly Kind[]) => {
  const counts = new Map<Kind, number>();
  kinds.forEach((kind) => counts.set(kind, (counts.get(kind) ?? 0) + 1));
  return Array.from(counts.entries()).map(
    ([kind, count]) => `${kind.toUpperCase()} ×${count}`,
  );
};

const buildWaveHazardPlan = (
  mapId: MapId,
  versusRun: boolean,
  sameHazardLimit: number,
  startingStreak: { kind: Kind | null; count: number },
  random: () => number = Math.random,
  cappedKind: Kind | null = null,
  cappedCount = Number.POSITIVE_INFINITY,
) => {
  const kinds: Kind[] = [];
  let streak = { ...startingStreak };
  const canSelect = (kind: Kind) =>
    kind !== cappedKind ||
    kinds.filter((plannedKind) => plannedKind === cappedKind).length <
      cappedCount;
  for (let index = 0; index < WAVE_HAZARD_PLAN_SIZE; index += 1) {
    let selected: Kind = "log";
    {
      for (let attempt = 0; attempt < 8; attempt += 1) {
        const natural = chooseNaturalObstacle(
          versusRun ? mapId : "classic",
          random,
        );
        selected = natural === "spike" ? "spikes" : natural;
        if (
          (streak.count < sameHazardLimit || selected !== streak.kind) &&
          canSelect(selected)
        )
          break;
      }
      if (
        !canSelect(selected) ||
        (streak.count >= sameHazardLimit && selected === streak.kind)
      ) {
        const weightedFallback = Object.entries(
          getMapRules(versusRun ? mapId : "classic").naturalObstacleWeights,
        ).find(
          ([obstacle, weight]) =>
            Number(weight) > 0 &&
            (obstacle === "spike" ? "spikes" : obstacle) !== streak.kind &&
            canSelect((obstacle === "spike" ? "spikes" : obstacle) as Kind),
        )?.[0];
        if (weightedFallback)
          selected =
            weightedFallback === "spike"
              ? "spikes"
              : (weightedFallback as Kind);
      }
    }
    kinds.push(selected);
    streak =
      streak.kind === selected
        ? { kind: selected, count: streak.count + 1 }
        : { kind: selected, count: 1 };
  }
  return kinds;
};
const AUDIO_PREFERENCES_KEY = "skyway.audio.v1";
const DEVICE_TOKEN_KEY = "skyway.device.v1";
const getOrCreateDeviceToken = () => {
  try {
    const stored = window.localStorage.getItem(DEVICE_TOKEN_KEY);
    if (stored && /^[a-f0-9-]{36}$/i.test(stored)) return stored;
    const token = window.crypto.randomUUID();
    window.localStorage.setItem(DEVICE_TOKEN_KEY, token);
    return token;
  } catch {
    return window.crypto.randomUUID();
  }
};
const SOUNDTRACKS: ReadonlyArray<{
  id: Soundtrack;
  name: string;
  description: string;
  icon: string;
}> = [
  { id: "jazz", name: "JAZZ", description: "Swing · keys · bass", icon: "♬" },
  { id: "calm", name: "CALM", description: "Soft · dreamy · slow", icon: "☁" },
  {
    id: "energetic",
    name: "ENERGETIC",
    description: "Fast · bright · driving",
    icon: "⚡",
  },
];
const VERSUS_ATTACKS: ReadonlyArray<{
  kind: PurchasableAttackId;
  label: string;
  cost: (typeof ATTACK_POINT_COSTS)[PurchasableAttackId];
  icon: string;
  description: string;
}> = [
  {
    kind: "car",
    label: "CAR",
    cost: ATTACK_POINT_COSTS.car,
    icon: "▣",
    description: "Fast vehicle · 1 HP",
  },
  {
    kind: "snowflake",
    label: "SNOWFLAKE",
    cost: ATTACK_POINT_COSTS.snowflake,
    icon: "❄",
    description: "3-second freeze · every turn delayed 0.25 seconds",
  },
  {
    kind: "log",
    label: "LOG",
    cost: ATTACK_POINT_COSTS.log,
    icon: "▬",
    description: "Steady obstacle · 1 HP",
  },
  {
    kind: "spike",
    label: "SPIKE",
    cost: ATTACK_POINT_COSTS.spike,
    icon: "▲",
    description: "Warning flash · ground trap · 1 HP",
  },
  {
    kind: "rock",
    label: "ROCK",
    cost: ATTACK_POINT_COSTS.rock,
    icon: "◆",
    description: "Slow threat · 2 HP",
  },
  {
    kind: "barrel",
    label: "BARREL",
    cost: ATTACK_POINT_COSTS.barrel,
    icon: "◉",
    description: "Fast roll · 0.5 HP",
  },
  {
    kind: "current",
    label: "CURRENT",
    cost: ATTACK_POINT_COSTS.current,
    icon: "≈",
    description: `${CURRENT_RULES.directHitDamage} HP direct · ${CURRENT_RULES.edgeAdjacentDamage} HP edge-adjacent · pushes nearby runners`,
  },
];
const VERSUS_INTERMISSION_SECONDS = 10;
const VERSUS_MAX_HEARTS = 1_000_000_000;
const createVersusPickupNonce = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
const isCoinSetupError = (message: string) => {
  const normalized = message.toLowerCase();
  return [
    "schema cache",
    "could not find the function",
    "function public.award_1v1_points",
    "valid coin pickup id",
    "coins must be awarded",
    "invalid coin",
  ].some((fragment) => normalized.includes(fragment));
};
const normalizeVersusHearts = (value: number) => {
  const finiteValue = Number.isFinite(value) ? value : 0;
  return Math.min(VERSUS_MAX_HEARTS, Math.max(0, finiteValue));
};
// Preserve the exact hidden total at the network boundary; only the HUD rounds.
const normalizeVersusHeartsForServer = (value: number) =>
  normalizeVersusHearts(value);
const getDisplayedHearts = (value: number) =>
  Math.max(0, Math.ceil((Number.isFinite(value) ? value : 0) * 2) / 2);
const getDisplayedAttackPoints = (value: number) =>
  Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
const normalizeVersusObstacle = (value: unknown): Kind | null => {
  if (value === "spike" || value === "spikes") return "spikes";
  if (
    value === "barrel" ||
    value === "log" ||
    value === "car" ||
    value === "snowflake" ||
    value === "current" ||
    value === "rock"
  )
    return value;
  return null;
};
const BOT_MAX_HEARTS = 3;
const BLITZ_COOLDOWN_MS = 10000;
const HAMMER_COOLDOWN_MS = 20000;
const VIAL_ENDLESS_COOLDOWN_MS = 120000;
const VERSUS_ATTACK_DAMAGE: Readonly<Record<VersusAttackKind, number>> = {
  barrel: 0.5,
  log: 1,
  car: 1,
  snowflake: 0,
  current: 0.5,
  spike: 1,
  rock: 2,
};
const simulateBotWave = (
  currentHearts: number,
  attacks: readonly VersusAttackKind[],
  waveNumber: number,
  maximumHearts: number = BOT_MAX_HEARTS,
  sentDamageMultiplier = 1,
  random: () => number = Math.random,
  smokeExposure = 0,
) => {
  let nextHearts = currentHearts;
  let chilled = false;
  let landed = 0;
  let dodged = 0;
  const ambientHitChance = Math.min(0.48, 0.08 + waveNumber * 0.018);
  if (random() < ambientHitChance) {
    const ambientDamage = [0.5, 1, 1, 2][Math.floor(random() * 4)];
    nextHearts -= ambientDamage;
    landed += 1;
  }
  attacks.forEach((attack) => {
    const dodgeChance = Math.max(
      0.3,
      0.68 - waveNumber * 0.008 - (chilled ? 0.18 : 0) - Math.min(0.2, Math.max(0,smokeExposure)/50),
    );
    if (random() < dodgeChance) {
      dodged += 1;
      return;
    }
    landed += 1;
    if (attack === "snowflake") {
      chilled = true;
      return;
    }
    nextHearts -= VERSUS_ATTACK_DAMAGE[attack] * sentDamageMultiplier;
  });
  const heartsAfterDamage = Math.max(0, nextHearts);
  const heartsAfterHealing =
    heartsAfterDamage > 0 ? Math.min(maximumHearts, heartsAfterDamage + 1) : 0;
  return {
    hearts: heartsAfterDamage,
    heartsAfterDamage,
    heartsAfterHealing,
    landed,
    dodged,
  };
};
const secondsUntil = (value: unknown, fallback: number) => {
  if (typeof value !== "string") return fallback;
  const deadline = Date.parse(value);
  if (!Number.isFinite(deadline)) return fallback;
  return Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
};
const readActiveVersusSession = () => {
  if (typeof window === "undefined") return null;
  try {
    const rawValue = window.sessionStorage.getItem(
      ACTIVE_VERSUS_SESSION_STORAGE_KEY,
    );
    const session = parseActiveVersusSessionStorageValue(rawValue);
    if (rawValue !== null && !session)
      window.sessionStorage.removeItem(ACTIVE_VERSUS_SESSION_STORAGE_KEY);
    return session;
  } catch {
    return null;
  }
};
const rememberActiveVersusSession = (matchId: string, status: unknown) => {
  if (typeof window === "undefined") return;
  const serialized = serializeActiveVersusSession({
    matchId,
    status: isResumableVersusMatchStatus(status) ? status : "playing",
  });
  if (!serialized) return;
  try {
    window.sessionStorage.setItem(
      ACTIVE_VERSUS_SESSION_STORAGE_KEY,
      serialized,
    );
  } catch {
    // A blocked storage API should not stop an otherwise healthy 1v1.
  }
};
const forgetActiveVersusSession = () => {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(ACTIVE_VERSUS_SESSION_STORAGE_KEY);
  } catch {
    // A blocked storage API should not stop cleanup elsewhere.
  }
};
type VersusPhase =
  | "idle"
  | "searching"
  | "ready"
  | "playing"
  | "intermission"
  | "eliminated"
  | "finished";
const CLASS_CHARACTERS = OVERHAUL_CLASSES;
type RosterCharacterKey =
  (typeof CLASS_CHARACTERS)[keyof typeof CLASS_CHARACTERS][number]["key"];
type CharacterClassKey = keyof typeof CLASS_CHARACTERS;
const getCharacterClassKey = (characterKey: string): CharacterClassKey =>
  (Object.keys(CLASS_CHARACTERS) as CharacterClassKey[]).find((classKey) =>
    CLASS_CHARACTERS[classKey].some(
      (character) => character.key === characterKey,
    ),
  ) ?? "runner";
const CHARACTER_ABILITIES: Record<string,{name:string;description:string}> = Object.fromEntries(OVERHAUL_CHARACTERS.map(c=>[c.key,{name:c.ability,description:c.description}]));
type CharacterKey = RosterCharacterKey;
const CHARACTER_ROSTER = Object.values(CLASS_CHARACTERS).flat();
const ECHO_PASSIVE_CANDIDATES: readonly PassiveCandidate[] =
  CHARACTER_ROSTER.filter(character=>character.classKey!=="chaotic").map((character) => {
    const classKey = getCharacterClassKey(character.key);
    return {
      key: character.key,
      name: character.name,
      category: classKey === "medic" ? "healer" : classKey,
      rarity: character.rarity,
    };
  });
const MIMIC_PASSIVE_KEYS = CHARACTER_ROSTER.filter(
  (character) => RARITY_ORDER[character.rarity] <= RARITY_ORDER.rare,
).map((character) => character.key as CharacterKey);
const getValidatedVersusCharacter = (
  characterValue: unknown,
  classValue: unknown,
) => {
  const characterKey =
    typeof characterValue === "string" &&
    Object.prototype.hasOwnProperty.call(CHARACTER_ABILITIES, characterValue)
      ? (characterValue as CharacterKey)
      : "runner_ace";
  const catalogClass = getCharacterClassKey(characterKey);
  const requestedClass =
    typeof classValue === "string" &&
    Object.prototype.hasOwnProperty.call(CLASS_CHARACTERS, classValue)
      ? (classValue as CharacterClassKey)
      : null;
  const characterClass =
    requestedClass &&
    CLASS_CHARACTERS[requestedClass].some(
      (character) => character.key === characterKey,
    )
      ? requestedClass
      : catalogClass;
  return { characterKey, characterClass };
};
const getCharacterMaxHearts = (key: string, _category: string) => overhaulCharacter(key)?.maxHp ?? 3;
const getCharacterStartingHearts = (key:string, _category:string) => overhaulCharacter(key)?.startingHp ?? 3;
const PHANTOM_BLOODMOON_HAZARDS: readonly Kind[] = [
  "car",
  "log",
  "rock",
  "barrel",
  "spikes",
  "current",
];
const getCharacterDefinition = (characterKey: string) =>
  CHARACTER_ROSTER.find((character) => character.key === characterKey) ??
  CLASS_CHARACTERS.runner[0];
const STARTER_CHARACTER_KEYS: ReadonlySet<CharacterKey> = OVERHAUL_STARTERS;
const isStarterCharacter = (characterKey?: string | null) =>
  Boolean(
    characterKey && STARTER_CHARACTER_KEYS.has(characterKey as CharacterKey),
  );
const orderRosterWithStarterFirst = (
  roster: ReadonlyArray<(typeof CHARACTER_ROSTER)[number]>,
) =>
  [...roster].sort(
    (left, right) =>
      RARITY_ORDER[left.rarity] - RARITY_ORDER[right.rarity] || Number(isStarterCharacter(right.key)) - Number(isStarterCharacter(left.key)),
  );
const isCharacterOwned = (owned: Unlock[], characterKey?: string | null) =>
  Boolean(
    characterKey &&
    (isStarterCharacter(characterKey) ||
      owned.some(
        (item) =>
          item.item_type === "character" && item.item_key === characterKey,
      )),
  );
const normalizeOwnedLoadout = (
  owned: Unlock[],
  loadout: StoredLoadout,
  allowAnyCharacter = false,
) => {
  const owns = (itemType: Unlock["item_type"], itemKey?: string | null) =>
    Boolean(
      itemKey &&
      owned.some(
        (item) => item.item_type === itemType && item.item_key === itemKey,
      ),
    );
  const requestedCharacter = loadout?.character_key ?? "runner_ace";
  const characterKey =
    requestedCharacter in CHARACTER_ABILITIES &&
    (allowAnyCharacter || isCharacterOwned(owned, requestedCharacter))
      ? requestedCharacter
      : "runner_ace";
  const classKey = getCharacterClassKey(characterKey);
  return {
    classKey,
    characterKey,
    playerCosmetic: owns("player", loadout?.player_cosmetic)
      ? (loadout?.player_cosmetic ?? "")
      : "",
    obstacleCosmetic: owns("obstacle", loadout?.obstacle_cosmetic)
      ? (loadout?.obstacle_cosmetic ?? "")
      : "",
    environmentCosmetic: owns("environment", loadout?.environment_cosmetic)
      ? (loadout?.environment_cosmetic ?? "")
      : "",
  };
};
const BASE_ITEM_SPEED = 0.0452;
const ATTACK_COIN_SPAWN_CHANCE = 0.27;

const GAME_MODE_RULES = {
  normal: { scoreMultiplier: 1, hazardLaneLimit: MAX_HAZARD_LANES },
  hard: { scoreMultiplier: HARD_SCORE_MULTIPLIER, hazardLaneLimit: 3 },
  hardcore: { scoreMultiplier: HARDCORE_SCORE_MULTIPLIER, hazardLaneLimit: 3 },
} as const satisfies Record<
  GameMode,
  { scoreMultiplier: number; hazardLaneLimit: number }
>;
const getCumulativeXpForLevel = cumulativeXpForLevel;
const createEmptyPlayerProgression = (): PlayerProgression => ({
  level: 0,
  xp: 0,
  xp_required: getCumulativeXpForLevel(1),
  lifetime_xp: 0,
  completed_runs: 0,
  gameplay_seconds: 0,
  playtime_revision: 0,
  ranked_unlocked: false,
  ranked_purchased: false,
  progression_version: 0,
});
const INVENTORY_CLASSES: ReadonlyArray<{
  key: keyof typeof CLASS_CHARACTERS;
  label: string;
  description: string;
}> = [
  {
    key: "runner",
    label: "RUNNER",
    description: "Abilities mainly change movement or score.",
  },
  {
    key: "medic",
    label: "HEALER",
    description: "Abilities mainly change healing or maximum HP.",
  },
  {
    key: "tank",
    label: "TANK",
    description:
      "Abilities mainly reduce damage or add health without special healing.",
  },
  {
    key: "trickster",
    label: "TRICKSTER",
    description:
      "Special actions trigger shields, invincibility, or other rewards.",
  },
  {
    key: "misc",
    label: "TACTICIAN",
    description: "Abilities that do not fit the other four roles.",
  },
  {key:"chaotic",label:"CHAOTIC",description:"Unusual rules and wave challenges. Legal on Classic, Pitch, Factory and Meadow."},
];
function MigrationMaintenanceScreen() {
  return (
    <main className="migration-maintenance" role="main">
      <section aria-labelledby="migration-maintenance-title">
        <span aria-hidden="true">◆</span>
        <small>SKYWAY SPRINT</small>
        <h1 id="migration-maintenance-title">PIT STOP IN PROGRESS</h1>
        <p>
          The game is briefly paused while player data moves to its new home.
          Your account and progress are safe.
        </p>
        <strong>PLEASE CHECK BACK SOON</strong>
      </section>
    </main>
  );
}

export default function Home() {
  if (isMigrationMaintenanceMode()) return <MigrationMaintenanceScreen />;
  return <SkywayGame />;
}

function SkywayGame() {
  const [pixelLinked, setPixelLinked] = useState(false);
  const [stardust, setStardust] = useState(0);
  const [runXpTotal, setRunXpTotal] = useState<number | null>(null);
  const [runXpError, setRunXpError] = useState(false);
  const [leadersLoading, setLeadersLoading] = useState(false);
  const [leadersError, setLeadersError] = useState("");
  const [attackPurchaseCounts, setAttackPurchaseCounts] = useState<
    Record<string, number>
  >({});
  const [ruinsBannedCharacters, setRuinsBannedCharacters] = useState<string[]>(
    [],
  );
  const [pumpkinsMissed, setPumpkinsMissed] = useState(0);
  const pumpkinMissedRef = useRef(0);
  const pumpkinWaveRef = useRef(0);
  const pumpkinSpawnProgressRef = useRef(0);
  const pumpkinOutcomesRef = useRef(new Set<number>());
  const pumpkinServerWaveRef = useRef(0);
  const pumpkinHighestOutcomeRef = useRef(0);
  const pumpkinPendingRef = useRef(new Map<number, boolean>());
  const pumpkinSyncBusyRef = useRef(false);
  const pumpkinBoundaryWaitRef = useRef<number | null>(null);
  const [meadowBonusLane, setMeadowBonusLane] = useState(0);
  const meadowBonusLaneRef = useRef(0);
  const vortexGravityRef = useRef({ blockedDirection: 0, until: 0 });
  const vortexSeenRef = useRef(new Set<number>());
  const terminalSwordRef = useRef<SwordState>({
    durability: 4,
    cooldownUntil: 0,
  });
  const terminalRivalSwordRef = useRef<SwordState>({
    durability: 4,
    cooldownUntil: 0,
  });
  const terminalSwordBusyRef = useRef(false);
  const terminalFacingRef = useRef<TerminalFacing>(0);
  const terminalServerFacingRef = useRef<TerminalFacing>(0);
  const terminalFacingIntentRef = useRef(0);
  const [terminalFacing, setTerminalFacing] = useState<TerminalFacing>(0);
  const terminalDamageSeenRef = useRef(0);
  const terminalWrapWaveRef = useRef(0);
  const terminalCourseRef = useRef<{
    wave: number;
    startsAt: number;
    items: readonly CourseItem[];
  }>({ wave: 0, startsAt: 0, items: [] });
  const terminalConsumedRef = useRef(new Set<number>());
  const terminalSharedAttacksRef = useRef<CourseItem[]>([]);
  const terminalPositionQueueRef = useRef<Promise<void>>(Promise.resolve());
  const mapRefreshIdentityRef = useRef({ userId: null as string | null, generation: -1 });
  const [terminalSwordVersion, setTerminalSwordVersion] = useState(0);
  const [lane, setLane] = useState(2),
    [items, setItems] = useState<Item[]>([]),
    [score, setRenderedScore] = useState(0),
    [waveProgress, setWaveProgress] = useState(0),
    [gems, setGems] = useState(0),
    [highScore, setHighScore] = useState(0),
    [gemBump, setGemBump] = useState(false),
    [hearts, setHearts] = useState(3),
    [wave, setWave] = useState(1),
    [running, setRunning] = useState(false),
    [runIsTestMode, setRunIsTestMode] = useState(false),
    [paused, setPaused] = useState(false),
    [pauseMenuOpen, setPauseMenuOpen] = useState(false),
    [wavePause, setWavePause] = useState(false),
    [waveMessage, setWaveMessage] = useState(""),
    [over, setOver] = useState(false),
    [versusGuideOpen, setVersusGuideOpen] = useState(false),
    [flash, setFlash] = useState(""),
    [invincible, setInvincible] = useState(false),
    [slowed, setSlowed] = useState(false),
    [abilityNotice, setAbilityNotice] = useState(""),
    [shopOpen, setShopOpen] = useState(false),
    [shopStatus, setShopStatus] = useState(""),
    [directPurchaseKey, setDirectPurchaseKey] = useState(""),
    [directPurchaseBusy, setDirectPurchaseBusy] = useState(false),
    [inventoryOpen, setInventoryOpen] = useState(false),
    [inventoryStatus, setInventoryStatus] = useState(""),
    [characterEquipBusy, setCharacterEquipBusy] = useState(false),
    [extractBusy, setExtractBusy] = useState(false),
    [extractQuantities, setExtractQuantities] = useState<
      Record<ExtractionOption, number>
    >({ normal: 1, rare: 1, legendary: 1 }),
    [extractingOption, setExtractingOption] = useState<ExtractionOption | null>(
      null,
    ),
    [extractAnimation, setExtractAnimation] =
      useState<ExtractionAnimation>("idle"),
    [leaderboardOpen, setLeaderboardOpen] = useState(false),
    [updateLogOpen, setUpdateLogOpen] = useState(false),
    [leaders, setLeaders] = useState<Leader[]>([]);
  const [guest, setGuest] = useState(false);
  const [hasLegacyAudio, setHasLegacyAudio] = useState(false);
  const [soundtrack, setSoundtrack] = useState<Soundtrack>("energetic"),
    [musicVolume, setMusicVolume] = useState(0.45),
    [sfxVolume, setSfxVolume] = useState(0.7),
    [runCharacterOverride, setRunCharacterOverride] =
      useState<CharacterKey | null>(null),
    [abilityChoice, setAbilityChoice] = useState<AbilityChoice>(null),
    [abilityStateVersion, setAbilityStateVersion] = useState(0),
    [abilitySidePanelCollapsed, setAbilitySidePanelCollapsed] = useState(false),
    [tonicIngredients, setTonicIngredients] = useState(0),
    [tonicPotion, setTonicPotion] = useState<0 | 1 | 2 | 3>(0),
    [oracleProphecies, setOracleProphecies] = useState<OracleProphecy[]>([]),
    [oracleCompleted, setOracleCompleted] = useState(0),
    [pulseGame, setPulseGame] = useState<PulseGameState | null>(null),
    [museGame, setMuseGame] = useState<MuseGameState | null>(null),
    [museReward, setMuseReward] = useState<ReturnType<
      typeof getMuseReward
    > | null>(null),
    [mimicSelectedAbilities, setMimicSelectedAbilities] = useState<
      CharacterKey[]
    >([]),
    [scribeHazard, setScribeHazard] = useState<Kind | null>(null),
    [prospectorWarnings, setProspectorWarnings] = useState<ProspectorWarning[]>(
      [],
    ),
    [wildcardCard, setWildcardCard] = useState<WildcardCard | null>(null),
    [wildcardEffect, setWildcardEffect] = useState<WildcardRoundEffect | null>(
      null,
    ),
    [gambitState, setGambitState] = useState<GambitState>(() =>
      createGambitState("initial"),
    ),
    [gambitPanelOpen, setGambitPanelOpen] = useState(false),
    [gambitSelectedCards, setGambitSelectedCards] = useState<string[]>([]),
    [gambitRunReward, setGambitRunReward] = useState<GambitRunReward | null>(
      null,
    ),
    [gambitMaxHeartsOverride, setGambitMaxHeartsOverride] = useState<
      number | null
    >(null),
    [echoQuestState, setEchoQuestState] = useState<EchoQuestState>(() =>
      createEchoQuestState(),
    ),
    [echoSelectedAbilities, setEchoSelectedAbilities] = useState<
      CharacterKey[]
    >([]),
    [echoProgress, setEchoProgress] = useState<EchoQuestProgress>({
      highestWaveReached: 0,
      totalHeartsHealed: 0,
      totalDamageTaken: 0,
      allTrickstersUnlocked: false,
      wavesCompletedAfterUnlockingAllTricksters: 0,
      ideaCompletedByGameRule: false,
      allCharactersUnlocked: false,
    }),
    [echoKnowingState, setEchoKnowingState] = useState<EchoKnowingState>(() =>
      createEchoKnowingState(),
    ),
    [echoChargePercent, setEchoChargePercent] = useState(0),
    [hexState, setHexState] = useState<HexState>(() => createHexState()),
    [hexVoid, setHexVoid] = useState<HexVoidSession | null>(null),
    [heatfeastState, setHeatfeastState] = useState<HeatfeastState>(() =>
      createHeatfeastState(),
    ),
    [mirageInvasion, setMirageInvasion] = useState<MirageInvasionState | null>(
      null,
    ),
    [versusOpponentMirageUntil, setVersusOpponentMirageUntil] = useState(0),
    [versusOpponentLane, setVersusOpponentLane] = useState(0),
    [waveForecast, setWaveForecast] = useState<string[]>([]),
    [waveForecastCollapsed, setWaveForecastCollapsed] = useState(false),
    [deferredAttackGroups, setDeferredAttackGroups] = useState<Item[][]>([]),
    [velocityDisplayPercent, setVelocityDisplayPercent] = useState(0),
    [phantomHealthCap, setPhantomHealthCap] = useState(3),
    [phantomLord, setPhantomLord] = useState(false);
  const id = useRef(0),
    last = useRef(0),
    itemsSnapshotRef = useRef<Item[]>(items),
    deferredAttackGroupsRef = useRef<Item[][]>(deferredAttackGroups),
    userIdRef = useRef<string | null>(null),
    authSessionUserIdRef = useRef<string | null>(null),
    authSessionGenerationRef = useRef(0),
    runIsTestModeRef = useRef(false),
    gemsRef = useRef(0),
    gemStreakRef = useRef(0),
    gemStreakGenerationRef = useRef(0),
    gemStreakResetPendingRef = useRef(false),
    gemClaimQueueRef = useRef<Promise<void>>(Promise.resolve()),
    mobileLaneGestureRef = useRef<{
      pointerId: number;
      startX: number;
      startY: number;
    } | null>(null),
    scoreRef = useRef(0),
    waveRef = useRef(1),
    waveProgressRef = useRef(0),
    highScoreRef = useRef(0),
    scoreCarryRef = useRef(0),
    currentCoinMultiplierRef = useRef(1),
    pacerRushRemainingRef = useRef(0),
    pacerRevivalUsedRef = useRef(false),
    courierBoostRemainingRef = useRef(0),
    dashBoostRemainingRef = useRef(0),
    dashCooldownRemainingRef = useRef(0),
    blitzBoostRemainingRef = useRef(0),
    blitzCooldownRemainingRef = useRef(0),
    strideMoveCountRef = useRef(0),
    vectorBlockWaveRef = useRef(0),
    haloPartsRef = useRef(0),
    relayChargesRef = useRef(0),
    velocityChargeMsRef = useRef(0),
    velocityMilestoneRef = useRef(0),
    velocityDisplayPercentRef = useRef(0),
    waveSpawnPlanRef = useRef<{
      wave: number;
      kinds: Kind[];
      cursor: number;
    } | null>(null),
    timeStopUsedRef = useRef(false),
    timeStopRemainingRef = useRef(0),
    timeStopDeadlineRef = useRef(0),
    permanentObstacleSlowRef = useRef(1),
    collisionWaveRef = useRef(0),
    damageTakenWaveRef = useRef(0),
    driftBoostRemainingRef = useRef(0),
    driftLastMoveAtRef = useRef(0),
    driftStackPercentRef = useRef(0),
    sparkBoostRemainingRef = useRef(0),
    sparkGemCountRef = useRef(0),
    fortuneGemCountRef = useRef(0),
    flareDamageWaveRef = useRef(0),
    flareBoostWaveRef = useRef(0),
    orbitCooldownRemainingRef = useRef(0),
    invincibleUntilRef = useRef(0),
    invincibilityTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null),
    abilityNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null),
    waveAnnouncementTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
      null,
    ),
    rogueGrazeCooldownUntilRef = useRef(0),
    rogueGrazeMeterRef = useRef(0),
    rogueGrazedItemIdsRef = useRef<Set<number>>(new Set()),
    bloomGemWaveRef = useRef(0),
    sproutSeedWaveRef = useRef(0),
    remedySnowflakeWaveRef = useRef(0),
    reserveHealStoredRef = useRef(false),
    beaconActiveRef = useRef(false),
    menderChargeRemainingRef = useRef(20000),
    menderHealedWaveRef = useRef(0),
    lifelineUsedRef = useRef(false),
    lifelineHookUsesRef = useRef(0),
    lifelineImmuneKindsRef = useRef<Set<Kind>>(new Set()),
    seraphTeleportChanceRef = useRef(100),
    atlasLaneElapsedRef = useRef(0),
    atlasLaneLimitRef = useRef(5000),
    reviveUsedRef = useRef(false),
    reviveFlyingRef = useRef(false),
    pulseUsedRef = useRef(false),
    oracleInvincibleWaveRef = useRef(0),
    oracleShieldWaveRef = useRef(0),
    oracleBorrowedAbilitiesRef = useRef<Set<CharacterKey>>(new Set()),
    rampartCollisionCountRef = useRef(0),
    flickerShieldWaveRef = useRef(0),
    switchLastDirectionRef = useRef(0),
    switchShieldCooldownUntilRef = useRef(0),
    turnLockedRef = useRef(false),
    delayedMoveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null),
    freezeEffectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null),
    damageLockedRef = useRef(false),
    frozenUntilRef = useRef(0),
    firstGuardWaveRef = useRef(0),
    mercyChainActiveRef = useRef(true),
    hammerCooldownUntilRef = useRef(0),
    wardenBlockWaveRef = useRef(0),
    citadelBlockWaveRef = useRef(0),
    bastionChargeRemainingRef = useRef(6000),
    bastionArmorChargedRef = useRef(false),
    citadelFlawlessStreakRef = useRef(0),
    citadelBlocksRemainingRef = useRef(1),
    sentinelDamageByKindRef = useRef<Partial<Record<Kind, number>>>({}),
    sentinelAnalyzedKindRef = useRef<Kind | null>(null),
    sentinelAnalyzedBlockWaveRef = useRef(0),
    sentinelBarrelSlowUntilRef = useRef(0),
    sentinelActionWaveRef = useRef(0),
    anchorGuardUntilRef = useRef(0),
    anchorLaneLockedRef = useRef(false),
    jesterEffectRef = useRef<{
      kind:
        | "first-zero"
        | "half"
        | "barrel-zero"
        | "neutral"
        | "first-double"
        | "more"
        | "barrel-double";
      percent: number;
      firstUsed: boolean;
    }>({ kind: "first-zero", percent: 0, firstUsed: false }),
    sentinelLastStandUsedRef = useRef(false),
    phantomPhaseWaveRef = useRef(0),
    phantomKindHitsRef = useRef<Partial<Record<Kind, number>>>({}),
    phantomBloodmoonKindsRef = useRef<Set<Kind>>(new Set()),
    phantomHealthCapRef = useRef(3),
    phantomLordRef = useRef(false),
    phantomLordNegationStreakRef = useRef(0),
    smokeSlowRemainingRef = useRef(0),
    smokeCooldownUntilRef = useRef(0),
    clockworkMoveCountRef = useRef(0),
    clockworkSlowRemainingRef = useRef(0),
    clockworkCooldownRemainingRef = useRef(0),
    clockworkElapsedMsRef = useRef(0),
    pickpocketPassedCountRef = useRef(0),
    pickpocketUsedWaveRef = useRef(0),
    switchLaneChangesRef = useRef(0),
    flickerUsedWaveRef = useRef(0),
    flareLaneRef = useRef<number | null>(null),
    flareActiveUntilRef = useRef(0),
    flareCooldownUntilRef = useRef(0),
    vialAllegianceUntilRef = useRef(0),
    vialUsedRef = useRef(false),
    vialCooldownUntilRef = useRef(0),
    mirageUsedWaveRef = useRef(0),
    obstacleFreezeUntilRef = useRef(0),
    lanternCooldownUntilRef = useRef(0),
    scoutInputWindowUntilRef = useRef(0),
    scoutSnowflakeHealReadyRef = useRef(false),
    scoutCooldownUntilRef = useRef(0),
    dragChainRef = useRef<{ wave: number; lane: number } | null>(null),
    dragUsedWaveRef = useRef(0),
    nomadSurvivalUsedRef = useRef(false),
    tinkerInspirationRef = useRef(0),
    tinkerClickedSpikeIdsRef = useRef<Set<number>>(new Set()),
    rangerCooldownUntilRef = useRef(0),
    brokerFundsRef = useRef({ gems: 0, coins: 0, melons: 0 }),
    prospectorWarningRef = useRef<ProspectorWarning[]>([]),
    scribeSpawnCountsRef = useRef<Partial<Record<Kind, number>>>({}),
    weaverSnowflakeCountRef = useRef(0),
    weaverJacketRef = useRef(false),
    weaverHealWaveRef = useRef(0),
    weaverHealedAmountRef = useRef(0),
    harvesterCountsRef = useRef({ gems: 0, coins: 0, melons: 0 }),
    harvesterCooldownUntilRef = useRef(0),
    museChallengeUsedRef = useRef(false),
    museMixStartedAtRef = useRef(0),
    museMixUntilRef = useRef(0),
    museMixCooldownUntilRef = useRef(0),
    museMixHealPulsesRef = useRef(0),
    wildcardStateRef = useRef<WildcardState | null>(null),
    wildcardIgnoredHitsRef = useRef(0),
    wildcardPermanentEffectRef = useRef<WildcardRoundEffect | null>(null),
    gambitStateRef = useRef<GambitState>(createGambitState("initial")),
    onlineGambitBusyRef = useRef(false),
    gambitRewardSchedulesRef = useRef<GambitRewardSchedule[]>([]),
    gambitPendingDrawWaveRef = useRef(0),
    gambitDiscardRequiredRef = useRef(0),
    gambitInvincibleThroughWaveRef = useRef(0),
    gambitPermanentDamageMultiplierRef = useRef(1),
    gambitPermanentScoreMultiplierRef = useRef(1),
    gambitMaxHeartsRef = useRef<number | null>(null),
    gambitRevivesRef = useRef(0),
    echoProgressRef = useRef<EchoQuestProgress>({
      highestWaveReached: 0,
      totalHeartsHealed: 0,
      totalDamageTaken: 0,
      allTrickstersUnlocked: false,
      wavesCompletedAfterUnlockingAllTricksters: 0,
      ideaCompletedByGameRule: false,
      allCharactersUnlocked: false,
    }),
    echoQuestStateRef = useRef<EchoQuestState>(createEchoQuestState()),
    echoKnowingStateRef = useRef<EchoKnowingState>(createEchoKnowingState()),
    echoTrackedHeartsRef = useRef(0),
    echoHeartTrackingActiveRef = useRef(false),
    hexStateRef = useRef<HexState>(createHexState()),
    hexVoidCutStateRef = useRef<HexVoidCutState>(createHexVoidCutState()),
    hexVoidCollectedRef = useRef(0),
    hexChakramCooldownUntilRef = useRef(0),
    hexThroneTimerRef = useRef<number | null>(null),
    heatfeastStateRef = useRef<HeatfeastState>(createHeatfeastState()),
    heatfeastConsumeBusyRef = useRef(false),
    cometRemovalQueueRef = useRef<{
      wave: number;
      counts: Partial<Record<Kind, number>>;
    }>({ wave: 0, counts: {} }),
    cometRemovalReceiptsRef = useRef<CometRemovalReceipt[]>([]),
    cometRemovalBusyRef = useRef(false),
    mirageInvasionRef = useRef<MirageInvasionState | null>(null),
    mirageDamageBusyRef = useRef(false),
    mirageActionBusyRef = useRef(false),
    ambientHazardStreakRef = useRef<{ kind: Kind | null; count: number }>({
      kind: null,
      count: 0,
    }),
    versusMatchRef = useRef<string | null>(null),
    versusMapRef = useRef<MapId>("classic"),
    versusSearchingRef = useRef(false),
    versusSearchTokenRef = useRef(0),
    versusPollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null),
    versusAttackBusyRef = useRef(false),
    realtimeRef = useRef<ReturnType<typeof supabase.channel> | null>(null),
    cloudflareRealtimeRef = useRef<CloudflareVersusRealtime | null>(null),
    incomingAttacksRef = useRef<PendingVersusAttack[]>([]),
    spawnedAttackIdsRef = useRef<Set<string>>(new Set()),
    queuedAttackTokenIdsRef = useRef<Set<string>>(new Set()),
    processedPickupIdsRef = useRef<Set<number>>(new Set()),
    pendingVersusCoinPickupIdsRef = useRef<Set<string>>(new Set()),
    versusPickupNonceRef = useRef(createVersusPickupNonce()),
    versusFinishedRef = useRef(false),
    versusSelfEliminatedRef = useRef(false),
    pitchKatanaRef = useRef<PitchKatanaState>(createPitchKatanaState()),
    pitchKatanaArmingRef = useRef<symbol | null>(null),
    pendingKatanaReflectionIdsRef = useRef<Set<number>>(new Set()),
    pitchKatanaTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null),
    volcanoStationaryMsRef = useRef(0),
    factoryConveyorRef = useRef<FactoryConveyorState>(
      createFactoryConveyorState(),
    ),
    versusPointsRef = useRef(0),
    versusCoinSyncBusyRef = useRef(false),
    versusStateSyncQueueRef = useRef<Promise<void>>(Promise.resolve()),
    versusScoreSyncPendingRef = useRef(false),
    versusTransitionBusyRef = useRef(false),
    versusStateSyncIntentRef = useRef(0),
    versusHydrationIntentRef = useRef(0),
    versusSnapshotRefreshRef = useRef<VersusSnapshotRefresh | null>(null),
    versusRunHydratedRef = useRef(false),
    hydratedMatchStatusRef = useRef<string | null>(null),
    hydrateVersusStateRef = useRef<
      ((matchId: string, preserveRunState?: boolean) => Promise<boolean>) | null
    >(null),
    beginVersusMatchRef = useRef<
      | ((
          matchId: string,
          opponent: string,
          serverStatus?: string,
          serverMap?: unknown,
        ) => Promise<void>)
      | null
    >(null),
    versusReconnectUserRef = useRef<string | null>(null),
    versusReconnectIntentRef = useRef(0),
    versusReconnectPendingRef = useRef(false),
    versusSyncRetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
      null,
    ),
    progressionRunIdRef = useRef<string | null>(null),
    progressionAwardedRunIdRef = useRef<string | null>(null),
    progressionResetIntentRef = useRef(0),
    progressionStartIntentRef = useRef(0),
    progressionStartPromiseRef = useRef<{
      intent: number;
      promise: Promise<string | null>;
    } | null>(null),
    progressionHeartbeatQueueRef = useRef<Promise<void>>(Promise.resolve()),
    progressionAwardPromiseRef = useRef<Promise<void> | null>(null),
    progressionOwnerUserIdRef = useRef<string | null>(null),
    extractBusyRef = useRef(false),
    extractFeedbackRef = useRef<HTMLDivElement | null>(null),
    botAttackPointsRef = useRef(0),
    botScoreRef = useRef(0),
    botScoreCarryRef = useRef(0),
    practiceBotMaxHeartsRef = useRef(BOT_MAX_HEARTS),
    practiceBotNextWaveHeartsRef = useRef<number | null>(null),
    playerAttacksAgainstBotRef = useRef<VersusAttackKind[]>([]),
    state = useRef({
      lane,
      running,
      paused,
      pauseMenuOpen,
      wavePause,
      hearts,
    });
  state.current = {
    lane,
    running,
    paused,
    pauseMenuOpen,
    wavePause,
    hearts,
  };
  const overhaulRef=useRef<OverhaulRuntime|null>(null);
  const [overhaulRival,setOverhaulRival]=useState<VisibleRival|null>(null);
  const overhaulLegacyPhaseRef=useRef<{runtime:OverhaulRuntime;id:number}|null>(null);
  const overhaulNetworkQueueRef=useRef<Promise<boolean>>(Promise.resolve(true));
  const overhaulClockRef=useRef<OverhaulClock|null>(null),overhaulDeliveriesRef=useRef<OverhaulDelivery[]>([]);
  const overhaulCheckpointAtRef=useRef(0);
  const overhaulSaveRef=useRef<(r:OverhaulRuntime)=>Promise<boolean>>(()=>Promise.resolve(true));
  const [phoenixClip,setPhoenixClip]=useState(false);
  const overhaulApplyEffectsRef=useRef<()=>void>(()=>{});
  const overhaulNextWaveRef=useRef<number|null>(null);
  const overhaulRewardRef=useRef({gems:0,stardust:0});
  const [overhaulChallenge,setOverhaulChallenge]=useState<{runtime:OverhaulRuntime;kind:OverhaulChallengeKind;id:number;data:Record<string,unknown>}|null>(null);
  itemsSnapshotRef.current = items;
  deferredAttackGroupsRef.current = deferredAttackGroups;
  gemsRef.current = gems;
  const setScore = useCallback((update: number | ((value: number) => number)) => {
    scoreRef.current = updateRunScore(scoreRef.current, update);
    setRenderedScore(scoreRef.current);
  }, []);
  waveRef.current = wave;
  waveProgressRef.current = waveProgress;
  highScoreRef.current = highScore;
  useEffect(
    () => () => {
      if (delayedMoveTimerRef.current)
        clearTimeout(delayedMoveTimerRef.current);
      if (freezeEffectTimerRef.current)
        clearTimeout(freezeEffectTimerRef.current);
      if (invincibilityTimerRef.current)
        clearTimeout(invincibilityTimerRef.current);
      if (abilityNoticeTimerRef.current)
        clearTimeout(abilityNoticeTimerRef.current);
      if (waveAnnouncementTimerRef.current)
        clearTimeout(waveAnnouncementTimerRef.current);
      if (pitchKatanaTimerRef.current)
        clearTimeout(pitchKatanaTimerRef.current);
      if (hexThroneTimerRef.current) clearTimeout(hexThroneTimerRef.current);
      versusSearchingRef.current = false;
      versusSearchTokenRef.current += 1;
      if (versusPollTimerRef.current) clearTimeout(versusPollTimerRef.current);
      if (realtimeRef.current) void supabase.removeChannel(realtimeRef.current);
      cloudflareRealtimeRef.current?.close();
      versusSnapshotRefreshRef.current?.close();
      versusSnapshotRefreshRef.current = null;
      versusHydrationIntentRef.current += 1;
      setRealtimeMutationListener(null);
    },
    [],
  );
  const enqueueDeferredAttackItems = useCallback((attackItems: Item[]) => {
    const unseenItems = attackItems.filter(
      (item) =>
        !item.attackToken ||
        (!spawnedAttackIdsRef.current.has(item.attackToken) &&
          !queuedAttackTokenIdsRef.current.has(item.attackToken)),
    );
    const currentProgress = waveProgressRef.current;
    const waveStartProgress =
      Math.floor(currentProgress / WAVE_PROGRESS_LENGTH) * WAVE_PROGRESS_LENGTH;
    const releaseProgresses = getAttackReleaseProgresses(
      unseenItems.length,
      waveStartProgress,
      currentProgress,
    );
    const scheduledItems = unseenItems.map((item, index) => ({
      ...item,
      attackReleaseProgress: releaseProgresses[index],
    }));
    const groups = splitLaneUniqueAttackGroups(scheduledItems);
    if (groups.length === 0) return;
    groups.forEach((group) =>
      group.forEach((item) => {
        if (item.attackToken)
          queuedAttackTokenIdsRef.current.add(item.attackToken);
      }),
    );
    const nextGroups = [...deferredAttackGroupsRef.current, ...groups];
    deferredAttackGroupsRef.current = nextGroups;
    setDeferredAttackGroups(nextGroups);
  }, []);
  useEffect(() => {
    try { setHasLegacyAudio(Boolean(window.localStorage.getItem(AUDIO_PREFERENCES_KEY))); } catch { /* Recovery is optional. */ }
    if (!guest) return;
    let savedTrack: Soundtrack = "energetic";
    let savedMusic = 0.45;
    let savedSfx = 0.7;
    try {
      const raw = window.localStorage.getItem(AUDIO_PREFERENCES_KEY);
      const saved = raw
        ? (JSON.parse(raw) as {
            soundtrack?: unknown;
            musicVolume?: unknown;
            sfxVolume?: unknown;
          })
        : null;
      if (
        saved?.soundtrack === "jazz" ||
        saved?.soundtrack === "calm" ||
        saved?.soundtrack === "energetic"
      )
        savedTrack = saved.soundtrack;
      if (typeof saved?.musicVolume === "number")
        savedMusic = Math.max(0, Math.min(1, saved.musicVolume));
      if (typeof saved?.sfxVolume === "number")
        savedSfx = Math.max(0, Math.min(1, saved.sfxVolume));
    } catch {
      // Invalid or blocked storage falls back to the game defaults.
    }
    audioEngine.setTrack(savedTrack);
    audioEngine.setMusicVolume(savedMusic);
    audioEngine.setSfxVolume(savedSfx);
    const applyPreferences = window.setTimeout(() => {
      setSoundtrack(savedTrack);
      setMusicVolume(savedMusic);
      setSfxVolume(savedSfx);
    }, 0);
    return () => {
      window.clearTimeout(applyPreferences);
      audioEngine.stop();
    };
  }, [guest]);
  const [authReady, setAuthReady] = useState(false),
    [authSessionRefresh, setAuthSessionRefresh] = useState(0),
    [userEmail, setUserEmail] = useState<string | null>(null),
    [playerAccess, setPlayerAccess] = useState<PlayerAccess | null>(null),
    [playerAccessError, setPlayerAccessError] = useState(""),
    [playerAccessChecking, setPlayerAccessChecking] = useState(false),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [confirmPassword, setConfirmPassword] = useState(""),
    [authPanelOpen, setAuthPanelOpen] = useState(false),
    [authMode, setAuthMode] = useState<"signin" | "signup">("signin"),
    [recoveryToken, setRecoveryToken] = useState(""),
    [authBusy, setAuthBusy] = useState(false),
    [passwordResetBusy, setPasswordResetBusy] = useState(false),
    [authMessage, setAuthMessage] = useState("");
  const accountPreferences = useAccountPreferences(authReady && !guest ? userIdRef.current : null);
  const { avatarColor, avatarFont, soundtrack: accountTrack, musicVolume: accountMusic, sfxVolume: accountSfx } = accountPreferences.value;
  useEffect(() => {
    if (guest || !authReady || !accountPreferences.loaded) return;
    setSoundtrack(accountTrack); setMusicVolume(accountMusic); setSfxVolume(accountSfx);
    audioEngine.setTrack(accountTrack); audioEngine.setMusicVolume(accountMusic); audioEngine.setSfxVolume(accountSfx);
  }, [guest, authReady, accountPreferences.loaded, accountTrack, accountMusic, accountSfx]);
  const masteries = useMasteries(authReady && !guest ? userIdRef.current : null);
  const [trialRequest,setTrialRequest]=useState<MasteryKey|null>(null);
  const [activeTrial,setActiveTrial]=useState<MasteryKey|null>(null);
  const [trialBusy,setTrialBusy]=useState(false);
  const trialOwnerRef=useRef<string|null>(null);
  const trialStartIntentRef=useRef(0);
  const recordMastery = masteries.record;
  const flushMastery = masteries.flush;
  const refreshMasteries = masteries.refresh;
  const beginMasterySession = masteries.begin;
  const endMasterySession = masteries.end;
  useEffect(()=>{if(over&&!running&&!activeTrial)void gemClaimQueueRef.current.catch(()=>undefined).then(()=>endMasterySession());},[over,running,activeTrial,endMasterySession]);
  const salveUsesRef = useRef(0);
  const masteryRuntimeRef = useRef(createMasteryRuntime());
  const smokeChargeRef = useRef<{ actionId:string; startedAt:number; matchId:string|null; userId:string|null; generation:number; runtime:ReturnType<typeof createMasteryRuntime>; pending:Promise<boolean> }|null>(null);
  const masteryItemVelocityRef=useRef(new Map<number,number>());
  const masteryItemPositionRef=useRef(new Map<number,number>());
  const smokeBusyRef = useRef(false);
  const smokeMutationVersionRef = useRef(0);
  const botSmokeUntilRef = useRef(0);
  const botSmokeExposureRef = useRef(0);
  const performSmokeActionRef = useRef<((heldSeconds:number, actionId?:string)=>Promise<void>)|null>(null);
  const [incomingMasterySmoke,setIncomingMasterySmoke] = useState<{strength:SmokeStrength|null; until:number; flairTop:number}>({strength:null,until:0,flairTop:0});
  const flairPostHitUntilRef = useRef(0);
  const strideFocusUntilRef = useRef(0);
  const strideFocusCooldownRef = useRef(0);
  const dashShieldUntilRef = useRef(0);
  const strideShieldUntilRef = useRef(0);
  const masteryFrameMsRef = useRef(0);
  const masteryHeartsRef = useRef(hearts);
  const masteryHealSourceRef = useRef<"bloom"|"snowflake"|"other">("other");
  const masteryVersusContextRef=useRef("");
  useEffect(()=>{
    const owner=authReady&&!guest?userIdRef.current:null;
    if(trialOwnerRef.current===owner)return;
    trialOwnerRef.current=owner;trialStartIntentRef.current++;
    setTrialRequest(null);setActiveTrial(null);setTrialBusy(false);
  },[authReady,guest,authSessionRefresh]);
  useEffect(()=>{if(paused||wavePause||!running)smokeChargeRef.current=null;},[paused,wavePause,running]);
  const [settingsOpen, setSettingsOpen] = useState(false),
    [adminOpen, setAdminOpen] = useState(false),
    [isAdmin, setIsAdmin] = useState(false),
    [adminRole, setAdminRole] = useState<string | null>(null),
    [adminTestModeEnabled, setAdminTestModeEnabled] = useState(false),
    [adminTab, setAdminTab] = useState<
      "reports" | "admins" | "players" | "appeals" | "documentation"
    >("reports"),
    [admins, setAdmins] = useState<AdminUser[]>([]),
    [adminTarget, setAdminTarget] = useState(""),
    [adminStatus, setAdminStatus] = useState(""),
    [reports, setReports] = useState<PlayerReport[]>([]),
    [copyStatus, setCopyStatus] = useState(""),
    [reportType, setReportType] = useState("Bug"),
    [reportMessage, setReportMessage] = useState(""),
    [reportStatus, setReportStatus] = useState(""),
    [reportBusy, setReportBusy] = useState(false);
  const [myBanAppeal, setMyBanAppeal] = useState<MyBanAppeal | null>(null),
    [appealNote, setAppealNote] = useState(""),
    [appealStatus, setAppealStatus] = useState(""),
    [appealBusy, setAppealBusy] = useState(false),
    [adminAppeals, setAdminAppeals] = useState<BanAppeal[]>([]),
    [appealFilter, setAppealFilter] = useState<
      "pending" | "approved" | "denied" | "all"
    >("pending"),
    [adminAppealStatus, setAdminAppealStatus] = useState(""),
    [adminAppealBusyId, setAdminAppealBusyId] = useState<number | null>(null),
    [adminAppealNotes, setAdminAppealNotes] = useState<Record<number, string>>(
      {},
    );
  const [username, setUsername] = useState(""),
    [usernameInput, setUsernameInput] = useState(""),
    [usernameRequired, setUsernameRequired] = useState(false),
    [usernameStatus, setUsernameStatus] = useState(""),
    [currentPassword, setCurrentPassword] = useState(""),
    [newPassword, setNewPassword] = useState(""),
    [passwordStatus, setPasswordStatus] = useState("");
  const [editUsername, setEditUsername] = useState(false),
    [editPassword, setEditPassword] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token")?.trim();
    const recoveryError = params.get("error")?.trim();
    const pixelError = params.get("pixel_error")?.trim();
    if (pixelError) {
      setAuthPanelOpen(true);
      setAuthMessage(pixelError);
      window.history.replaceState({}, "", window.location.pathname);
    } else if (params.has("pixel_connected")) {
      window.history.replaceState({}, "", window.location.pathname);
    }
    if (token) {
      setGuest(false);
      setAuthMode("signin");
      setAuthMessage("");
      setRecoveryToken(token);
      return;
    }
    if (recoveryError) {
      setAuthPanelOpen(true);
      setAuthMode("signin");
      setAuthMessage(
        "Recovery link is invalid or expired.",
      );
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);
  const [playerProgression, setPlayerProgression] = useState<PlayerProgression>(
      createEmptyPlayerProgression,
    ),
    [progressionRunVersion, setProgressionRunVersion] = useState(0);
  const [endlessMode, setEndlessMode] = useState<GameMode>("normal");
  const [rankedUnlockBusy, setRankedUnlockBusy] = useState(false);
  const [mainView, setMainView] = useState<MainView>("endless"),
    [playScope, setPlayScope] = useState<PlayScope>("single"),
    [versusMode, setVersusMode] = useState<VersusMode>("casual"),
    [versusMap, setVersusMap] = useState<MapId>("classic"),
    [versusPhase, setVersusPhase] = useState<VersusPhase>("idle"),
    [versusOpponent, setVersusOpponent] = useState("WAITING…"),
    [versusOpponentCharacter, setVersusOpponentCharacter] =
      useState<CharacterKey | null>(null),
    [versusPoints, setVersusPoints] = useState(0),
    [versusCountdown, setVersusCountdown] = useState(
      VERSUS_INTERMISSION_SECONDS,
    ),
    [versusOpponentHearts, setVersusOpponentHearts] = useState(3),
    [versusOpponentScore, setVersusOpponentScore] = useState(0),
    [versusSelfMushrooms, setVersusSelfMushrooms] = useState(0),
    [versusOpponentMushrooms, setVersusOpponentMushrooms] = useState(0),
    [versusSelfEliminated, setVersusSelfEliminated] = useState(false),
    [pitchKatanaVersion, setPitchKatanaVersion] = useState(0),
    [factoryConveyor, setFactoryConveyor] = useState<FactoryConveyorState>(
      factoryConveyorRef.current,
    ),
    [versusResult, setVersusResult] = useState(""),
    [versusAttackBusy, setVersusAttackBusy] = useState(false),
    [versusIntermissionReady, setVersusIntermissionReady] = useState(false),
    [versusLeaving, setVersusLeaving] = useState(false),
    [versusLeaders, setVersusLeaders] = useState<VersusLeader[]>([]),
    [versusLeadersLoading, setVersusLeadersLoading] = useState(false),
    [versusLeadersError, setVersusLeadersError] = useState(""),
    [versusServerMaxHearts, setVersusServerMaxHearts] = useState<number | null>(
      null,
    ),
    [versusSyncRetry, setVersusSyncRetry] = useState(0);
  const versusLeavingRef = useRef(false);
  const [characterSelectionEndsAt, setCharacterSelectionEndsAt] = useState<
    number | null
  >(null);
  const [characterPickBusy, setCharacterPickBusy] = useState(false);
  const [matchSetup, setMatchSetup] = useState<SetupView | null>(null);
  const rngAssignedCharacterRef = useRef<string | null>(null);
  const [rotatingMode, setRotatingMode] = useState<RotatingMode>(() =>
    activeRotatingMode(),
  );
  const [rotationAt, setRotationAt] = useState(() => nextRotationAt());
  useEffect(() => {
    if (mainView !== "modes") return;
    let cancelled = false;
    const owner = userIdRef.current;
    const refresh = async () => {
      if (!owner || guest) return;
      const { data, error } = await supabase.rpc("get_rotating_mode");
      if (cancelled || owner !== userIdRef.current || error) return;
      if (
        data?.active_mode === "rng" ||
        data?.active_mode === "hardcore_duel" ||
        data?.active_mode === "quicksand" ||
        data?.active_mode === "mundane"
      ) {
        setRotatingMode(data.active_mode);
        if (!versusMatchRef.current && !versusSearchingRef.current)
          setVersusMode(data.active_mode);
      }
      const at = Date.parse(data?.next_rotation_at ?? "");
      if (Number.isFinite(at)) setRotationAt(at);
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), 30_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [mainView, guest]);
  const [weaponClock, setWeaponClock] = useState(0);
  useEffect(() => {
    if (
      !matchSetup &&
      !characterSelectionEndsAt &&
      !(
        playScope !== "single" &&
        (versusMap === "pitch" || versusMap === "terminal")
      )
    )
      return;
    const timer = window.setInterval(() => setWeaponClock(Date.now()), 100);
    return () => window.clearInterval(timer);
  }, [matchSetup, characterSelectionEndsAt, playScope, versusMap]);
  versusPointsRef.current = versusPoints;
  versusMapRef.current = versusMap;
  versusSelfEliminatedRef.current = versusSelfEliminated;
  const applyProgressionPayload = useCallback(
    (value: unknown, requestUserId: string) => {
      if (userIdRef.current !== requestUserId) return;
      if (!value || typeof value !== "object") return;
      const payload = value as Partial<PlayerProgression>;
      const level = Math.max(0, Math.floor(Number(payload.level) || 0));
      const xp = Math.max(0, Math.floor(Number(payload.xp) || 0));
      const levelXpRequired =
        getCumulativeXpForLevel(level + 1) - getCumulativeXpForLevel(level);
      const xpRequired = Math.max(
        1,
        Math.floor(Number(payload.xp_required) || levelXpRequired),
      );
      const nextProgression: PlayerProgression = {
        level,
        xp: Math.min(xp, xpRequired - 1),
        xp_required: xpRequired,
        lifetime_xp: Math.max(0, Math.floor(Number(payload.lifetime_xp) || 0)),
        completed_runs: Math.max(
          0,
          Math.floor(Number(payload.completed_runs) || 0),
        ),
        gameplay_seconds: Math.min(PLAYTIME.full, Math.max(0, Math.floor(Number(payload.gameplay_seconds) || 0))),
        playtime_revision: Math.max(0, Math.floor(Number(payload.playtime_revision) || 0)),
        ranked_unlocked: payload.ranked_unlocked === true,
        ranked_purchased: payload.ranked_purchased === true,
        casual_unlocked: payload.casual_unlocked === true,
        rotating_unlocked: payload.rotating_unlocked === true,
        unlimited_unlocked: payload.unlimited_unlocked === true,
        photon_unlocked: payload.photon_unlocked === true,
        progression_version: Math.max(
          0,
          Math.floor(Number(payload.progression_version) || 0),
        ),
        xp_awarded:
          payload.xp_awarded === undefined
            ? undefined
            : Math.max(0, Math.floor(Number(payload.xp_awarded) || 0)),
      };
      // Gem and coin saves can finish in a different order. Never let an older
      // response visually roll a signed-in player's level or XP backwards.
      setPlayerProgression((current) => {
        if (userIdRef.current !== requestUserId) return current;
        const belongsToCurrentAccount =
          progressionOwnerUserIdRef.current === requestUserId;
        const playtime = mergeSavedPlaytime(belongsToCurrentAccount ? current : null, nextProgression);
        if (
          belongsToCurrentAccount &&
          isOlderProgression(current, nextProgression)
        )
          return { ...current, ...playtime };
        progressionOwnerUserIdRef.current = requestUserId;
        return {
          ...nextProgression,
          ...playtime,
          ...mergeModeOwnership(belongsToCurrentAccount ? current : null, payload),
        };
      });
    },
    [],
  );
  const refreshProgression = useCallback(
    async (expectedUserId?: string) => {
      const requestUserId = expectedUserId ?? userIdRef.current;
      if (!requestUserId || userIdRef.current !== requestUserId) return;
      const { data, error } = await supabase.rpc("get_player_progression");
      if (userIdRef.current !== requestUserId) return;
      if (error) {
        console.error("Could not load player progression:", error.message);
        return;
      }
      applyProgressionPayload(data, requestUserId);
    },
    [applyProgressionPayload],
  );
  useEffect(() => {
    if (mainView === "progress" && !guest) void refreshProgression();
  }, [mainView, guest, refreshProgression]);
  const startProgressionRun = useCallback(
    async function requestRunStart(): Promise<string | null> {
      const inFlight = progressionStartPromiseRef.current;
      if (inFlight) {
        if (inFlight.intent === progressionStartIntentRef.current)
          return inFlight.promise;
        await inFlight.promise;
        if (progressionStartPromiseRef.current === inFlight)
          progressionStartPromiseRef.current = null;
        return requestRunStart();
      }
      const intent = progressionStartIntentRef.current + 1;
      progressionStartIntentRef.current = intent;
      const pending = (async () => {
        progressionRunIdRef.current = null;
        progressionAwardedRunIdRef.current = null;
        const requestUserId = userIdRef.current;
        if (!requestUserId) return null;
        const { data, error } = await supabase.rpc("start_progression_run");
        if (
          intent !== progressionStartIntentRef.current ||
          userIdRef.current !== requestUserId
        )
          return null;
        if (error || typeof data !== "string") {
          console.error(
            "Could not start account XP run:",
            error?.message ?? "invalid run receipt",
          );
          return null;
        }
        progressionRunIdRef.current = data;
        setProgressionRunVersion((value) => value + 1);
        return data;
      })();
      const attempt = { intent, promise: pending };
      progressionStartPromiseRef.current = attempt;
      void pending.finally(() => {
        if (progressionStartPromiseRef.current === attempt)
          progressionStartPromiseRef.current = null;
      });
      return pending;
    },
    [],
  );
  const cancelPendingProgressionStart = useCallback(() => {
    progressionResetIntentRef.current += 1;
    if (!progressionStartPromiseRef.current) return;
    progressionStartIntentRef.current += 1;
    progressionRunIdRef.current = null;
    progressionAwardedRunIdRef.current = null;
  }, []);
  useEffect(() => {
    const runId = progressionRunIdRef.current;
    if (
      !runId ||
      !running ||
      paused ||
      wavePause ||
      guest ||
      playScope === "practice"
    )
      return;
    let active = true;
    const syncHeartbeat = (isActive: boolean) => {
      const task = async () => {
        const rpcName =
          playScope === "versus"
            ? "sync_1v1_progression"
            : "sync_progression_run";
        const identifiers =
          playScope === "versus" ? { p_match_id: runId } : { p_run_id: runId };
        return supabase.rpc(rpcName, {
          ...identifiers,
          p_wave: waveRef.current,
          p_active: isActive,
        });
      };
      const queued = progressionHeartbeatQueueRef.current.then(task, task);
      progressionHeartbeatQueueRef.current = queued.then(
        () => undefined,
        () => undefined,
      );
      return queued;
    };
    const sendHeartbeat = async () => {
      if (
        !active ||
        progressionRunIdRef.current !== runId ||
        document.visibilityState !== "visible"
      )
        return;
      const { error } = await syncHeartbeat(true);
      if (
        error &&
        !/schema cache|sync_(?:1v1_)?progression|pgrst202/i.test(error.message)
      )
        console.error("Could not sync active run time:", error.message);
    };
    void sendHeartbeat();
    const timer = setInterval(() => void sendHeartbeat(), 5000);
    const syncVisibility = () => {
      if (document.visibilityState === "visible") void sendHeartbeat();
      else void syncHeartbeat(false);
    };
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", syncVisibility);
      void syncHeartbeat(false);
    };
  }, [guest, paused, playScope, progressionRunVersion, running, wavePause]);
  const applyAuthoritativeVersusPoints = useCallback((value: unknown) => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return;
    const points = Math.max(0, parsed);
    versusPointsRef.current = points;
    setVersusPoints(points);
  }, []);
  const applyHeatfeastPayload = useCallback(
    (value: unknown, fallbackWave = waveRef.current) => {
      const next = readHeatfeastState(value, fallbackWave);
      if (!next) return false;
      const current = heatfeastStateRef.current;
      if (
        current.stored === next.stored &&
        current.consumed === next.consumed &&
        current.trackedWave === next.trackedWave &&
        current.consumedThisWave === next.consumedThisWave
      )
        return true;
      heatfeastStateRef.current = next;
      setHeatfeastState(next);
      setAbilityStateVersion((version) => version + 1);
      return true;
    },
    [],
  );

  const enqueueVersusStateSync = useCallback((task: () => Promise<void>) => {
    const queued = versusStateSyncQueueRef.current.then(task, task);
    versusStateSyncQueueRef.current = queued.catch(() => undefined);
    return queued;
  }, []);
  const invalidateMapRefreshRequests = useCallback(() => {
    pitchKatanaArmingRef.current = null;
    pendingKatanaReflectionIdsRef.current.clear();
    pumpkinPendingRef.current.clear();
    pumpkinOutcomesRef.current.clear();
    pumpkinServerWaveRef.current = 0;
    pumpkinHighestOutcomeRef.current = 0;
    pumpkinBoundaryWaitRef.current = null;
    pumpkinSyncBusyRef.current = false;
    pumpkinWaveRef.current = 0;
    pumpkinMissedRef.current = 0;
    setPumpkinsMissed(0);
    terminalPositionQueueRef.current = Promise.resolve();
    terminalSwordBusyRef.current = false;
    terminalFacingIntentRef.current = 0;
    terminalFacingRef.current = 0;
    terminalServerFacingRef.current = 0;
    setTerminalFacing(0);
  }, []);
  useEffect(() => {
    const next = { userId: authSessionUserIdRef.current, generation: authSessionGenerationRef.current };
    if (next.userId !== mapRefreshIdentityRef.current.userId || next.generation !== mapRefreshIdentityRef.current.generation) {
      invalidateMapRefreshRequests();
      mapRefreshIdentityRef.current = next;
    }
  }, [authReady, userEmail, invalidateMapRefreshRequests]);
  const resetVersusClientSync = useCallback(() => {
    invalidateMapRefreshRequests();
    processedPickupIdsRef.current.clear();
    pendingVersusCoinPickupIdsRef.current.clear();
    versusCoinSyncBusyRef.current = false;
    versusPickupNonceRef.current = createVersusPickupNonce();
    versusStateSyncQueueRef.current = Promise.resolve();
    versusScoreSyncPendingRef.current = false;
    versusTransitionBusyRef.current = false;
    versusStateSyncIntentRef.current += 1;
    versusHydrationIntentRef.current += 1;
    versusRunHydratedRef.current = false;
    hydratedMatchStatusRef.current = null;
    overhaulNetworkQueueRef.current = Promise.resolve(true);
    overhaulClockRef.current = null;
    overhaulDeliveriesRef.current = [];
    overhaulNextWaveRef.current = null;
    heatfeastConsumeBusyRef.current = false;
    cometRemovalReceiptsRef.current = [];
    cometRemovalBusyRef.current = false;
    mirageActionBusyRef.current = false;
    mirageDamageBusyRef.current = false;
    setVersusOpponentMirageUntil(0);
    setVersusServerMaxHearts(null);
    if (versusSyncRetryTimerRef.current) {
      clearTimeout(versusSyncRetryTimerRef.current);
      versusSyncRetryTimerRef.current = null;
    }
  }, [invalidateMapRefreshRequests]);
  const queueOnlineCoinAward = useCallback(
    (matchId: string, pickupId: number) => {
      if (!userIdRef.current || versusMatchRef.current !== matchId) return;
      const pickupClaimId = `coin:${versusPickupNonceRef.current}:${pickupId}:lane:${state.current.lane}`;
      if (pendingVersusCoinPickupIdsRef.current.has(pickupClaimId)) return;
      pendingVersusCoinPickupIdsRef.current.add(pickupClaimId);

      // Coins are collected instantly for responsive play, but their receipts
      // are intentionally sent to Supabase only after this wave enters its
      // intermission. The server replaces this preview with the exact balance.
      const previewAward =
        getAttackPointsForCoin(
          versusMapRef.current,
          versusMapRef.current === "meadow" &&
            state.current.lane === meadowBonusLaneRef.current,
        ) * currentCoinMultiplierRef.current;
      versusPointsRef.current += previewAward;
      setVersusPoints(versusPointsRef.current);
    },
    [],
  );
  const syncIntermissionCoinClaims = useCallback(
    async (matchId: string) => {
      const requestUserId = userIdRef.current;
      const pickupIds = Array.from(pendingVersusCoinPickupIdsRef.current);
      if (!requestUserId || pickupIds.length === 0) return true;
      try {
        const { data, error } = await supabase.rpc(
          "sync_1v1_intermission_coins",
          { p_match_id: matchId, p_pickup_ids: pickupIds },
        );
        if (
          userIdRef.current !== requestUserId ||
          versusMatchRef.current !== matchId
        )
          return false;
        if (error) {
          if (isCoinSetupError(error.message))
            setVersusResult("1V1 COIN DATABASE SETUP IS MISSING");
          return false;
        }
        pickupIds.forEach((pickupId) =>
          pendingVersusCoinPickupIdsRef.current.delete(pickupId),
        );
        applyAuthoritativeVersusPoints(data?.obstacle_points);
        void refreshProgression(requestUserId);
        return true;
      } catch {
        return false;
      }
    },
    [applyAuthoritativeVersusPoints, refreshProgression],
  );
  const isOnlineVersus = playScope === "versus";
  const isBotPractice = playScope === "practice";
  const isVersusRun = playScope !== "single";
  const hardcoreDuel = isVersusRun && versusMode === "hardcore_duel";
  const mode: GameMode = isVersusRun
    ? hardcoreDuel
      ? "hardcore"
      : "normal"
    : mainView === "endless" || mainView === "progress"
      ? endlessMode
      : "normal";
  // Hardcore Duel doubles the final score on the server, after the finisher bonus.
  const modeRules = GAME_MODE_RULES[isVersusRun ? "normal" : mode];
  const activeMapId: MapId = isVersusRun ? versusMap : "classic";
  const activeMapRules = getMapRules(activeMapId);
  const activeLaneCount = activeMapRules.laneCount;
  const activeCenterLane = Math.floor(activeLaneCount / 2);
  const healingEnabled =
    mode === "normal" && activeMapRules.health.healingMultiplier > 0;
  const activeMapGuide = MAP_GUIDES[activeMapId];
  const soundedCurrentsRef = useRef(new Set<number>());
  useEffect(() => {
    if (!running || paused || wavePause || activeMapId !== "skyway") return;
    void audioEngine.playSfx("highwayTraffic");
    const timer = window.setInterval(
      () => void audioEngine.playSfx("highwayTraffic"),
      4_000,
    );
    return () => window.clearInterval(timer);
  }, [running, paused, wavePause, activeMapId]);
  useEffect(() => {
    if (!running || paused) return;
    const live = new Set(items.map((item) => item.id));
    for (const id of soundedCurrentsRef.current)
      if (!live.has(id)) soundedCurrentsRef.current.delete(id);
    for (const item of items)
      if (
        item.kind === "current" &&
        item.y >= 0 &&
        !soundedCurrentsRef.current.has(item.id)
      ) {
        soundedCurrentsRef.current.add(item.id);
        void audioEngine.playSfx("currentWind");
      }
  }, [items, running, paused]);
  useEffect(() => {
    if (!running || paused || wavePause || versusPhase !== "playing") return;
    const group = deferredAttackGroups[0];
    if (activeMapId === "terminal") return;
    if (!group) return;
    const releaseProgress = group[0]?.attackReleaseProgress;
    if (releaseProgress !== undefined && waveProgress < releaseProgress) return;
    const groupIds = new Set(group.map((item) => item.id));
    const inserted = group.every((candidate) =>
      items.some((item) => item.id === candidate.id),
    );
    if (inserted) {
      group.forEach((item) => {
        if (!item.attackToken) return;
        queuedAttackTokenIdsRef.current.delete(item.attackToken);
        spawnedAttackIdsRef.current.add(item.attackToken);
      });
      const remainingGroups = deferredAttackGroups.slice(1);
      deferredAttackGroupsRef.current = remainingGroups;
      setDeferredAttackGroups(remainingGroups);
      return;
    }
    const safeLanes = group.flatMap((item) => item.attackSafeLanes ?? []);
    const canReleaseAgainst = (current: readonly Item[]) => {
      const liveItems = current.filter(
        (item) =>
          item.y < 108 && (!item.scheduledAt || item.scheduledAt <= Date.now()),
      );
      const blockedLanesFor = (item: Item) =>
        item.kind === "current"
          ? getTrackLanes(activeLaneCount).filter(
              (lane) =>
                resolveCurrentInteraction(activeMapId, lane, item.lane).kind !==
                "none",
            )
          : [item.lane];
      return canReleasePurchasedAttack({
        activePurchasedAttacks: liveItems
          .filter((item) => item.attackReleaseProgress !== undefined)
          .map((item) => ({
            lane: item.lane,
            y: item.y,
            safeLanes:
              item.attackSafeLanes ??
              (Number.isInteger(item.attackEscapeLane)
                ? [Number(item.attackEscapeLane)]
                : []),
          })),
        occupiedLanes: liveItems.map((item) => item.lane),
        blockedLanes: liveItems.flatMap(blockedLanesFor),
        incomingLanes: group.map((item) => item.lane),
        incomingBlockedLanes: group.flatMap(blockedLanesFor),
        incomingSafeLanes: safeLanes,
      });
    };
    if (!canReleaseAgainst(items)) return;
    setItems((current) => {
      if (current.some((item) => groupIds.has(item.id))) return current;
      if (!canReleaseAgainst(current)) return current;
      return [...current, ...group];
    });
  }, [
    activeLaneCount,
    activeMapId,
    deferredAttackGroups,
    items,
    paused,
    running,
    versusPhase,
    wavePause,
    waveProgress,
  ]);
  const [selectedCharacter, setSelectedCharacter] = useState("runner_ace"),
    [versusCharacter, setVersusCharacter] = useState("runner_ace"),
    [inventoryCharacter, setInventoryCharacter] = useState<{
      classKey: keyof typeof CLASS_CHARACTERS;
      characterKey: string;
    }>({ classKey: "runner", characterKey: "runner_ace" }),
    [playerCosmetic, setPlayerCosmetic] = useState(""),
    [obstacleCosmetic, setObstacleCosmetic] = useState(""),
    [environmentCosmetic, setEnvironmentCosmetic] = useState(""),
    [unlocks, setUnlocks] = useState<Unlock[]>([]),
    [catalogItems, setCatalogItems] = useState<CatalogItem[]>([]),
    [extractResults, setExtractResults] = useState<ExtractionResult[]>([]);
  // Treat the four included starter kits as the only client-side defaults.
  // Every other character must have a matching account unlock before it can
  // affect gameplay, even if stale loadout or multiplayer state names it.
  const adminTestModeContext = {
    isAdmin,
    testModeEnabled: adminTestModeEnabled,
  };
  const adminTestModeActive = isAdminTestModeActive(adminTestModeContext);
  // Once play has started, character access follows the run snapshot instead
  // of the live preference. This keeps a normal rewarded run normal even when
  // an admin turns Test Mode on from a menu mid-run, and keeps a test run
  // fully test-only if the saved preference is turned off before it ends.
  const effectiveCharacterTestMode = getEffectiveCharacterTestMode(
    running,
    runIsTestMode,
    adminTestModeContext,
  );
  const testCharacterAccessContext = {
    isAdmin,
    testModeEnabled: effectiveCharacterTestMode,
  };
  const gameplaySeconds = playerProgression.gameplay_seconds;
  const socialAvailable = !guest && gameplaySeconds >= PLAYTIME.social;
  const rankedAvailable = !guest && gameplaySeconds >= PLAYTIME.ranked;
  const advancedAvailable = !guest && gameplaySeconds >= PLAYTIME.full;
  const canBrowseCharacter = useCallback(
    (key: string) => accountCharacterAvailable(key, advancedAvailable),
    [advancedAvailable],
  );
  const canUseCharacter = useCallback(
    (characterKey?: string | null) =>
      (isOnlineVersus &&
        versusMode === "rng" &&
        characterKey === rngAssignedCharacterRef.current) ||
      (Boolean(characterKey && canBrowseCharacter(characterKey)) &&
        isCharacterAvailable(isCharacterOwned(unlocks, characterKey), {
          isAdmin,
          testModeEnabled: effectiveCharacterTestMode,
        })),
    [canBrowseCharacter, effectiveCharacterTestMode, isAdmin, unlocks, isOnlineVersus, versusMode],
  );
  // Match choices are separate from the account's saved Endless loadout.
  // Inventory/auth refreshes must not overwrite a confirmed 1v1 pick.
  const scopedCharacter = isVersusRun ? versusCharacter : selectedCharacter;
  const selectedCharacterAvailable = canUseCharacter(scopedCharacter);
  const availableCharacter = selectedCharacterAvailable
    ? scopedCharacter
    : "runner_ace";
  const availableClass = getCharacterClassKey(availableCharacter);
  const classBlockedByGameMode =
    endlessCharacter(mode, availableCharacter) !== availableCharacter ||
    (isVersusRun && !isDuelCharacterAllowed(versusMode,{...getCharacterDefinition(availableCharacter),classKey:availableClass}));
  const classBlockedByMap =
    !effectiveCharacterTestMode &&
    isVersusRun &&
    !isCharacterClassAllowed(activeMapId, availableClass);
  const forcedMapCharacter =
    isVersusRun && (!effectiveCharacterTestMode || activeMapId === "terminal")
      ? activeMapRules.forcedCharacterId
      : null;
  const equippedCharacter =
    classBlockedByGameMode || classBlockedByMap
      ? "runner_ace"
      : (forcedMapCharacter ?? availableCharacter);
  const activeCharacter = (running && overhaulRef.current ? overhaulRef.current.key : runCharacterOverride ??
    equippedCharacter) as CharacterKey;
  const activeLegacyCharacter=overhaulCharacter(activeCharacter)?.legacyRuntime || ["medic_oracle","runner_horizon","runner_ranger","misc_tinker"].includes(activeCharacter) || (masteries.account.quests[activeCharacter as MasteryKey]?.mastered && masteries.account.quests[activeCharacter as MasteryKey]?.masteryEnabled) ? activeCharacter : "__overhaul__";
  const activeClass = getCharacterClassKey(activeCharacter);
  const ownedCharacterKeys = useMemo(() => CHARACTER_ROSTER
    .filter(character => canBrowseCharacter(character.key) && isCharacterOwned(unlocks, character.key))
    .map(character => character.key), [canBrowseCharacter, unlocks]);
  const masteryCharacter=running&&overhaulRef.current?overhaulRef.current.originalKey:activeCharacter;
  const mastered = activeCharacter===masteryCharacter && !!masteries.account.quests[masteryCharacter as MasteryKey]?.mastered && !!masteries.account.quests[masteryCharacter as MasteryKey]?.masteryEnabled;
  const flairEffects = getFlairEffects(mastered ? {key:activeCharacter,name:"",characterName:"",scoreBonus:0.03} : null, activeCharacter,mastered,hearts,getCharacterMaxHearts(activeCharacter,activeClass));
  useEffect(()=>{
    const amount=Math.max(0,hearts-masteryHeartsRef.current);
    masteryHeartsRef.current=hearts;
    if(running&&amount>0)recordMastery({type:"heal",amount,source:masteryHealSourceRef.current});
    masteryHealSourceRef.current="other";
  },[hearts,running,recordMastery]);
  useEffect(()=>{
    const matchId=versusMatchRef.current;
    if(!isOnlineVersus||versusPhase!=="playing"||!matchId)return;
    const context=`${matchId}:${masteryCharacter}`;
    let cancelled=false,attempts=0,timer:ReturnType<typeof setTimeout>|undefined;
    const begin=async()=>{
      if(cancelled||masteryVersusContextRef.current===context)return;
      if(masteryVersusContextRef.current&&!await endMasterySession())return;
      if(cancelled)return;
      masteryVersusContextRef.current=context;attempts++;
      const session=await beginMasterySession(matchId,"1v1",masteryCharacter);
      if(!session&&masteryVersusContextRef.current===context){masteryVersusContextRef.current="";if(!cancelled&&attempts<3)timer=setTimeout(()=>void begin(),attempts*1500);}
      if(session&&activeCharacter==="medic_salve"){
        const runtime=masteryRuntimeRef.current,uid=userIdRef.current;
        try{const {data,error}=await supabase.rpc("get_mastery_salve_uses",{p_context_id:matchId});
          if(!cancelled&&!error&&userIdRef.current===uid&&versusMatchRef.current===matchId&&masteryRuntimeRef.current===runtime&&Number.isInteger(Number(data)))salveUsesRef.current=Math.max(0,Math.min(3,Number(data)));
        }catch{/* Restores stay conservatively exhausted until a later successful read. */}
      }
    };
    void begin();
    return()=>{cancelled=true;if(timer)clearTimeout(timer);};
  },[isOnlineVersus,versusPhase,masteryCharacter,beginMasterySession,endMasterySession]);
  useEffect(()=>{
    const matchId=versusMatchRef.current,uid=userIdRef.current;
    if(!isOnlineVersus||!matchId||versusPhase!=="playing")return;
    let cancelled=false,busy=false;
    const refresh=async()=>{
      if(busy||cancelled)return;busy=true;
      const mutation=smokeMutationVersionRef.current;
      try{
        const {data,error}=await supabase.rpc("get_mastery_smoke_effect",{p_match_id:matchId});
        if(cancelled||versusMatchRef.current!==matchId||userIdRef.current!==uid)return;
        if(error)return; // A failed poll never erases a working run or grants an effect.
        const raw=data?.strength;
        const strength:SmokeStrength|null=raw==="mild"||raw==="grey"||raw==="heavy-grey"?raw:null;
        setIncomingMasterySmoke({strength,until:Date.parse(String(data?.active_until??""))||0,flairTop:Math.max(0,Math.min(0.4,Number(data?.flair_top)||0))});
        if(activeCharacter==="trickster_smoke"&&!smokeBusyRef.current&&mutation===smokeMutationVersionRef.current){
          const remaining=Number(data?.own_bombs_remaining);
          if(mastered&&Number.isInteger(remaining))masteryRuntimeRef.current.smokeBombs=Math.max(0,Math.min(3,remaining));
          const until=Date.parse(String(data?.own_cooldown_until??""));
          if(Number.isFinite(until))masteryRuntimeRef.current.smokeCooldownUntil=masteryRuntimeRef.current.elapsed+Math.max(0,(until-Date.now())/1000);
        }
      }catch{/* Keep the last server-timed effect on a temporary network failure. */}finally{busy=false;}
    };
    void refresh();const timer=setInterval(()=>void refresh(),1000);
    return()=>{cancelled=true;clearInterval(timer);};
  },[isOnlineVersus,versusPhase,activeCharacter,mastered]);
  const previousVersusOpponentHeartsRef = useRef(versusOpponentHearts);
  const previousPlayerHeartsRef = useRef(hearts);
  const previousVersusPhaseRef = useRef<VersusPhase>(versusPhase);
  useEffect(() => {
    const previousHearts = previousVersusOpponentHeartsRef.current;
    if (isVersusRun && running && versusOpponentHearts < previousHearts) {
      if (versusOpponentHearts <= 0) void audioEngine.playSfx("rivalDown");
      else if (versusOpponentHearts <= 1)
        void audioEngine.playSfx("rivalCritical");
      else void audioEngine.playSfx("rivalHit");
    }
    previousVersusOpponentHeartsRef.current = versusOpponentHearts;
  }, [isVersusRun, running, versusOpponentHearts]);
  useEffect(() => {
    const previousHearts = previousPlayerHeartsRef.current;
    if (running && hearts > previousHearts) void audioEngine.playSfx("heal");
    previousPlayerHeartsRef.current = hearts;
  }, [hearts, running]);
  useEffect(() => {
    if (
      versusPhase === "intermission" &&
      previousVersusPhaseRef.current !== "intermission"
    )
      void audioEngine.playSfx("intermission");
    previousVersusPhaseRef.current = versusPhase;
  }, [versusPhase]);
  const hasCharacterAbility = useCallback(
    (characterKey: CharacterKey) => {
      if (activeLegacyCharacter === characterKey) return true;
      if (
        activeLegacyCharacter === "misc_mimic" &&
        mimicSelectedAbilities.includes(characterKey)
      )
        return true;
      if (
        activeLegacyCharacter === "trickster_echo" &&
        echoSelectedAbilities.includes(characterKey)
      )
        return true;
      if (
        activeLegacyCharacter === "medic_oracle" &&
        oracleBorrowedAbilitiesRef.current.has(characterKey)
      )
        return true;
      if (activeLegacyCharacter !== "runner_zenith") return false;
      const unlockWave: Partial<Record<CharacterKey, number>> = {
        runner_orbit: 5,
        medic_halo: 7,
        runner_horizon: 9,
        runner_relay: 10,
        tank_glacier: 12,
        runner_ace: 12,
        runner_dash: 12,
        runner_stride: 12,
      };
      const requiredWave = unlockWave[characterKey];
      return requiredWave !== undefined && wave >= requiredWave;
    },
    [activeCharacter, activeLegacyCharacter, echoSelectedAbilities, mimicSelectedAbilities, wave],
  );
  const baseStartingHearts = getCharacterStartingHearts(
    activeCharacter,
    activeClass,
  );
  const baseCharacterMaxHearts = getCharacterMaxHearts(
    activeCharacter,
    activeClass,
  );
  const mapHealth = isVersusRun
    ? applyMapHealthModifiers(
        activeMapId,
        baseStartingHearts,
        baseCharacterMaxHearts,
      )
    : { startingHp: baseStartingHearts, maxHp: baseCharacterMaxHearts };
  const startingHearts = mode === "normal" ? mapHealth.startingHp : mode === "hard" ? HARD_STARTING_HEARTS : 1;
  const localMaxHearts = mode === "normal" ? mapHealth.maxHp : startingHearts;
  const echoKnowingBenefits = getEchoKnowingBenefits(
    echoKnowingState,
    echoQuestState.mirrorShards,
  );
  const maxHearts =
    running && overhaulRef.current ? overhaulRef.current.maxHp :
    activeLegacyCharacter === "trickster_phantom"
      ? phantomHealthCap
      : activeLegacyCharacter === "trickster_gambit" &&
          gambitMaxHeartsOverride !== null
        ? gambitMaxHeartsOverride
        : activeLegacyCharacter === "trickster_echo" &&
            !isOnlineVersus &&
            echoKnowingBenefits.maxHearts !== null
          ? echoKnowingBenefits.maxHearts
          : activeLegacyCharacter === "trickster_hex" && hexState.godMode
            ? hexState.godMaxHearts
            : isOnlineVersus && versusServerMaxHearts !== null
              ? versusServerMaxHearts
              : localMaxHearts;
  useEffect(() => {
    if (!running || activeLegacyCharacter !== "trickster_echo") {
      echoTrackedHeartsRef.current = hearts;
      echoHeartTrackingActiveRef.current = false;
      return;
    }
    if (!echoHeartTrackingActiveRef.current) {
      echoTrackedHeartsRef.current = hearts;
      echoHeartTrackingActiveRef.current = true;
      return;
    }
    const healed = Math.max(0, hearts - echoTrackedHeartsRef.current);
    echoTrackedHeartsRef.current = hearts;
    if (healed <= 0) return;
    const progress = {
      ...echoProgressRef.current,
      totalHeartsHealed: echoProgressRef.current.totalHeartsHealed + healed,
    };
    echoProgressRef.current = progress;
    setEchoProgress(progress);
  }, [activeCharacter, hearts, running]);
  const echoChargeStartedAt = echoKnowingState.chargingSinceMs;
  useEffect(() => {
    if (echoChargeStartedAt === null) return;
    const tick = () => {
      const progress = getEchoKnowingChargeProgress(
        echoKnowingStateRef.current,
        Date.now(),
      );
      setEchoChargePercent(progress * 100);
      if (progress < 1) return;
      const completed = completeEchoKnowingCharge(
        echoKnowingStateRef.current,
        Date.now(),
      );
      echoKnowingStateRef.current = completed;
      setEchoKnowingState(completed);
      setEchoChargePercent(100);
      setPaused(false);
      if (!isOnlineVersus) {
        state.current.hearts = 8;
        setHearts(8);
      }
      setAbilityStateVersion((value) => value + 1);
      setAbilityNotice(
        isOnlineVersus
          ? "THE KNOWING AWAKENED · ONLINE REFLECTION AWAITS SERVER RULES"
          : "THE KNOWING AWAKENED · 8 HP · DAMAGE -80%",
      );
    };
    tick();
    const timer = window.setInterval(tick, 100);
    return () => window.clearInterval(timer);
  }, [echoChargeStartedAt, isOnlineVersus]);
  useEffect(() => {
    if (echoKnowingState.realmUntilMs <= 0) return;
    const delay = Math.max(0, echoKnowingState.realmUntilMs - Date.now());
    const timer = window.setTimeout(() => {
      if (
        echoKnowingStateRef.current.realmUntilMs !==
        echoKnowingState.realmUntilMs
      )
        return;
      const settled = {
        ...echoKnowingStateRef.current,
        realmUntilMs: 0,
      };
      echoKnowingStateRef.current = settled;
      setEchoKnowingState(settled);
      setAbilityStateVersion((value) => value + 1);
      setAbilityNotice("MIRROR REALM CLOSED");
      if (abilityNoticeTimerRef.current)
        clearTimeout(abilityNoticeTimerRef.current);
      abilityNoticeTimerRef.current = setTimeout(() => {
        setAbilityNotice("");
        abilityNoticeTimerRef.current = null;
      }, 1200);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [echoKnowingState.realmUntilMs]);
  const cancelEchoKnowingHold = useCallback(() => {
    const current = echoKnowingStateRef.current;
    if (current.chargingSinceMs === null || current.awakened) return;
    const cancelled = cancelEchoKnowingCharge(current);
    echoKnowingStateRef.current = cancelled;
    setEchoKnowingState(cancelled);
    setEchoChargePercent(0);
    setPaused(isVersusRun && versusPhase === "intermission");
    setAbilityNotice("THE KNOWING · HOLD CANCELLED");
  }, [isVersusRun, versusPhase]);
  const phantomNightActive =
    activeCharacter === "trickster_phantom" && wave % 3 === 0&&wave%5!==0;
  const phantomBloodmoonActive =
    activeCharacter === "trickster_phantom" && wave % 5 === 0;
  const phantomLordsdownActive =
    activeLegacyCharacter === "trickster_phantom" && !phantomLord && wave % 10 === 0;
  const modeMultiplier = modeRules.scoreMultiplier;
  const classScoreMultiplier = 1;
  const activeAbility =
    CHARACTER_ABILITIES[activeCharacter as CharacterKey] ??
    CHARACTER_ABILITIES.runner_ace;
  const activeCharacterDefinition = getCharacterDefinition(activeCharacter);
  const getActiveGambitEffects = useCallback(
    (targetWave: number, currentHearts: number) =>
      gambitRewardSchedulesRef.current.reduce(
        (combined, schedule) => {
          const effect = getGambitWaveEffects(
            schedule,
            targetWave,
            currentHearts,
          );
          return {
            scoreMultiplier: combined.scoreMultiplier * effect.scoreMultiplier,
            damageMultiplier:
              combined.damageMultiplier * effect.damageMultiplier,
            invincible: combined.invincible || effect.invincible,
            sentObstacleMultiplier:
              combined.sentObstacleMultiplier * effect.sentObstacleMultiplier,
          };
        },
        {
          scoreMultiplier: 1,
          damageMultiplier: 1,
          invincible: false,
          sentObstacleMultiplier: 1,
        },
      ),
    [],
  );
  useEffect(() => {
    const awardUserId = userIdRef.current;
    if (
      !over ||
      guest ||
      !awardUserId ||
      playScope !== "single" ||
      !progressionRunIdRef.current ||
      progressionAwardedRunIdRef.current === progressionRunIdRef.current
    )
      return;

    const runId = progressionRunIdRef.current;
    const finalScore = Math.max(0, Math.floor(scoreRef.current));
    const finalWave = waveRef.current;
    progressionAwardedRunIdRef.current = runId;
    setRunXpError(false);
    const awardRun = async () => {
      const runtime=overhaulRef.current;if(runtime&&!await overhaulSaveRef.current(runtime)){if(userIdRef.current===awardUserId)setRunXpError(true);return;}
      await gemClaimQueueRef.current.catch(() => undefined);
      if (userIdRef.current !== awardUserId) return;
      await endMasterySession();
      if (userIdRef.current !== awardUserId) return;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        if (userIdRef.current !== awardUserId) return;
        const scope = "endless";
        await supabase.rpc("sync_progression_run", {
          p_run_id: runId,
          p_wave: finalWave,
          p_active: false,
        });
        if (userIdRef.current !== awardUserId) return;
        let result = await supabase.rpc("award_completed_run_v2", {
          p_run_id: runId,
          p_score: finalScore,
          p_scope: scope,
        });
        if (
          result.error &&
          /award_completed_run_v2|schema cache|pgrst202/i.test(
            result.error.message,
          )
        ) {
          result = await supabase.rpc("award_completed_run", {
            p_run_id: runId,
            p_score: finalScore,
            p_scope: scope,
          });
        }
        if (userIdRef.current !== awardUserId) return;
        if(!result.error){
          void refreshMasteries();
          const extra=await supabase.rpc("finish_six_class_run_v1",{p_run_id:runId});
          if(userIdRef.current!==awardUserId)return;
          if(extra.error)result=extra;else result={...result,data:{...result.data,...extra.data}};
        }
        const { data, error } = result;
        if (!error) {
          const actualGems=Number(data?.total_gems),actualDust=Number(data?.stardust);
          if(Number.isSafeInteger(actualGems)&&actualGems>=0){gemsRef.current=actualGems;setGems(actualGems);}
          if(Number.isSafeInteger(actualDust)&&actualDust>=0)setStardust(actualDust);
          applyProgressionPayload(data, awardUserId);
          void refreshProgression(awardUserId);
          if (progressionRunIdRef.current === runId) setRunXpTotal(
            Math.max(
              0,
              Math.floor(
                Number(data?.xp_breakdown?.total ?? data?.xp_awarded) || 0,
              ),
            ),
          );
          const savedHighScore = Number(
            (data as { high_score?: unknown } | null)?.high_score,
          );
          if (Number.isFinite(savedHighScore) && savedHighScore >= 0) {
            highScoreRef.current = Math.max(highScoreRef.current, Math.floor(savedHighScore));
            setHighScore(highScoreRef.current);
          }
          return;
        }
        if (attempt === 2) {
          console.error("Could not save run XP:", error.message);
          if (
            userIdRef.current === awardUserId &&
            progressionRunIdRef.current === runId
          ) {
            progressionAwardedRunIdRef.current = null;
            setRunXpError(true);
          }
          return;
        }
        await new Promise((resolve) =>
          setTimeout(resolve, 350 * (attempt + 1)),
        );
      }
    };
    const pendingAward = awardRun().catch(() => {
      if (userIdRef.current === awardUserId && progressionRunIdRef.current === runId) {
        progressionAwardedRunIdRef.current = null;
        setRunXpError(true);
      }
    });
    progressionAwardPromiseRef.current = pendingAward;
    void pendingAward.finally(() => {
      if (progressionAwardPromiseRef.current === pendingAward)
        progressionAwardPromiseRef.current = null;
    });
  }, [applyProgressionPayload, guest, over, playScope, progressionRunVersion, endMasterySession, refreshProgression]);
  useEffect(()=>{
    if(!authReady||guest||running||!userIdRef.current)return;
    const uid=userIdRef.current;
    void retryPendingSoloRuns().then(async results=>{
      if(userIdRef.current!==uid||!results.some(r=>!r.error))return;
      void refreshProgression(uid);void refreshMasteries();
      // A recovered response can be an older idempotent receipt. Re-read the
      // current wallet instead of replacing newer balances with cached totals.
      const {data,error}=await supabase.from("player_stats").select("total_gems,stardust").eq("user_id",uid).maybeSingle();
      if(error||!data||userIdRef.current!==uid||state.current.running)return;
      const gems=Number(data.total_gems),dust=Number(data.stardust);
      if(Number.isSafeInteger(gems)&&gems>=0){gemsRef.current=gems;setGems(gems);}
      if(Number.isSafeInteger(dust)&&dust>=0)setStardust(dust);
    }).catch(()=>{/* The original pending receipt stays available for retry. */});
  },[authReady,guest,running,refreshProgression,refreshMasteries]);
  useEffect(() => {
    if (running && !over) {
      setRunXpTotal(null);
      setRunXpError(false);
    }
  }, [running, over]);
  useEffect(() => {
    if (mainView === "endless" && !running && !over) setHearts(startingHearts);
  }, [mainView, over, running, startingHearts]);
  const saveAudioPreferences = (
    nextTrack: Soundtrack,
    nextMusic: number,
    nextSfx: number,
  ) => {
    if (!guest && userIdRef.current) {
      accountPreferences.update({ soundtrack: nextTrack, musicVolume: nextMusic, sfxVolume: nextSfx });
      return;
    }
    try {
      window.localStorage.setItem(
        AUDIO_PREFERENCES_KEY,
        JSON.stringify({
          soundtrack: nextTrack,
          musicVolume: nextMusic,
          sfxVolume: nextSfx,
        }),
      );
    } catch {
      // Audio still works when storage is disabled; it just will not persist.
    }
  };
  const chooseSoundtrack = (nextTrack: Soundtrack) => {
    setSoundtrack(nextTrack);
    audioEngine.setTrack(nextTrack);
    saveAudioPreferences(nextTrack, musicVolume, sfxVolume);
    void audioEngine.playSfx("click");
  };
  const changeMusicVolume = (nextVolume: number) => {
    const volume = Math.max(0, Math.min(1, nextVolume));
    setMusicVolume(volume);
    audioEngine.setMusicVolume(volume);
    saveAudioPreferences(soundtrack, volume, sfxVolume);
  };
  const changeSfxVolume = (nextVolume: number) => {
    const volume = Math.max(0, Math.min(1, nextVolume));
    setSfxVolume(volume);
    audioEngine.setSfxVolume(volume);
    saveAudioPreferences(soundtrack, musicVolume, volume);
  };
  const refreshPlayerAccess = useCallback(
    async (blocking = false, expectedUserId?: string) => {
      const requestUserId = expectedUserId ?? userIdRef.current;
      if (
        !requestUserId ||
        userIdRef.current !== requestUserId ||
        authSessionUserIdRef.current !== requestUserId
      )
        return null;
      if (blocking) setPlayerAccessChecking(true);
      const requestDevice = () => Promise.resolve(supabase.rpc("register_player_device", {
        p_device_token: getOrCreateDeviceToken(), p_label: "Web browser",
      })).catch(()=>({data:null,error:{message:"The account connection is temporarily unavailable. Retry connection."}}));
      let response=await requestDevice();
      for(let attempt=0;attempt<2&&response.error;attempt++){
        await new Promise(resolve=>setTimeout(resolve,400*(attempt+1)));
        if(userIdRef.current!==requestUserId||authSessionUserIdRef.current!==requestUserId)return null;
        response=await requestDevice();
      }
      const {data,error}=response;
      if (
        userIdRef.current !== requestUserId ||
        authSessionUserIdRef.current !== requestUserId
      )
        return null;
      if (error) {
        console.error("Could not verify player access:", error.message);
        setPlayerAccessError(error.message);
        setPaused(true);
        if(state.current.running&&!versusMatchRef.current)setPauseMenuOpen(true);
        audioEngine.stop();
        setPlayerAccessChecking(false);
        return null;
      }
      if (!data || typeof data !== "object") {
        setPlayerAccessError(
          "The access service returned an invalid response.",
        );
        setPaused(true);
        if(state.current.running&&!versusMatchRef.current)setPauseMenuOpen(true);
        setPlayerAccessChecking(false);
        audioEngine.stop();
        return null;
      }
      const access = data as PlayerAccess;
      setPlayerAccessError("");
      setPlayerAccess(access);
      if (access.account_banned || access.device_banned) {
        setRunning(false);
        setPaused(false);
        setPauseMenuOpen(false);
        setWavePause(false);
        audioEngine.stop();
      }
      setPlayerAccessChecking(false);
      return access;
    },
    [],
  );
  const refreshGuestDeviceAccess = useCallback(async (isCurrent: () => boolean = () => true) => {
    const { data, error } = await checkGuestDeviceAccess(
      getOrCreateDeviceToken(),
    );
    if (!isCurrent() || userIdRef.current) return null;
    if (error || typeof data?.device_banned !== "boolean") {
      setPlayerAccessError(error?.message || "Access check is temporarily unavailable.");
      setRunning(false);
      audioEngine.stop();
      return null;
    }
    const access = {
      account_banned: false,
      device_banned: data.device_banned,
      leaderboard_banned: false,
      active_bans: data?.active_bans ?? [],
    } satisfies PlayerAccess;
    setPlayerAccessError("");
    setPlayerAccess(access);
    if (access.device_banned) {
      setRunning(false);
      setPaused(false);
      setPauseMenuOpen(false);
      audioEngine.stop();
      return false;
    }
    return true;
  }, []);
  const enterGuestLobby = useCallback(() => {
    setGuest(true);
    setUnlocks([]);
    setSelectedCharacter("runner_ace");
    setInventoryCharacter({ classKey: "runner", characterKey: "runner_ace" });
    setPlayerCosmetic("");
    setObstacleCosmetic("");
    setEnvironmentCosmetic("");
    setGems(0);
    setStardust(0);
    setHighScore(0);
    gemsRef.current = 0;
    highScoreRef.current = 0;
  }, []);
  const showAbilityNotice = useCallback((message: string, durationMs = 950) => {
    setAbilityNotice(message);
    if (abilityNoticeTimerRef.current)
      clearTimeout(abilityNoticeTimerRef.current);
    abilityNoticeTimerRef.current = setTimeout(() => {
      setAbilityNotice("");
      abilityNoticeTimerRef.current = null;
    }, durationMs);
  }, []);
  useEffect(() => {
    if (
      !isVersusRun ||
      activeLegacyCharacter !== "misc_mimic" ||
      !versusOpponentCharacter
    )
      return;
    const opponentDefinition = CHARACTER_ROSTER.find(
      (character) => character.key === versusOpponentCharacter,
    );
    if (!opponentDefinition) return;
    if (opponentDefinition.rarity === "mythic") {
      if (
        mimicSelectedAbilities.length < 2 &&
        abilityChoice?.kind !== "mimic-passives"
      ) {
        setPaused(true);
        setAbilityChoice({
          kind: "mimic-passives",
          options: [...MIMIC_PASSIVE_KEYS],
          selected: [],
        });
        showAbilityNotice(
          "COPYCAT · MYTHIC RIVAL · CHOOSE TWO RARE-OR-LOWER PASSIVES",
          1600,
        );
      }
      return;
    }
    setRunCharacterOverride(versusOpponentCharacter);
    showAbilityNotice(
      `COPYCAT · ${opponentDefinition.name.toUpperCase()} COPIED`,
      1500,
    );
  }, [
    abilityChoice,
    activeCharacter,
    isVersusRun,
    mimicSelectedAbilities.length,
    showAbilityNotice,
    versusOpponentCharacter,
  ]);
  const queueGemClaim = useCallback(
    (contextId: string, pickupId: number, requestUserId: string,guardBlue=false) => {
      const requestStreakGeneration = gemStreakGenerationRef.current;
      const pickupWave = waveRef.current;
      const stillCurrent = () =>
        userIdRef.current === requestUserId &&
        (!isOnlineVersus || versusMatchRef.current === contextId);
      const claim = async () => {
        await overhaulNetworkQueueRef.current;
        // A match has its own serialized sync_1v1_progression heartbeat.
        // Calling the Endless heartbeat with a match ID rejects the pickup.
        if (isOnlineVersus) await progressionHeartbeatQueueRef.current;
        if (!stillCurrent()) return;
        if (!isOnlineVersus && progressionRunIdRef.current === contextId) {
          const { error } = await supabase.rpc("sync_progression_run", {
            p_run_id: contextId,
            p_wave: pickupWave,
            p_active: true,
          });
          if (error || userIdRef.current !== requestUserId) return;
        }
        if (
          !isOnlineVersus &&
          gemStreakResetPendingRef.current &&
          progressionRunIdRef.current === contextId
        ) {
          const { error: resetError } = await supabase.rpc(
            "reset_endless_gem_streak",
            { p_run_id: contextId },
          );
          if (resetError) {
            console.error(
              "Could not reset gem streak before pickup:",
              resetError.message,
            );
            const { data: stats } = await supabase
              .from("player_stats")
              .select("total_gems")
              .eq("user_id", requestUserId)
              .maybeSingle();
            if (userIdRef.current !== requestUserId) return;
            const savedGems = Number(stats?.total_gems);
            if (Number.isFinite(savedGems)) {
              gemsRef.current = Math.max(0, savedGems);
              setGems(gemsRef.current);
            }
            return;
          }
          gemStreakResetPendingRef.current = false;
        }
        const { data, error } = await supabase.rpc(guardBlue?"claim_mastery_blue_gem":"claim_player_gem", {
          p_context_id: contextId,
          p_pickup_id: String(pickupId),
        });
        if (!stillCurrent()) return;
        if (error) {
          console.error("Could not save gem:", error.message);
          const { data: stats } = await supabase
            .from("player_stats")
            .select("total_gems")
            .eq("user_id", requestUserId)
            .maybeSingle();
          if (!stillCurrent()) return;
          const savedGems = Number(stats?.total_gems);
          if (!Number.isFinite(savedGems)) return;
          gemsRef.current = Math.max(0, savedGems);
          setGems(gemsRef.current);
          return;
        }
        const totalGems = Number(data?.total_gems);
        if (Number.isFinite(totalGems)) {
          gemsRef.current = Math.max(0, totalGems);
          setGems(gemsRef.current);
        }
        if(data?.is_new===true)recordMastery({type:"gem"});
        const awarded = Number(data?.gems_awarded);
        const authoritativeStreak = Number(data?.streak);
        // Duel receipts describe the single base Gem, not the ability chain.
        const streakResponseIsCurrent =
          !isOnlineVersus && gemStreakGenerationRef.current === requestStreakGeneration;
        if (Number.isFinite(authoritativeStreak) && streakResponseIsCurrent)
          gemStreakRef.current = Math.max(
            gemStreakRef.current,
            Math.max(0, Math.floor(authoritativeStreak)),
          );
        if (Number.isFinite(awarded) && awarded > 1 && streakResponseIsCurrent)
          showAbilityNotice(formatGemStreakNotice(awarded), 950);
        applyProgressionPayload(data?.progression, requestUserId);
      };
      const queued = gemClaimQueueRef.current.then(claim, claim);
      gemClaimQueueRef.current = queued.catch(() => undefined);
    },
    [applyProgressionPayload, showAbilityNotice,recordMastery,isOnlineVersus],
  );
  const resetRunGemStreak = useCallback(() => {
    gemStreakRef.current = 0;
    gemStreakGenerationRef.current += 1;
    if (overhaulRef.current) overhaulRef.current.counters.gemStreak = 0;
    if (playScope !== "single") return;
    const runId = progressionRunIdRef.current;
    const requestUserId = userIdRef.current;
    if (!runId || !requestUserId) return;
    const resetStreak = async () => {
      if (
        userIdRef.current !== requestUserId ||
        progressionRunIdRef.current !== runId
      ) return;
      // Earlier queued pickups must settle before damage breaks their chain.
      gemStreakResetPendingRef.current = true;
      let lastError = "";
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const { error: syncError } = await supabase.rpc(
          "sync_progression_run",
          {
            p_run_id: runId,
            p_wave: waveRef.current,
            p_active: true,
          },
        );
        const { error } = await supabase.rpc("reset_endless_gem_streak", {
          p_run_id: runId,
        });
        if (!error) {
          gemStreakResetPendingRef.current = false;
          return;
        }
        lastError = error.message;
        if (syncError)
          console.error("Could not sync gem streak wave:", syncError.message);
        if (attempt < 2)
          await new Promise<void>((resolve) =>
            window.setTimeout(resolve, 200 * (attempt + 1)),
          );
      }
      console.error("Could not reset gem streak:", lastError);
    };
    const queued = gemClaimQueueRef.current.then(resetStreak, resetStreak);
    gemClaimQueueRef.current = queued.catch(() => undefined);
  }, [playScope]);
  const applyVersusTimeStopState = useCallback(
    (
      payload: {
        zenith_time_stop_until?: string | null;
        time_stop_until?: string | null;
        zenith_time_stop_used?: boolean;
        time_stop_used?: boolean;
        obstacle_speed_multiplier?: number;
      },
      announce = false,
    ) => {
      const deadlineValue =
        payload.zenith_time_stop_until ?? payload.time_stop_until;
      const deadline =
        typeof deadlineValue === "string" ? Date.parse(deadlineValue) : NaN;
      const remaining = Number.isFinite(deadline)
        ? Math.max(0, deadline - Date.now())
        : 0;
      const wasStopped = timeStopRemainingRef.current > 0;
      let changed = false;
      if (remaining > timeStopRemainingRef.current + 25) {
        timeStopDeadlineRef.current = Math.max(
          timeStopDeadlineRef.current,
          deadline,
        );
        timeStopRemainingRef.current = Math.max(
          timeStopRemainingRef.current,
          remaining,
        );
        changed = true;
      }
      const requestedSlow = Number(payload.obstacle_speed_multiplier);
      if (
        Number.isFinite(requestedSlow) &&
        requestedSlow > 0 &&
        requestedSlow < permanentObstacleSlowRef.current
      ) {
        permanentObstacleSlowRef.current = Math.min(
          permanentObstacleSlowRef.current,
          Math.min(1, requestedSlow),
        );
        changed = true;
      }
      if (
        (payload.zenith_time_stop_used || payload.time_stop_used) &&
        !timeStopUsedRef.current
      ) {
        timeStopUsedRef.current = true;
        changed = true;
      }
      if (changed) setAbilityStateVersion((value) => value + 1);
      if (announce && remaining > 0 && !wasStopped)
        showAbilityNotice("TIME STOP · BOTH ARENA RUNS FROZEN", 1800);
    },
    [showAbilityNotice],
  );
  const grantInvincibility = useCallback((durationMs: number) => {
    const now = Date.now();
    const until = Math.max(invincibleUntilRef.current, now + durationMs);
    invincibleUntilRef.current = until;
    setInvincible(true);
    if (invincibilityTimerRef.current)
      clearTimeout(invincibilityTimerRef.current);
    invincibilityTimerRef.current = setTimeout(
      () => {
        if (invincibleUntilRef.current <= Date.now()) {
          setInvincible(false);
          invincibilityTimerRef.current = null;
        }
      },
      until - now + 25,
    );
  }, []);
  const clearFreezeEffect = useCallback(() => {
    frozenUntilRef.current = 0;
    if (freezeEffectTimerRef.current) {
      clearTimeout(freezeEffectTimerRef.current);
      freezeEffectTimerRef.current = null;
    }
    setSlowed(false);
  }, []);
  const applyFreezeEffect = useCallback((durationMs = 3000) => {
    const until = Date.now() + durationMs;
    frozenUntilRef.current = until;
    if (freezeEffectTimerRef.current)
      clearTimeout(freezeEffectTimerRef.current);
    setSlowed(true);
    freezeEffectTimerRef.current = setTimeout(() => {
      if (frozenUntilRef.current <= Date.now()) {
        frozenUntilRef.current = 0;
        setSlowed(false);
        freezeEffectTimerRef.current = null;
      }
    }, durationMs + 25);
  }, []);
  const preserveFreezeThroughHit = useCallback(
    (recoveryMs = 500) => {
      const remaining = frozenUntilRef.current - Date.now();
      if (remaining > 0) applyFreezeEffect(remaining + recoveryMs);
    },
    [applyFreezeEffect],
  );
  const resetCharacterAbilityState = useCallback((restoredWave?: number) => {
    masteryRuntimeRef.current = createMasteryRuntime(restoredWave ?? 1);
    masteryFrameMsRef.current=0;
    masteryHealSourceRef.current="other";
    masteryVersusContextRef.current="";
    masteryItemVelocityRef.current.clear();masteryItemPositionRef.current.clear();
    salveUsesRef.current=restoredWave===undefined?0:3;
    if(restoredWave!==undefined)masteryRuntimeRef.current.smokeCooldownUntil=20;
    botSmokeUntilRef.current=0;botSmokeExposureRef.current=0;
    strideFocusUntilRef.current=0;strideFocusCooldownRef.current=restoredWave===undefined?0:30;
    dashShieldUntilRef.current=0;strideShieldUntilRef.current=0;
    flairPostHitUntilRef.current=0;
    smokeChargeRef.current = null;
    smokeBusyRef.current = false;
    smokeMutationVersionRef.current++;
    setIncomingMasterySmoke({strength:null,until:0,flairTop:0});
    pumpkinMissedRef.current = 0;
    setPumpkinsMissed(0);
    pumpkinWaveRef.current = 0;
    pumpkinOutcomesRef.current.clear();
    pumpkinServerWaveRef.current = 0;
    pumpkinHighestOutcomeRef.current = 0;
    pumpkinPendingRef.current.clear();
    pumpkinBoundaryWaitRef.current = null;
    setAttackPurchaseCounts({});
    const restoring = restoredWave !== undefined;
    const now = Date.now();
    firstGuardWaveRef.current = restoring ? restoredWave : 0;
    hammerCooldownUntilRef.current = restoring ? now + HAMMER_COOLDOWN_MS : 0;
    sentinelLastStandUsedRef.current = restoring;
    phantomPhaseWaveRef.current = restoring ? restoredWave : 0;
    scoreCarryRef.current = 0;
    currentCoinMultiplierRef.current = 1;
    pacerRushRemainingRef.current = 0;
    pacerRevivalUsedRef.current = restoring;
    courierBoostRemainingRef.current = 0;
    dashBoostRemainingRef.current = 0;
    dashCooldownRemainingRef.current = restoring ? 5000 : 0;
    blitzBoostRemainingRef.current = 0;
    blitzCooldownRemainingRef.current = restoring ? BLITZ_COOLDOWN_MS : 0;
    strideMoveCountRef.current = 0;
    vectorBlockWaveRef.current = restoring ? restoredWave : 0;
    haloPartsRef.current = 0;
    relayChargesRef.current = 0;
    velocityChargeMsRef.current = 0;
    velocityMilestoneRef.current = 0;
    velocityDisplayPercentRef.current = 0;
    setVelocityDisplayPercent(0);
    waveSpawnPlanRef.current = null;
    timeStopUsedRef.current = restoring;
    timeStopRemainingRef.current = 0;
    timeStopDeadlineRef.current = 0;
    permanentObstacleSlowRef.current = 1;
    pitchKatanaArmingRef.current = null;
    collisionWaveRef.current = restoring ? restoredWave : 0;
    damageTakenWaveRef.current = restoring ? restoredWave : 0;
    driftBoostRemainingRef.current = 0;
    driftLastMoveAtRef.current = 0;
    driftStackPercentRef.current = 0;
    sparkBoostRemainingRef.current = 0;
    sparkGemCountRef.current = 0;
    fortuneGemCountRef.current = 0;
    flareDamageWaveRef.current = restoring ? restoredWave : 0;
    flareBoostWaveRef.current = 0;
    gemStreakRef.current = 0;
    gemStreakGenerationRef.current += 1;
    gemStreakResetPendingRef.current = false;
    orbitCooldownRemainingRef.current = restoring ? 3000 : 0;
    rogueGrazeCooldownUntilRef.current = restoring ? now + 2500 : 0;
    rogueGrazeMeterRef.current = 0;
    rogueGrazedItemIdsRef.current.clear();
    bloomGemWaveRef.current = restoring ? restoredWave : 0;
    sproutSeedWaveRef.current = restoring ? restoredWave : 0;
    remedySnowflakeWaveRef.current = restoring ? restoredWave : 0;
    reserveHealStoredRef.current = false;
    beaconActiveRef.current = false;
    menderChargeRemainingRef.current = 20000;
    menderHealedWaveRef.current = restoring ? restoredWave : 0;
    lifelineUsedRef.current = restoring;
    lifelineHookUsesRef.current = restoring ? 3 : 0;
    lifelineImmuneKindsRef.current.clear();
    seraphTeleportChanceRef.current = restoring ? 0 : 100;
    atlasLaneElapsedRef.current = 0;
    atlasLaneLimitRef.current = 5000;

    reviveUsedRef.current = restoring;
    reviveFlyingRef.current = false;

    pulseUsedRef.current = restoring;

    oracleInvincibleWaveRef.current = 0;
    oracleShieldWaveRef.current = 0;
    oracleBorrowedAbilitiesRef.current.clear();
    rampartCollisionCountRef.current = 0;
    mercyChainActiveRef.current = true;
    flickerShieldWaveRef.current = restoring ? restoredWave : 0;
    switchLastDirectionRef.current = 0;
    switchShieldCooldownUntilRef.current = restoring ? now + 2000 : 0;
    wardenBlockWaveRef.current = restoring ? restoredWave : 0;
    citadelBlockWaveRef.current = restoring ? restoredWave : 0;
    bastionChargeRemainingRef.current = 20000;
    bastionArmorChargedRef.current = false;
    citadelFlawlessStreakRef.current = 0;
    citadelBlocksRemainingRef.current = restoring ? 0 : 1;
    sentinelDamageByKindRef.current = {};
    sentinelAnalyzedKindRef.current = null;
    sentinelAnalyzedBlockWaveRef.current = 0;
    sentinelBarrelSlowUntilRef.current = 0;
    sentinelActionWaveRef.current = restoring ? restoredWave : 0;
    anchorGuardUntilRef.current = 0;
    anchorLaneLockedRef.current = false;
    jesterEffectRef.current = {
      kind: "first-zero",
      percent: 0,
      firstUsed: false,
    };
    phantomKindHitsRef.current = {};
    phantomBloodmoonKindsRef.current.clear();
    phantomHealthCapRef.current = 3;
    phantomLordRef.current = false;
    phantomLordNegationStreakRef.current = 0;
    setPhantomHealthCap(3);
    setPhantomLord(false);
    smokeSlowRemainingRef.current = 0;
    smokeCooldownUntilRef.current = restoring ? now + 20000 : 0;
    clockworkMoveCountRef.current = 0;
    clockworkSlowRemainingRef.current = 0;
    clockworkCooldownRemainingRef.current = restoring ? 5000 : 0;
    clockworkElapsedMsRef.current = 0;
    pickpocketPassedCountRef.current = 0;
    pickpocketUsedWaveRef.current = restoring ? restoredWave : 0;
    switchLaneChangesRef.current = 0;
    flickerUsedWaveRef.current = restoring ? restoredWave : 0;
    flareLaneRef.current = null;
    flareActiveUntilRef.current = 0;
    flareCooldownUntilRef.current = restoring ? now + 30000 : 0;
    vialAllegianceUntilRef.current = 0;
    vialUsedRef.current = restoring;
    vialCooldownUntilRef.current = restoring
      ? now + VIAL_ENDLESS_COOLDOWN_MS
      : 0;
    mirageUsedWaveRef.current = restoring ? restoredWave : 0;
    obstacleFreezeUntilRef.current = 0;
    lanternCooldownUntilRef.current = restoring ? now + 10000 : 0;
    scoutInputWindowUntilRef.current = 0;
    scoutSnowflakeHealReadyRef.current = false;
    scoutCooldownUntilRef.current = restoring ? now + 50000 : 0;
    dragChainRef.current = null;
    dragUsedWaveRef.current = restoring ? restoredWave : 0;
    nomadSurvivalUsedRef.current = restoring;
    tinkerInspirationRef.current = 0;
    tinkerClickedSpikeIdsRef.current.clear();
    rangerCooldownUntilRef.current = restoring ? now + 30000 : 0;
    brokerFundsRef.current = { gems: 0, coins: 0, melons: 0 };
    prospectorWarningRef.current = [];
    scribeSpawnCountsRef.current = {};
    weaverSnowflakeCountRef.current = 0;
    weaverJacketRef.current = false;
    weaverHealWaveRef.current = 0;
    weaverHealedAmountRef.current = 0;
    harvesterCountsRef.current = { gems: 0, coins: 0, melons: 0 };
    harvesterCooldownUntilRef.current = 0;
    // Muse's challenge result is not persisted yet, so a restored run must
    // offer the challenge again instead of leaving E permanently unusable.
    museChallengeUsedRef.current = false;
    museMixStartedAtRef.current = 0;
    museMixUntilRef.current = 0;
    museMixCooldownUntilRef.current = 0;
    museMixHealPulsesRef.current = 0;
    const abilitySeed = `${userIdRef.current ?? "guest"}:${now}`;
    wildcardStateRef.current = createWildcardState(abilitySeed);
    wildcardIgnoredHitsRef.current = 0;
    wildcardPermanentEffectRef.current = null;
    gambitPermanentDamageMultiplierRef.current = 1;
    gambitPermanentScoreMultiplierRef.current = 1;
    gambitMaxHeartsRef.current = null;
    gambitRevivesRef.current = 0;
    gambitStateRef.current = createGambitState(abilitySeed);
    onlineGambitBusyRef.current = false;
    gambitRewardSchedulesRef.current = [];
    gambitPendingDrawWaveRef.current = 0;
    gambitDiscardRequiredRef.current = 0;
    gambitInvincibleThroughWaveRef.current = 0;
    const freshEchoProgress: EchoQuestProgress = {
      highestWaveReached: 0,
      totalHeartsHealed: 0,
      totalDamageTaken: 0,
      allTrickstersUnlocked: false,
      wavesCompletedAfterUnlockingAllTricksters: 0,
      ideaCompletedByGameRule: false,
      allCharactersUnlocked: false,
    };
    echoProgressRef.current = freshEchoProgress;
    echoQuestStateRef.current = createEchoQuestState();
    const freshEchoKnowing = createEchoKnowingState();
    echoKnowingStateRef.current = freshEchoKnowing;
    echoTrackedHeartsRef.current = state.current.hearts;
    echoHeartTrackingActiveRef.current = false;
    const freshHexState = createHexState();
    hexStateRef.current = freshHexState;
    hexVoidCutStateRef.current = createHexVoidCutState();
    hexVoidCollectedRef.current = 0;
    hexChakramCooldownUntilRef.current = 0;
    if (hexThroneTimerRef.current) {
      clearTimeout(hexThroneTimerRef.current);
      hexThroneTimerRef.current = null;
    }
    const freshHeatfeast = createHeatfeastState();
    heatfeastStateRef.current = freshHeatfeast;
    heatfeastConsumeBusyRef.current = false;
    cometRemovalQueueRef.current = { wave: 0, counts: {} };
    cometRemovalReceiptsRef.current = [];
    cometRemovalBusyRef.current = false;
    mirageInvasionRef.current = null;
    mirageDamageBusyRef.current = false;
    mirageActionBusyRef.current = false;
    setAbilityChoice(null);
    setTonicIngredients(0);
    setTonicPotion(0);
    setOracleProphecies([]);
    setOracleCompleted(0);
    setPulseGame(null);
    setMuseGame(null);
    setMuseReward(null);
    setMimicSelectedAbilities([]);
    setScribeHazard(null);
    setProspectorWarnings([]);
    setWildcardCard(null);
    setWildcardEffect(null);
    setGambitState(gambitStateRef.current);
    setGambitPanelOpen(false);
    setGambitSelectedCards([]);
    setGambitRunReward(null);
    setGambitMaxHeartsOverride(null);
    setEchoQuestState(echoQuestStateRef.current);
    setEchoSelectedAbilities([]);
    setEchoProgress(freshEchoProgress);
    setEchoKnowingState(freshEchoKnowing);
    setEchoChargePercent(0);
    setHexState(freshHexState);
    setHexVoid(null);
    setHeatfeastState(freshHeatfeast);
    setMirageInvasion(null);
    setVersusOpponentMirageUntil(0);
    setWaveForecast([]);
    setWaveForecastCollapsed(false);
    setAbilityStateVersion((value) => value + 1);
  }, []);
  const applyGambitHandReward = useCallback(
    (
      hand: NonNullable<ReturnType<typeof evaluateGambitHand>>,
      rewardWave: number,
      recordSchedule = true,
    ) => {
      const reward = getGambitReward(hand);
      const schedule = getGambitRewardSchedule(hand, rewardWave);
      if (recordSchedule)
        gambitRewardSchedulesRef.current = [
          ...gambitRewardSchedulesRef.current,
          schedule,
        ];
      const immediate = reward.immediate;
      if (!isOnlineVersus && immediate?.setMaxHearts !== undefined) {
        gambitMaxHeartsRef.current = immediate.setMaxHearts;
        setGambitMaxHeartsOverride(immediate.setMaxHearts);
      }
      if (immediate?.healToFull) {
        const target = isOnlineVersus
          ? Math.min(
              versusServerMaxHearts ?? maxHearts,
              gambitMaxHeartsRef.current ?? maxHearts,
            )
          : (gambitMaxHeartsRef.current ?? maxHearts);
        state.current.hearts = target;
        setHearts(target);
      } else if (immediate?.setHearts !== undefined) {
        const target = isOnlineVersus
          ? Math.min(immediate.setHearts, versusServerMaxHearts ?? maxHearts)
          : immediate.setHearts;
        state.current.hearts = target;
        setHearts(target);
      }
      setGambitRunReward(schedule);
      if (schedule.invincibilityWindow)
        gambitInvincibleThroughWaveRef.current = Math.max(
          gambitInvincibleThroughWaveRef.current,
          schedule.invincibilityWindow.throughWave,
        );
      if (!isOnlineVersus && reward.permanent?.setMaxHearts !== undefined) {
        gambitMaxHeartsRef.current = reward.permanent.setMaxHearts;
        setGambitMaxHeartsOverride(reward.permanent.setMaxHearts);
      }
      if (reward.permanent?.damageMultiplier !== undefined)
        gambitPermanentDamageMultiplierRef.current = Math.min(
          gambitPermanentDamageMultiplierRef.current,
          reward.permanent.damageMultiplier,
        );
      if (reward.permanent?.scoreMultiplier !== undefined)
        gambitPermanentScoreMultiplierRef.current = Math.max(
          gambitPermanentScoreMultiplierRef.current,
          reward.permanent.scoreMultiplier,
        );
      if (reward.permanent?.revivesAtFullHealth !== undefined)
        gambitRevivesRef.current = Math.max(
          gambitRevivesRef.current,
          reward.permanent.revivesAtFullHealth,
        );
      if (isBotPractice && reward.versus) {
        const coins = resolveGambitVersusCoins(
          hand,
          versusPointsRef.current,
          botAttackPointsRef.current,
        );
        versusPointsRef.current = coins.selfCoins;
        botAttackPointsRef.current = coins.opponentCoins;
        setVersusPoints(coins.selfCoins);
        if (coins.stolenCoins > 0 || coins.doubledCoins > 0)
          showAbilityNotice(
            `COUNTING CARDS · +${coins.stolenCoins.toFixed(2)} STOLEN · +${coins.doubledCoins.toFixed(2)} DOUBLED`,
            1800,
          );
      }
      setAbilityStateVersion((value) => value + 1);
      showAbilityNotice(`COUNTING CARDS · ${reward.label}`, 2200);
    },
    [
      isBotPractice,
      isOnlineVersus,
      maxHearts,
      showAbilityNotice,
      versusServerMaxHearts,
    ],
  );
  const applyOnlineGambitPayload = useCallback(
    (payload: OnlineGambitPayload, applyFreshReward = false) => {
      const hand = Array.isArray(payload.hand)
        ? payload.hand.filter(
            (card): card is StandardCard =>
              Boolean(card) &&
              typeof card.id === "string" &&
              ["clubs", "diamonds", "hearts", "spades"].includes(card.suit) &&
              [
                "2",
                "3",
                "4",
                "5",
                "6",
                "7",
                "8",
                "9",
                "10",
                "J",
                "Q",
                "K",
                "A",
              ].includes(card.rank),
          )
        : [];
      const nextState: GambitState = {
        seed: "server-owned",
        cycle: Math.max(0, Math.floor(Number(payload.deck_cycle) || 0)),
        drawPile: [],
        discardPile: [],
        hand,
      };
      gambitStateRef.current = nextState;
      setGambitState(nextState);
      const schedules = (payload.reward_history ?? []).flatMap((entry) => {
        const rewardHand = asGambitHand(entry.hand);
        const rewardWave = Math.max(1, Math.floor(Number(entry.wave) || 0));
        return rewardHand && rewardWave > 0
          ? [getGambitRewardSchedule(rewardHand, rewardWave)]
          : [];
      });
      gambitRewardSchedulesRef.current = schedules;
      setGambitRunReward(schedules.at(-1) ?? null);
      const selfCoins = Number(payload.self_coins);
      if (Number.isFinite(selfCoins))
        applyAuthoritativeVersusPoints(Math.max(0, selfCoins));
      const rewardHand = asGambitHand(payload.reward_hand);
      const rewardWave = Math.max(
        1,
        Math.floor(Number(payload.reward_wave) || 0),
      );
      if (applyFreshReward && payload.reward_applied && rewardHand)
        applyGambitHandReward(rewardHand, rewardWave, false);
      setAbilityStateVersion((value) => value + 1);
    },
    [applyAuthoritativeVersusPoints, applyGambitHandReward],
  );
  const drawOnlineGambitWave = useCallback(
    async (targetWave: number) => {
      const matchId = versusMatchRef.current;
      if (!matchId || onlineGambitBusyRef.current) return;
      onlineGambitBusyRef.current = true;
      setPaused(true);
      try {
        const { data, error } = await supabase.rpc("draw_1v1_gambit_wave", {
          p_match_id: matchId,
          p_wave: targetWave,
        });
        if (versusMatchRef.current !== matchId) return;
        if (error) {
          setVersusResult(error.message);
          setPaused(false);
          return;
        }
        const payload = (data ?? {}) as OnlineGambitPayload;
        applyOnlineGambitPayload(payload, true);
        const required = Math.max(
          0,
          Math.floor(Number(payload.discard_required) || 0),
        );
        if (required > 0) {
          gambitPendingDrawWaveRef.current = targetWave;
          gambitDiscardRequiredRef.current = required;
          setGambitSelectedCards([]);
          setGambitPanelOpen(true);
          showAbilityNotice(
            `COUNTING CARDS · DISCARD ${required} TO DRAW`,
            1800,
          );
        } else {
          gambitPendingDrawWaveRef.current = 0;
          gambitDiscardRequiredRef.current = 0;
          setPaused(false);
        }
      } catch {
        if (versusMatchRef.current === matchId) {
          setVersusResult("COUNTING CARDS DATABASE SETUP IS MISSING");
          setPaused(false);
        }
      } finally {
        onlineGambitBusyRef.current = false;
      }
    },
    [applyOnlineGambitPayload, showAbilityNotice],
  );
  const announceWave = useCallback(
    (
      number: number,
      applyCharacterEffects = true,
      characterOverride?: string,
      mapOverride?: MapId,
      versusRunOverride?: boolean,
      scribeHazardOverride?: Kind | null,
    ) => {
      const announcedCharacter = characterOverride ?? activeCharacter;
      const announcedAbility =
        CHARACTER_ABILITIES[announcedCharacter as CharacterKey] ??
        CHARACTER_ABILITIES.runner_ace;

      scribeSpawnCountsRef.current = {};
      const forecastMapId = mapOverride ?? activeMapId;
      const forecastVersusRun = versusRunOverride ?? isVersusRun;
      const sameHazardLimit = MAX_SAME_HAZARD_STREAK;
      const plannedKinds = buildWaveHazardPlan(
        forecastMapId,
        forecastVersusRun,
        sameHazardLimit,
        ambientHazardStreakRef.current,
        Math.random,
        announcedCharacter === "misc_scribe"
          ? (scribeHazardOverride ?? scribeHazard)
          : null,
        announcedCharacter === "misc_scribe"
          ? getScribeHazardCap(number)
          : Number.POSITIVE_INFINITY,
      );
      waveSpawnPlanRef.current = {
        wave: number,
        kinds: plannedKinds,
        cursor: 0,
      };
      if (applyCharacterEffects && announcedCharacter === "trickster_phantom") {
        const isLord = phantomLordRef.current;
        const isBloodmoon = number % 5 === 0;
        const isLordsdown = !isLord && number % 10 === 0;
        if (isBloodmoon) {
          const availableKinds = [...PHANTOM_BLOODMOON_HAZARDS];
          for (let index = availableKinds.length - 1; index > 0; index -= 1) {
            const swapIndex = Math.floor(Math.random() * (index + 1));
            [availableKinds[index], availableKinds[swapIndex]] = [
              availableKinds[swapIndex],
              availableKinds[index],
            ];
          }
          phantomBloodmoonKindsRef.current = new Set(
            availableKinds.slice(0, 2),
          );
        } else {
          phantomBloodmoonKindsRef.current.clear();
        }
        const nextCap = isLord ? 6 : isBloodmoon ? 10 : 3;
        phantomHealthCapRef.current = nextCap;
        setPhantomHealthCap(nextCap);
        if (isLordsdown) {
          state.current.hearts = 10;
          setHearts(10);
        } else if (state.current.hearts > nextCap) {
          state.current.hearts = nextCap;
          setHearts(nextCap);
        }
      }
      const canForecast =
        announcedCharacter === "runner_horizon" || overhaulRef.current?.borrowed.includes("runner_horizon") ||
        announcedCharacter === "medic_oracle" ||
        (announcedCharacter === "runner_zenith" && number >= 7);
      if (canForecast) {
        const carriedNatural = itemsSnapshotRef.current.filter(
          (item) => isHazardKind(item.kind) && !item.attackToken,
        );
        const carriedPurchased = itemsSnapshotRef.current.filter(
          (item) => isHazardKind(item.kind) && Boolean(item.attackToken),
        );
        const queuedPurchased = new Map<string, Kind>();
        deferredAttackGroupsRef.current
          .flat()
          .forEach((item) =>
            queuedPurchased.set(
              item.attackToken ?? `local:${item.id}`,
              item.kind,
            ),
          );
        incomingAttacksRef.current.forEach((attack) =>
          queuedPurchased.set(attack.id, attack.kind),
        );
        const section = (label: string, kinds: Kind[]) =>
          kinds.length > 0
            ? [`${label} · ${kinds.length}`, ...countKinds(kinds)]
            : [`${label} · NONE`];
        const naturalPreview = plannedKinds.slice(0, HORIZON_PREVIEW_SIZE);
        setWaveForecast([
          `WAVE ${number} · EXACT NEXT ${naturalPreview.length}`,
          ...section("NEXT NATURAL HAZARDS", naturalPreview),
          ...section(
            "CARRIED NATURAL HAZARDS",
            carriedNatural.map((item) => item.kind),
          ),
          ...section(
            "CARRIED RIVAL HAZARDS",
            carriedPurchased.map((item) => item.kind),
          ),
          ...section(
            "QUEUED RIVAL HAZARDS",
            Array.from(queuedPurchased.values()),
          ),
        ]);
      } else {
        setWaveForecast([]);
      }
      if (
        applyCharacterEffects &&
        number === 1 &&
        announcedCharacter === "trickster_jester"
      ) {
        const rolled = generateJesterWaveEffect(
          `${versusMatchRef.current ?? "solo"}:${userIdRef.current ?? "guest"}`,
          number,
        );
        jesterEffectRef.current = {
          kind:
            rolled.kind === "first-hit-zero"
              ? "first-zero"
              : rolled.kind === "half-damage"
                ? "half"
                : rolled.kind === "barrel-immunity"
                  ? "barrel-zero"
                  : rolled.kind === "score-and-speed"
                    ? "neutral"
                    : rolled.kind === "first-hit-double"
                      ? "first-double"
                      : rolled.kind === "fifty-percent-more-damage"
                        ? "more"
                        : "barrel-double",
          percent: rolled.kind === "score-and-speed" ? rolled.percent / 100 : 0,
          firstUsed: false,
        };
        showAbilityNotice(
          `JESTER ROLL · ${rolled.kind.replaceAll("-", " ").toUpperCase()}${rolled.kind === "score-and-speed" ? ` ${rolled.percent}%` : ""}`,
          1500,
        );
      }
      if (applyCharacterEffects && announcedCharacter === "trickster_gambit") {
        if (isOnlineVersus && versusMatchRef.current) {
          void drawOnlineGambitWave(number);
        } else {
          const draw = drawGambitWave(gambitStateRef.current);
          if (!draw.ok) {
            gambitPendingDrawWaveRef.current = number;
            gambitDiscardRequiredRef.current = draw.discardRequired;
            setGambitSelectedCards([]);
            setGambitPanelOpen(true);
            setPaused(true);
            showAbilityNotice(
              `COUNTING CARDS · DISCARD ${draw.discardRequired} TO DRAW`,
              1800,
            );
          } else {
            gambitStateRef.current = draw.state;
            setGambitState(draw.state);
            const hand = evaluateGambitHand(draw.state.hand);
            if (hand) applyGambitHandReward(hand, number);
          }
        }
      }
      void audioEngine.playSfx("wave");
      setWaveMessage(`WAVE ${number}`);
      setWavePause(true);
      if (waveAnnouncementTimerRef.current)
        clearTimeout(waveAnnouncementTimerRef.current);
      waveAnnouncementTimerRef.current = setTimeout(() => {
        setWaveMessage("");
        setWavePause(false);
        if (applyCharacterEffects && number === 1)
          showAbilityNotice(`${announcedAbility.name} · ACTIVE`, 1400);
        if (applyCharacterEffects && announcedCharacter === "runner_ace")
          showAbilityNotice("MOMENTUM · SCORE ×1.10", 1400);
        if (applyCharacterEffects && announcedCharacter === "runner_pacer") {
          pacerRushRemainingRef.current = 15000;
          showAbilityNotice(
            "WAVE RUSH · SPEED ×3 + SCORE ×5 = ×15 FOR 15 SECONDS",
            1800,
          );
        }
        if (oracleShieldWaveRef.current === number) {
          oracleShieldWaveRef.current = 0;
          grantInvincibility(10000);
          showAbilityNotice("MERGED NO-HIT REWARD · 10 SECOND SHIELD", 1500);
        }
        if (hasCharacterAbility("trickster_wildcard")) {
          const initialState =
            wildcardStateRef.current ??
            createWildcardState(
              `${versusMatchRef.current ?? "solo"}:${userIdRef.current ?? "guest"}`,
            );
          const draw = drawWildcard(initialState);
          wildcardStateRef.current = draw.state;
          wildcardPermanentEffectRef.current = draw.permanentEffect;
          const permanent = draw.permanentEffect;
          const combinedEffect: WildcardRoundEffect = {
            scoreMultiplier:
              draw.roundEffect.scoreMultiplier *
              (permanent?.scoreMultiplier ?? 1),
            damageMultiplier:
              draw.roundEffect.damageMultiplier *
              (permanent?.damageMultiplier ?? 1),
            ignoredHits:
              draw.roundEffect.ignoredHits + (permanent?.ignoredHits ?? 0),
            label: permanent
              ? `${draw.roundEffect.label} · ACE + JOKER PERMANENT`
              : draw.roundEffect.label,
          };
          wildcardIgnoredHitsRef.current = combinedEffect.ignoredHits;
          setWildcardCard(draw.card);
          setWildcardEffect(combinedEffect);
          setAbilityStateVersion((value) => value + 1);
          if (applyCharacterEffects)
            showAbilityNotice(`LUCKY DRAW · ${combinedEffect.label}`, 1900);
        }
        if (announcedCharacter === "trickster_phantom") {
          const isLord = phantomLordRef.current;
          const isNight = !isLord && number % 2 === 0;
          const isBloodmoon = number % 5 === 0;
          const isLordsdown = !isLord && number % 10 === 0;
          if (isNight) grantInvincibility(5000);
          if (isLordsdown)
            showAbilityNotice(
              "LORDSDOWN · 10 HP · NIGHT + BLOODMOON · 5 SECOND SHIELD",
              2200,
            );
          else if (isBloodmoon)
            showAbilityNotice(
              `BLOODMOON · ${Array.from(phantomBloodmoonKindsRef.current)
                .map((kind) => kind.toUpperCase())
                .join(" + ")} HEAL 2 HP · SNOWFLAKES HEAL 1 HP`,
              2200,
            );
          else if (isNight)
            showAbilityNotice(
              "NIGHT WAVE · SPEED ×1.5 · SCORE ×2 · SNOWFLAKE IMMUNITY · 5 SECOND SHIELD",
              2000,
            );
          else if (isLord)
            showAbilityNotice(
              "LORD · MAX 6 HP · 50% HIT NEGATION · EVISCERATE READY",
              1800,
            );
        }
        waveAnnouncementTimerRef.current = null;
      }, 1250);
    },
    [
      activeCharacter,
      activeMapId,
      applyGambitHandReward,
      drawOnlineGambitWave,
      grantInvincibility,
      hasCharacterAbility,
      isOnlineVersus,
      isVersusRun,
      scribeHazard,
      showAbilityNotice,
    ],
  );
  const reset = useCallback(
    async (trackProgression = true, mapOverride?: MapId) => {
      if (
        trackProgression &&
        shouldBlockNonVersusStart({
          storedSession: readActiveVersusSession(),
          reconnecting: versusReconnectPendingRef.current,
        })
      ) {
        setSettingsOpen(false);
        setAdminOpen(false);
        setShopOpen(false);
        setInventoryOpen(false);
        setLeaderboardOpen(false);
        setMainView("versus");
        setPlayScope("single");
        setVersusPhase("ready");
        setVersusResult("RESTORING YOUR ACTIVE 1V1");
        return;
      }
      const resetIntent = progressionResetIntentRef.current + 1;
      progressionResetIntentRef.current = resetIntent;
      setRunCharacterOverride(null);
      if (trackProgression && progressionAwardPromiseRef.current)
        await progressionAwardPromiseRef.current;
      if (resetIntent !== progressionResetIntentRef.current) return;
      await endMasterySession();
      if (resetIntent !== progressionResetIntentRef.current) return;
      if (trackProgression && userIdRef.current) {
        const startingUserId = userIdRef.current;
        const pendingStart = startProgressionRun();
        const runId = await pendingStart;
        if (
          resetIntent !== progressionResetIntentRef.current ||
          startingUserId !== userIdRef.current ||
          (runId !== null && progressionRunIdRef.current !== runId)
        )
          return;
        if (!runId) {
          showAbilityNotice(
            "ACCOUNT PROGRESS CONNECTION ERROR · TRY AGAIN",
            1800,
          );
          return;
        }
      } else {
        progressionStartIntentRef.current += 1;
        progressionRunIdRef.current = null;
        progressionAwardedRunIdRef.current = null;
      }
      const runMapId = mapOverride ?? activeMapId;
      const nextRunIsTestMode = trackProgression && adminTestModeActive;
      runIsTestModeRef.current = nextRunIsTestMode;
      setRunIsTestMode(nextRunIsTestMode);
      const runMapRules = getMapRules(runMapId);
      const candidateCharacter = trackProgression && mapOverride === undefined && mode === "normal" && masteries.randomizer
        ? ownedCharacterKeys[Math.floor(Math.random()*ownedCharacterKeys.length)] ?? "runner_ace"
        : availableCharacter;
      const candidateClass = getCharacterClassKey(candidateCharacter);
      const candidateBlockedByMode =
        endlessCharacter(mode, candidateCharacter) !== candidateCharacter;
      const runCharacter = candidateBlockedByMode
        ? "runner_ace"
        : ((!nextRunIsTestMode || runMapId === "terminal"
            ? runMapRules.forcedCharacterId
            : null) ??
          (nextRunIsTestMode ||
          isCharacterClassAllowed(runMapId, candidateClass)
            ? candidateCharacter
            : "runner_ace"));
      const runClass = getCharacterClassKey(runCharacter);
      if (trackProgression && userIdRef.current && progressionRunIdRef.current) {
        if (candidateCharacter !== availableCharacter) {
          const uid=userIdRef.current;
          const {error}=await supabase.rpc("set_loadout",{p_slot:"character",p_item:runCharacter});
          if(uid!==userIdRef.current||resetIntent!==progressionResetIntentRef.current)return;
          if(error){showAbilityNotice("RANDOM CHARACTER COULD NOT BE EQUIPPED · TRY AGAIN",1400);return;}
          setSelectedCharacter(runCharacter);
          await refreshMasteries();
          if(uid!==userIdRef.current||resetIntent!==progressionResetIntentRef.current)return;
        }
        const uid=userIdRef.current,runId=progressionRunIdRef.current;
        const {error:bindError}=await supabase.rpc("bind_six_class_run_v1",{p_run_id:runId,p_mode:mode,p_character_key:runCharacter});
        if(uid!==userIdRef.current||resetIntent!==progressionResetIntentRef.current||runId!==progressionRunIdRef.current)return;
        if(bindError){showAbilityNotice("CHARACTER SAVE COULD NOT START · RETRY",1800);return;}
        if(!nextRunIsTestMode){
          const sessionId=await beginMasterySession(runId,"endless",runCharacter);
          if(!sessionId){showAbilityNotice("QUEST SAVE COULD NOT START · RETRY",1800);return;}
        }
        if(resetIntent!==progressionResetIntentRef.current)return;
      }
      salveUsesRef.current=0;
      flairPostHitUntilRef.current=0;
      strideFocusUntilRef.current=0;strideFocusCooldownRef.current=0;
      const runBaseStartingHearts = getCharacterStartingHearts(
        runCharacter,
        runClass,
      );
      const runMapHealth = applyMapHealthModifiers(
        runMapId,
        runBaseStartingHearts,
        getCharacterMaxHearts(runCharacter, runClass),
      );
      const runStartingHearts = mode === "normal" ? runMapHealth.startingHp : mode === "hard" ? HARD_STARTING_HEARTS : 1;
      const runCenterLane = Math.floor(runMapRules.laneCount / 2);
      resetVersusClientSync();
      incomingAttacksRef.current = [];
      spawnedAttackIdsRef.current.clear();
      queuedAttackTokenIdsRef.current.clear();
      deferredAttackGroupsRef.current = [];
      setDeferredAttackGroups([]);
      ambientHazardStreakRef.current = { kind: null, count: 0 };
      setLane(runCenterLane);
      state.current.lane = runCenterLane;
      itemsSnapshotRef.current = [];
      setItems([]);
      setScore(0);
      waveProgressRef.current = 0;
      setWaveProgress(0);
      setHearts(runStartingHearts);
      masteryHeartsRef.current=runStartingHearts;
      setWave(1);
      terminalSwordRef.current = { durability: 4, cooldownUntil: 0 };
      terminalFacingRef.current = 0;
      terminalServerFacingRef.current = 0;
      terminalFacingIntentRef.current = 0;
      setTerminalFacing(0);
      terminalRivalSwordRef.current = { durability: 4, cooldownUntil: 0 };
      terminalDamageSeenRef.current = 0;
      terminalWrapWaveRef.current = 0;
      terminalConsumedRef.current.clear();
      terminalSharedAttacksRef.current = [];
      terminalCourseRef.current = {
        wave: 1,
        startsAt: Date.now(),
        items: createTerminalCourse(versusMatchRef.current ?? "practice", 1),
      };
      setTerminalSwordVersion((value) => value + 1);
      vortexSeenRef.current.clear();
      vortexGravityRef.current = { blockedDirection: 0, until: 0 };
      meadowBonusLaneRef.current = Math.floor(
        Math.random() * runMapRules.laneCount,
      );
      setMeadowBonusLane(meadowBonusLaneRef.current);
      setOver(false);
      setVersusSelfEliminated(false);
      versusSelfEliminatedRef.current = false;
      setVersusSelfMushrooms(0);
      setVersusOpponentMushrooms(0);
      pitchKatanaRef.current = createPitchKatanaState();
      setPitchKatanaVersion((value) => value + 1);
      volcanoStationaryMsRef.current = 0;
      const nextConveyor = createFactoryConveyorState();
      factoryConveyorRef.current = nextConveyor;
      setFactoryConveyor(nextConveyor);
      setPaused(false);
      setPauseMenuOpen(false);
      setInvincible(false);
      clearFreezeEffect();
      setAbilityNotice("");
      invincibleUntilRef.current = 0;
      if (invincibilityTimerRef.current) {
        clearTimeout(invincibilityTimerRef.current);
        invincibilityTimerRef.current = null;
      }
      if (abilityNoticeTimerRef.current) {
        clearTimeout(abilityNoticeTimerRef.current);
        abilityNoticeTimerRef.current = null;
      }
      if (waveAnnouncementTimerRef.current) {
        clearTimeout(waveAnnouncementTimerRef.current);
        waveAnnouncementTimerRef.current = null;
      }
      resetCharacterAbilityState();
      overhaulRef.current?.close();
      overhaulRef.current=new OverhaulRuntime({key:runCharacter,owned:ownedCharacterKeys,online:mapOverride!==undefined&&isOnlineVersus,laneCount:runMapRules.laneCount,map:runMapId,opponentKey:versusOpponentCharacter||undefined,legalKeys:OVERHAUL_CHARACTERS.filter(c=>isCharacterClassAllowed(runMapId,c.classKey)).map(c=>c.key)});
      overhaulRef.current.synchronize(runStartingHearts,mode === "normal" ? runMapHealth.maxHp : runStartingHearts,runCenterLane);
      overhaulRewardRef.current={gems:0,stardust:0};overhaulNextWaveRef.current=null;setOverhaulChallenge(null);

      recordMastery({type:"run-start"});
      if (runCharacter === "trickster_echo") {
        const progress = {
          ...echoProgressRef.current,
          allTrickstersUnlocked: CLASS_CHARACTERS.trickster.every((character) =>
            canUseCharacter(character.key),
          ),
          allCharactersUnlocked: CHARACTER_ROSTER.every((character) =>
            canUseCharacter(character.key),
          ),
        };
        echoProgressRef.current = progress;
        setEchoProgress(progress);
      }
      botAttackPointsRef.current = 0;
      botScoreRef.current = 0;
      botScoreCarryRef.current = 0;
      practiceBotNextWaveHeartsRef.current = null;
      playerAttacksAgainstBotRef.current = [];
      turnLockedRef.current = false;
      if (delayedMoveTimerRef.current) {
        clearTimeout(delayedMoveTimerRef.current);
        delayedMoveTimerRef.current = null;
      }
      damageLockedRef.current = false;
      setRunning(true);
      last.current = 0;
      void audioEngine.start(soundtrack);
      announceWave(1, true, runCharacter, runMapId, mapOverride !== undefined);
      overhaulApplyEffectsRef.current();
      if (runCharacter === "medic_oracle") {
        setPaused(true);
        setAbilityChoice({ kind: "oracle-prophecy" });
      }
    },
    [
      activeMapId,
      adminTestModeActive,
      announceWave,
      availableCharacter,
      isOnlineVersus,
      versusOpponentCharacter,
      setScore,
      canUseCharacter,
      clearFreezeEffect,
      mode,
      resetCharacterAbilityState,
      resetVersusClientSync,
      showAbilityNotice,
      soundtrack,
      startProgressionRun,
      beginMasterySession,
      endMasterySession,
      refreshMasteries,
      masteries.randomizer,
      ownedCharacterKeys,
      recordMastery,
    ],
  );
  const resetGameToMenu = () => {
    void endMasterySession();
    setRunCharacterOverride(null);
    cancelPendingProgressionStart();
    progressionStartIntentRef.current += 1;
    progressionRunIdRef.current = null;
    progressionAwardedRunIdRef.current = null;
    resetVersusClientSync();
    incomingAttacksRef.current = [];
    spawnedAttackIdsRef.current.clear();
    queuedAttackTokenIdsRef.current.clear();
    deferredAttackGroupsRef.current = [];
    setDeferredAttackGroups([]);
    runIsTestModeRef.current = false;
    setRunIsTestMode(false);
    setRunning(false);

    setPaused(false);
    setPauseMenuOpen(false);
    setOver(false);
    itemsSnapshotRef.current = [];
    setItems([]);
    setLane(activeCenterLane);
    state.current.lane = activeCenterLane;
    setScore(0);
    waveProgressRef.current = 0;
    setWaveProgress(0);
    setWave(1);
    setHearts(startingHearts);
    setVersusSelfEliminated(false);
    versusSelfEliminatedRef.current = false;
    setVersusSelfMushrooms(0);
    setVersusOpponentMushrooms(0);
    pitchKatanaRef.current = createPitchKatanaState();
    setPitchKatanaVersion((value) => value + 1);
    volcanoStationaryMsRef.current = 0;
    setInvincible(false);
    clearFreezeEffect();
    setAbilityNotice("");
    invincibleUntilRef.current = 0;
    if (invincibilityTimerRef.current) {
      clearTimeout(invincibilityTimerRef.current);
      invincibilityTimerRef.current = null;
    }
    if (abilityNoticeTimerRef.current) {
      clearTimeout(abilityNoticeTimerRef.current);
      abilityNoticeTimerRef.current = null;
    }
    if (waveAnnouncementTimerRef.current) {
      clearTimeout(waveAnnouncementTimerRef.current);
      waveAnnouncementTimerRef.current = null;
    }
    resetCharacterAbilityState();
    botAttackPointsRef.current = 0;
    botScoreRef.current = 0;
    botScoreCarryRef.current = 0;
    practiceBotMaxHeartsRef.current = BOT_MAX_HEARTS;
    practiceBotNextWaveHeartsRef.current = null;
    playerAttacksAgainstBotRef.current = [];
    turnLockedRef.current = false;
    if (delayedMoveTimerRef.current) {
      clearTimeout(delayedMoveTimerRef.current);
      delayedMoveTimerRef.current = null;
    }
    damageLockedRef.current = false;
    if (playScope === "practice") {
      setPlayScope("single");
      setVersusPhase("idle");
      setVersusPoints(0);
      versusPointsRef.current = 0;
      setVersusOpponent("WAITING…");
      setVersusOpponentHearts(BOT_MAX_HEARTS);
      setVersusOpponentScore(0);
      setVersusResult("");
      setVersusIntermissionReady(false);
    }
  };
  const settleBrokerAtRunEnd = useCallback(() => {
    if (!hasCharacterAbility("misc_broker")) return;
    const funds = brokerFundsRef.current;
    if (funds.gems <= 0 && funds.coins <= 0 && funds.melons <= 0) return;

    // Ranked/online balances are owned by the server. Online pickups settle
    // directly as they are collected, so a stale client fund must never be
    // added to (and then overwritten by) the authoritative balance.
    if (isOnlineVersus) {
      brokerFundsRef.current = { gems: 0, coins: 0, melons: 0 };
      setAbilityStateVersion((value) => value + 1);
      return;
    }

    const settled = settleBrokerFundsOnDeath(funds, {
      gems: gemsRef.current,
      attackPoints: versusPointsRef.current,
      score: scoreRef.current,
    });
    brokerFundsRef.current = settled.funds;
    const nextGems = runIsTestModeRef.current
      ? gemsRef.current
      : settled.totals.gems;
    gemsRef.current = nextGems;
    versusPointsRef.current = settled.totals.attackPoints;
    scoreRef.current = settled.totals.score;
    setGems(nextGems);
    setVersusPoints(settled.totals.attackPoints);
    setScore(settled.totals.score);
    setAbilityStateVersion((value) => value + 1);
    showAbilityNotice(
      `BROKER SETTLED · +${settled.payout.gems.toFixed(2)} ${runIsTestModeRef.current ? "TEST GEMS" : "GEMS"} · +${settled.payout.attackPoints.toFixed(2)} COINS · +${Math.floor(settled.payout.score).toLocaleString()} SCORE`,
      1900,
    );
  }, [hasCharacterAbility, isOnlineVersus, setScore, showAbilityNotice]);
  const applyCharacterSelfDamage = useCallback(
    (damage: number, notice: string) => {
      const safeDamage = Math.max(0, damage);
      if (safeDamage > 0) resetRunGemStreak();
      const nextHearts = Math.max(0, state.current.hearts - safeDamage);
      state.current.hearts = nextHearts;
      setHearts(nextHearts);
      void audioEngine.playSfx("hit");
      setFlash(
        safeDamage <= 0.5
          ? "life-half"
          : safeDamage >= 2
            ? "life-two"
            : "life-lost",
      );
      showAbilityNotice(notice, 1100);
      setTimeout(() => {
        setFlash((current) =>
          current === "life-half" ||
          current === "life-two" ||
          current === "life-lost"
            ? ""
            : current,
        );
      }, 480);
      if(nextHearts<=0&&overhaulRef.current?.death("other")){
        state.current.hearts=0.5;setHearts(0.5);overhaulApplyEffectsRef.current();return false;
      }
      if (nextHearts > 0) return false;
      settleBrokerAtRunEnd();
      setRunning(false);
      setPaused(false);
      setPauseMenuOpen(false);
      setOver(true);
      if (isBotPractice) {
        setVersusResult("PRACTICE DEFEAT");
        setVersusPhase("finished");
        setVersusIntermissionReady(false);
      } else if (isOnlineVersus) {
        setVersusSelfEliminated(true);
        versusSelfEliminatedRef.current = true;
        setVersusPhase("eliminated");
        setVersusIntermissionReady(false);
        setVersusResult("RUN COMPLETE · RIVAL STILL RUNNING");
      } else if (guest) {
        gemsRef.current = 0;
        setGems(0);
      } else if (!runIsTestModeRef.current) {
        const best = Math.max(highScoreRef.current, scoreRef.current);
        highScoreRef.current = best;
        setHighScore(best);
      }
      return true;
    },
    [
      guest,
      isBotPractice,
      isOnlineVersus,
      playScope,
      resetRunGemStreak,
      settleBrokerAtRunEnd,
      showAbilityNotice,
    ],
  );
  const queueOverhaulNetwork=useCallback((runtime:OverhaulRuntime,name:string,args:Record<string,unknown>)=>{
    const match=runtime.online?versusMatchRef.current:progressionRunIdRef.current,uid=userIdRef.current,generation=authSessionGenerationRef.current;
    if(!match||!uid)return Promise.resolve(true);
    const current=()=>overhaulRef.current===runtime&&(runtime.online?versusMatchRef.current:progressionRunIdRef.current)===match&&userIdRef.current===uid&&authSessionGenerationRef.current===generation;
    const task=overhaulNetworkQueueRef.current.catch(()=>false).then(async()=>{
      if(!current())return false;
      for(let attempt=0;attempt<3;attempt++){
        try{const {error}=await supabase.rpc(name,{[runtime.online?"p_match_id":"p_run_id"]:match,...args});if(!current())return false;
          if(!error)return true;
          if(error.code||!/network|fetch|connection|timeout|502|503|504/i.test(error.message))break;
        }catch{if(!current())return false;}
      }
      if(current())console.error("Character checkpoint pending after connection interruption");
      return false;
    });overhaulNetworkQueueRef.current=task;return task;
  },[showAbilityNotice]);
  const saveOverhaulCheckpoint=useCallback((runtime:OverhaulRuntime)=>{
    const checkpoint={...runtime.checkpoint(),items:itemsSnapshotRef.current.slice(-100).map(item=>({...item})),pickupNonce:versusPickupNonceRef.current,nextItemId:id.current,gemStreak:gemStreakRef.current};
    return queueOverhaulNetwork(runtime,runtime.online?"six_class_checkpoint_v1":"record_six_class_run_v1",{p_nonce:crypto.randomUUID(),p_checkpoint:checkpoint});
  },[queueOverhaulNetwork]);
  overhaulSaveRef.current=saveOverhaulCheckpoint;
  useEffect(()=>{setSoloRunView(()=>({runId:progressionRunIdRef.current,score:scoreRef.current,wave:waveRef.current,gems:gemsRef.current,checkpoint:overhaulRef.current?.checkpoint()??null}));const timer=setInterval(captureSoloRun,100);return()=>{clearInterval(timer);setSoloRunView(null);};},[]);
  useEffect(()=>{
    const runtime=overhaulRef.current,oracle=abilityChoice?.kind==="oracle-prophecy"||abilityChoice?.kind==="oracle-passive";
    const previous=overhaulLegacyPhaseRef.current;
    if(previous&&(!oracle||previous.runtime!==runtime)){void queueOverhaulNetwork(previous.runtime,"six_class_ability_v1",{p_command_id:crypto.randomUUID(),p_action:"phase-close",p_values:{id:previous.id}});overhaulLegacyPhaseRef.current=null;}
    if(oracle&&runtime?.online&&!overhaulLegacyPhaseRef.current){const id=++runtime.challengeId;overhaulLegacyPhaseRef.current={runtime,id};void queueOverhaulNetwork(runtime,"six_class_ability_v1",{p_command_id:crypto.randomUUID(),p_action:"phase-open",p_values:{id,kind:"oracle"}});}
  },[abilityChoice,queueOverhaulNetwork]);
  const sendOverhaulCommand=useCallback((runtime:OverhaulRuntime,action:string,values:Record<string,unknown>)=>queueOverhaulNetwork(runtime,"six_class_ability_v1",{p_command_id:crypto.randomUUID(),p_action:action,p_values:values}),[queueOverhaulNetwork]);
  const receiveOverhaulDeliveries=useCallback(()=>{
    const runtime=overhaulRef.current,clock=overhaulClockRef.current;if(!runtime?.online||!clock)return;
    const now=clock.serverAt+(clock.paused?0:Math.max(0,Date.now()-clock.receivedAt)),keep:OverhaulDelivery[]=[],ack:string[]=[];
    for(const event of overhaulDeliveriesRef.current){
      if(event.dueAt>now){keep.push(event);continue;}
      if(event.expiresAt<now)continue;
      if(runtime.receive(event.id,event.action,event.values,(event.expiresAt-now)/1000)&&!["pterodactyl","infinity","conic-check","cloak"].includes(event.action))ack.push(event.id);
    }
    overhaulDeliveriesRef.current=keep;
    if(ack.length)void queueOverhaulNetwork(runtime,"acknowledge_six_class_events",{p_event_ids:ack});
  },[queueOverhaulNetwork]);
  const applyOverhaulEffects=useCallback(()=>{
    const runtime=overhaulRef.current;if(!runtime)return;
    for(const effect of runtime.drain()){
      if(effect.type==="score"){scoreRef.current=Math.max(0,scoreRef.current+Math.floor(effect.amount));setScore(scoreRef.current);}
      else if(effect.type==="heal"){
        if(!healingEnabled||!runtime.modifiers().canHeal)continue;
        const before=state.current.hearts,next=Math.min(runtime.maxHp,before+getAllowedHealing(activeMapId,effect.amount));
        runtime.healed(next-before);runtime.hp=next;state.current.hearts=next;setHearts(next);
      }else if(effect.type==="health"){
        if(effect.maxHp!==undefined)runtime.maxHp=effect.maxHp;
        runtime.hp=Math.max(0,Math.min(runtime.maxHp,effect.hp));state.current.hearts=runtime.hp;setHearts(runtime.hp);if(effect.maxHp!==undefined)void saveOverhaulCheckpoint(runtime);
      }else if(effect.type==="damage")applyCharacterSelfDamage(effect.amount,effect.reason||"ABILITY DAMAGE");
      else if(effect.type==="gems"||effect.type==="stardust")overhaulRewardRef.current[effect.type]+=Math.max(0,Math.floor(effect.amount));
      else if(effect.type==="gem-streak-reset")resetRunGemStreak();
      else if(effect.type==="coins"){versusPointsRef.current+=Math.max(0,Math.floor(effect.amount));setVersusPoints(versusPointsRef.current);}
      else if(effect.type==="move"){runtime.lane=effect.lane;state.current.lane=effect.lane;setLane(effect.lane);}
      else if(effect.type==="notice")showAbilityNotice(effect.text,1800);
      else if(effect.type==="music"){
        if(effect.track==="phoenix"){if(musicVolume>0){audioEngine.pause();setPhoenixClip(true);}}else audioEngine.setTrack(effect.track==="normal"?soundtrack:"energetic");
      }else if(effect.type==="form"){
        state.current.hearts=effect.hp;setHearts(effect.hp);setAbilityStateVersion(v=>v+1);
        void saveOverhaulCheckpoint(runtime);
      }else if(effect.type==="challenge"){
        if(runtime.online&&!effect.restored){void saveOverhaulCheckpoint(runtime);void sendOverhaulCommand(runtime,"phase-open",{id:runtime.challengeId,kind:effect.kind});}
        state.current.paused=true;setPaused(true);
        setOverhaulChallenge({runtime,kind:effect.kind,id:runtime.challengeId,data:effect.data||{}});
      }else if(effect.type==="finish"){
        runtime.hp=0;state.current.hearts=0;state.current.running=false;setHearts(0);setRunning(false);setPaused(false);setOver(true);setOverhaulChallenge(null);
        showAbilityNotice(effect.reason,2500);
        if(isOnlineVersus){setVersusSelfEliminated(true);versusSelfEliminatedRef.current=true;setVersusPhase("eliminated");}
      }else if(effect.type==="network-items"){
        if(effect.action==="quantum-gravity"){
          const pool=itemsSnapshotRef.current.filter(item=>isHazardKind(item.kind));if(pool.length){const target=pool[Math.floor(Math.random()*pool.length)].id;itemsSnapshotRef.current=itemsSnapshotRef.current.map(item=>item.id===target?{...item,accelerated:true}:item);setItems(itemsSnapshotRef.current);}continue;
        }
        if(effect.action==="hyperlink"){
          const pool=itemsSnapshotRef.current.filter(item=>["gem","melon","coin"].includes(item.kind));
          if(pool.length){const target=pool[Math.floor(Math.random()*pool.length)].id;const kind=["barrel","log","spikes","car","rock"][Math.floor(Math.random()*5)]as Kind;itemsSnapshotRef.current=itemsSnapshotRef.current.map(item=>item.id===target?{...item,kind}:item);setItems(itemsSnapshotRef.current);continue;}
        }
        const kinds:Kind[]=effect.action==="flat-tire"?["car"]:effect.action==="wildcard-jack"?effect.values.suit==="C"?["rock","snowflake"]:effect.values.suit==="D"?["car","spikes"]:["barrel","log"]:effect.action==="echo-final-row"?Array.from({length:activeLaneCount},()=>"rock" as Kind):[effect.values.kind==="snowflake"?"snowflake":["barrel","log","rock","car","spikes"][Math.floor(Math.random()*5)] as Kind];
        const additions:Item[]=kinds.map((kind,index)=>({id:id.current++,kind,lane:effect.action==="echo-final-row"?index:Math.floor(Math.random()*activeLaneCount),y:-10-index*12,...(effect.action==="flat-tire"?{overhaulDamageMultiplier:2}:{})}));
        itemsSnapshotRef.current=[...itemsSnapshotRef.current,...additions];setItems(itemsSnapshotRef.current);
        if(effect.action==="wildcard-club")applyCharacterSelfDamage(.5,"ACE OF CLUBS");
      }else if(effect.type==="clear"||effect.type==="transform"||effect.type==="reposition-items"||effect.type==="stop-items"||effect.type==="collect"){
        let next=[...itemsSnapshotRef.current];
        if(effect.type==="clear"){
          const selected=next.filter(item=>(!effect.ids||effect.ids.includes(item.id))&&(!effect.lanes||effect.lanes.includes(item.lane))&&(!effect.kinds||effect.kinds.includes(item.kind))).sort((a,b)=>b.y-a.y).slice(0,effect.count??Infinity);
          const ids=new Set(selected.map(item=>item.id));next=next.filter(item=>!ids.has(item.id));
        }else if(effect.type==="transform")next=next.map(item=>(!effect.ids||effect.ids.includes(item.id))&&(!effect.from||effect.from.includes(item.kind))&&item.lane!==effect.excludeLane?{...item,special:undefined,kind:(effect.to==="random-pickup"?(Math.random()<.5?"gem":"melon"):effect.to) as Kind}:item);
        else if(effect.type==="reposition-items")next=next.map(item=>({...item,y:-10}));
        else if(effect.type==="stop-items")next=next.map(item=>effect.ids.includes(item.id)?{...item,stoppedUntil:runtime.elapsed+effect.seconds}:item);
        else if(effect.type==="collect")next=next.map(item=>effect.kinds.includes(item.kind)?{...item,lane:state.current.lane,y:90}:item);
        itemsSnapshotRef.current=next;setItems(next);
      }else if(effect.type==="opponent"){
        if(effect.values?.self){if(effect.action==="reset-gem-streak")resetRunGemStreak();continue;}
        if(!runtime.online||!versusMatchRef.current)continue;
        void sendOverhaulCommand(runtime,effect.action,effect.values||{}).then(ok=>{if(ok&&overhaulRef.current===runtime&&versusMatchRef.current)void hydrateVersusStateRef.current?.(versusMatchRef.current,true);});
      }
    }
  },[activeMapId,activeLaneCount,applyCharacterSelfDamage,healingEnabled,isOnlineVersus,resetRunGemStreak,setScore,showAbilityNotice,soundtrack,musicVolume,saveOverhaulCheckpoint,sendOverhaulCommand]);
  overhaulApplyEffectsRef.current=applyOverhaulEffects;
  const resolveOverhaulChallenge=useCallback((source:OverhaulRuntime,kind:OverhaulChallengeKind,value:unknown,id:number)=>{
    if(overhaulRef.current!==source||!source.resolveChallenge(kind,value,id))return;
    void saveOverhaulCheckpoint(source);
    if(source.online)void sendOverhaulCommand(source,"phase-close",{id});
    setOverhaulChallenge(null);applyOverhaulEffects();
    if(!source.phase&&state.current.hearts>0){
      const next=overhaulNextWaveRef.current;
      if(next!==null&&!source.online){source.beginWave(next);overhaulNextWaveRef.current=null;applyOverhaulEffects();}
      if(!source.phase&&!isOnlineVersus){state.current.paused=false;setPaused(false);}
    }
    setAbilityStateVersion(v=>v+1);
  },[applyOverhaulEffects,isOnlineVersus,saveOverhaulCheckpoint,sendOverhaulCommand]);
  const applyDirectMapDamage = useCallback(
    (damage: number, notice: string, authoritative = false) => {
      if (
        damage <= 0 ||
        (damageLockedRef.current && !authoritative) ||
        !state.current.running ||
        state.current.hearts <= 0
      )
        return;
      damageLockedRef.current = true;
      preserveFreezeThroughHit(260);
      resetRunGemStreak();
      const nextHearts = Math.max(0, state.current.hearts - damage);
      state.current.hearts = nextHearts;
      setHearts(nextHearts);
      void audioEngine.playSfx("hit");
      setFlash(damage <= 0.5 ? "life-half" : "life-lost");
      showAbilityNotice(notice, 900);
      if (nextHearts <= 0) {
        settleBrokerAtRunEnd();
        setRunning(false);
        setPaused(false);
        setPauseMenuOpen(false);
        setOver(true);
        if (isBotPractice) {
          setVersusResult("PRACTICE RUN COMPLETE");
          setVersusPhase("finished");
        } else if (isOnlineVersus) {
          setVersusSelfEliminated(true);
          versusSelfEliminatedRef.current = true;
          setVersusPhase("eliminated");
          setVersusIntermissionReady(false);
          setVersusResult("RUN COMPLETE · RIVAL STILL RUNNING");
        } else if (guest) {
          gemsRef.current = 0;
          setGems(0);
        } else if (!runIsTestModeRef.current) {
          const best = Math.max(highScoreRef.current, scoreRef.current);
          highScoreRef.current = best;
          setHighScore(best);
        }
      }
      setTimeout(() => {
        setFlash("");
        damageLockedRef.current = false;
      }, 240);
    },
    [
      guest,
      isBotPractice,
      isOnlineVersus,
      playScope,
      preserveFreezeThroughHit,
      resetRunGemStreak,
      settleBrokerAtRunEnd,
      showAbilityNotice,
    ],
  );
  const applyTerminalSnapshot = useCallback(
    (snapshot: VersusStatePayload, applyHealth = true, facingResponseIntent?: number) => {
      if (snapshot.match?.map_key !== "terminal") return;
      const facing = snapshot.self?.terminal_facing;
      if ((facing === -1 || facing === 0 || facing === 1) &&
        shouldApplyTerminalFacing(terminalFacingIntentRef.current, facingResponseIntent)) {
        terminalServerFacingRef.current = facing;
        terminalFacingRef.current = facing;
        setTerminalFacing(facing);
      }
      const total = Number(snapshot.self?.sword_damage_total) || 0;
      if (total < terminalDamageSeenRef.current) return;
      const unseenDamage = total - terminalDamageSeenRef.current;
      if (applyHealth && unseenDamage > 0)
        applyDirectMapDamage(unseenDamage, "", true);
      terminalDamageSeenRef.current = total;
      terminalSwordRef.current = {
        durability: Math.min(
          terminalSwordRef.current.durability,
          Math.max(0, Number(snapshot.self?.sword_durability) || 0),
        ),
        cooldownUntil: Math.max(
          terminalSwordRef.current.cooldownUntil,
          parseServerTime(snapshot.self?.sword_cooldown_until, 0),
        ),
      };
      terminalRivalSwordRef.current = {
        durability: Math.max(
          0,
          Number(snapshot.opponent?.sword_durability) || 0,
        ),
        cooldownUntil: parseServerTime(
          snapshot.opponent?.sword_cooldown_until,
          0,
        ),
      };
      terminalWrapWaveRef.current = Math.max(
        terminalWrapWaveRef.current,
        Number(snapshot.self?.terminal_wrap_wave) || 0,
      );
      if (Number.isFinite(snapshot.opponent?.hearts))
        setVersusOpponentHearts(Number(snapshot.opponent?.hearts));
      if (Number.isInteger(snapshot.opponent?.lane_index))
        setVersusOpponentLane(Number(snapshot.opponent?.lane_index));
      const rules = snapshot.wave_rules;
      const courseWave = Number(rules?.wave) || 1;
      const startsAt = parseServerTime(rules?.course_starts_at, 0);
      if (
        startsAt &&
        (terminalCourseRef.current.wave !== courseWave ||
          terminalCourseRef.current.startsAt !== startsAt)
      ) {
        terminalCourseRef.current = {
          wave: courseWave,
          startsAt,
          items: createTerminalCourse(
            rules?.course_seed ?? versusMatchRef.current ?? "practice",
            courseWave,
          ),
        };
        terminalConsumedRef.current.clear();
      }
      terminalSharedAttacksRef.current = (
        snapshot.shared_attacks ?? []
      ).flatMap((attack, index): CourseItem[] => {
        const kind = normalizeVersusObstacle(attack.obstacle_type);
        if (
          !kind ||
          !["log", "spikes", "barrel", "rock", "snowflake", "current"].includes(
            kind,
          )
        )
          return [];
        const lane = Number.isInteger(attack.lane_index)
          ? Number(attack.lane_index)
          : index % 5;
        return [
          {
            id: -(courseWave * 100000 + 50000 + index),
            lane: Math.max(0, Math.min(4, lane)),
            kind: kind as CourseItem["kind"],
            at: 3000 + index * 950,
            speed: 0.0452 * getWaveSpeedMultiplier(courseWave),
          },
        ];
      });
      setTerminalSwordVersion((value) => value + 1);
    },
    [applyDirectMapDamage],
  );
  const changeTerminalFacing = useCallback((facing: TerminalFacing) => {
    if (activeMapId !== "terminal" || !state.current.running || state.current.paused || state.current.wavePause || terminalSwordBusyRef.current) return;
    const request = { userId: userIdRef.current, generation: authSessionGenerationRef.current, matchId: versusMatchRef.current };
    const isCurrent = () => mapRequestIsCurrent(request, { userId: userIdRef.current, sessionUserId: authSessionUserIdRef.current, generation: authSessionGenerationRef.current, matchId: versusMatchRef.current });
    if (isOnlineVersus && !isCurrent()) return;
    const facingIntent = ++terminalFacingIntentRef.current;
    terminalFacingRef.current = facing;
    setTerminalFacing(facing);
    if (!isOnlineVersus || !request.matchId) return;
    const matchId = request.matchId;
    terminalPositionQueueRef.current = terminalPositionQueueRef.current.then(async () => {
      if (!isCurrent()) return;
      const { data, error } = await supabase.rpc("set_1v1_terminal_facing", {p_match_id: matchId, p_facing: facing});
      if (!isCurrent()) return;
      if (error) {
        showAbilityNotice("COULD NOT CHANGE FACING · TRY AGAIN", 1000);
        // A failed response may follow a committed turn; read it back rather
        // than letting an older polling response roll the direction backward.
        const recovered = await supabase.rpc("get_1v1_state", { p_match_id: matchId });
        if (!isCurrent()) return;
        if (recovered.data && !recovered.error)
          applyTerminalSnapshot(recovered.data as VersusStatePayload, true, facingIntent);
        else if (terminalFacingIntentRef.current === facingIntent) {
          terminalFacingRef.current = terminalServerFacingRef.current;
          setTerminalFacing(terminalServerFacingRef.current);
        }
      } else {
        const serverFacing = (data as VersusStatePayload).self?.terminal_facing;
        if (serverFacing === -1 || serverFacing === 0 || serverFacing === 1)
          terminalServerFacingRef.current = serverFacing;
        applyTerminalSnapshot(data as VersusStatePayload, true, facingIntent);
      }
    }).catch(() => {
      if (isCurrent() && terminalFacingIntentRef.current === facingIntent) {
        terminalFacingRef.current = terminalServerFacingRef.current;
        setTerminalFacing(terminalServerFacingRef.current);
        showAbilityNotice("COULD NOT CHANGE FACING · TRY AGAIN", 1000);
      }
    });
  }, [activeMapId, applyTerminalSnapshot, isOnlineVersus, showAbilityNotice]);
  const releaseRuinsBoundary = useCallback(() => {
    const waitingWave = pumpkinBoundaryWaitRef.current;
    if (!waitingWave || !state.current.running || pumpkinServerWaveRef.current < waitingWave || pumpkinPendingRef.current.has(waitingWave)) return;
    pumpkinBoundaryWaitRef.current = null;
    const progress = Math.max(waveProgressRef.current, waitingWave * WAVE_PROGRESS_LENGTH);
    waveProgressRef.current = progress;
    // Keep the normal wave-end pause; the existing effect opens intermission.
    setWaveProgress(progress);
  }, []);
  const applyRuinsPumpkinSnapshot = useCallback((snapshot: VersusStatePayload) => {
    const rawWave = snapshot.self?.ruins_pumpkin_wave ?? snapshot.self?.ruins_pumpkin_last_wave;
    if (rawWave === undefined) return;
    const settledWave = Math.max(0, Number(rawWave) || 0);
    if (settledWave < pumpkinServerWaveRef.current) return;
    pumpkinServerWaveRef.current = settledWave;
    // Polling cannot acknowledge a particular pending collected/missed value;
    // only that exact receipt's successful RPC removes it from the retry queue.
    if (settledWave >= pumpkinHighestOutcomeRef.current) {
      const missed = Math.max(0, Math.min(3, Number(snapshot.self?.ruins_pumpkins_missed) || 0));
      pumpkinMissedRef.current = missed;
      setPumpkinsMissed(missed);
    }
    releaseRuinsBoundary();
  }, [releaseRuinsBoundary]);
  const syncRuinsPumpkins = useCallback(async () => {
    const matchId = versusMatchRef.current;
    if (!isOnlineVersus || activeMapId !== "ruins" || !matchId || pumpkinSyncBusyRef.current || pumpkinPendingRef.current.size === 0) return;
    const request = { userId: userIdRef.current, generation: authSessionGenerationRef.current, matchId };
    const isCurrent = () => mapRequestIsCurrent(request, { userId: userIdRef.current, sessionUserId: authSessionUserIdRef.current, generation: authSessionGenerationRef.current, matchId: versusMatchRef.current });
    if (!isCurrent()) return;
    pumpkinSyncBusyRef.current = true;
    let accepted = false;
    try {
      await enqueueVersusStateSync(async () => {
        for (const [pendingWave, collected] of [...pumpkinPendingRef.current].sort(([a], [b]) => a - b)) {
          if (!isCurrent()) return;
          const { data, error } = await supabase.rpc("record_1v1_ruins_pumpkin", {p_match_id:matchId,p_wave:pendingWave,p_collected:collected});
          if (!isCurrent()) return;
          if (error) {
            setVersusResult("PUMPKIN SYNC INTERRUPTED · RETRYING");
            return;
          }
          pumpkinPendingRef.current.delete(pendingWave);
          applyRuinsPumpkinSnapshot(data as VersusStatePayload);
          accepted = true;
        }
      });
    } catch {
      if (isCurrent()) setVersusResult("PUMPKIN SYNC INTERRUPTED · RETRYING");
    } finally {
      if (isCurrent()) {
        pumpkinSyncBusyRef.current = false;
        releaseRuinsBoundary();
        if (accepted) setVersusSyncRetry((value) => value + 1);
      }
    }
  }, [activeMapId, applyRuinsPumpkinSnapshot, enqueueVersusStateSync, isOnlineVersus, releaseRuinsBoundary]);
  const recordRuinsPumpkin = useCallback((pumpkinWave: number, collected: boolean) => {
    if (activeMapId !== "ruins" || pumpkinWave <= pumpkinServerWaveRef.current || pumpkinOutcomesRef.current.has(pumpkinWave)) return false;
    if (isOnlineVersus && (!userIdRef.current || userIdRef.current !== authSessionUserIdRef.current)) return false;
    pumpkinOutcomesRef.current.add(pumpkinWave);
    pumpkinHighestOutcomeRef.current = Math.max(pumpkinHighestOutcomeRef.current, pumpkinWave);
    const outcome = resolveRuinsPumpkin(pumpkinMissedRef.current, collected);
    pumpkinMissedRef.current = outcome.missed;
    setPumpkinsMissed(outcome.missed);
    const eliminated = outcome.eliminated;
    if (eliminated) {
      state.current.hearts = 0;
      state.current.running = false;
      setHearts(0);
      setRunning(false);
      setPaused(false);
      setOver(true);
      setVersusSelfEliminated(true);
      versusSelfEliminatedRef.current = true;
      setVersusPhase("eliminated");
      setVersusIntermissionReady(false);
      setVersusResult("THREE PUMPKINS MISSED");
    }
    if (isOnlineVersus && versusMatchRef.current) {
      pumpkinPendingRef.current.set(pumpkinWave, collected);
      void syncRuinsPumpkins();
    }
    return eliminated;
  }, [activeMapId, isOnlineVersus, syncRuinsPumpkins]);
  useEffect(() => {
    if (!isOnlineVersus || activeMapId !== "ruins") return;
    const timer = window.setInterval(() => void syncRuinsPumpkins(), 2000);
    return () => window.clearInterval(timer);
  }, [activeMapId, isOnlineVersus, syncRuinsPumpkins]);
  const triggerTerminalSword = useCallback(async () => {
    if (
      activeMapId !== "terminal" ||
      !state.current.running ||
      state.current.paused ||
      state.current.wavePause ||
      terminalSwordBusyRef.current
    )
      return;
    const request = { userId: userIdRef.current, generation: authSessionGenerationRef.current, matchId: versusMatchRef.current };
    const isCurrent = () => mapRequestIsCurrent(request, { userId: userIdRef.current, sessionUserId: authSessionUserIdRef.current, generation: authSessionGenerationRef.current, matchId: versusMatchRef.current });
    if (isOnlineVersus && !isCurrent()) return;
    const now = Date.now();
    if (
      terminalSwordRef.current.durability <= 0 ||
      terminalSwordRef.current.cooldownUntil > now
    )
      return;
    terminalSwordBusyRef.current = true;
    setTerminalSwordVersion((value) => value + 1);
    try {
      await terminalPositionQueueRef.current;
      if (isOnlineVersus) {
        if (!isCurrent()) return;
        const { data, error } = await supabase.rpc("use_1v1_terminal_sword", {
          p_match_id: request.matchId,
        });
        if (!isCurrent()) return;
        if (error) {
          showAbilityNotice(error.message.toUpperCase(), 1400);
          return;
        }
        applyTerminalSnapshot(data as VersusStatePayload);
        void audioEngine.playSfx(data?.sword_hit ? "swordHit" : "swordMiss");
        if (terminalSwordRef.current.durability <= 0)
          void audioEngine.playSfx("swordBreak");
        showAbilityNotice(
          data?.sword_hit
            ? "SWORD HIT · RIVAL −1 HP"
            : "SWORD MISSED · −0.5 HP · −1 DURABILITY",
          1100,
        );
      } else {
        const swing = resolveTerminalSword(
          terminalSwordRef.current,
          terminalRivalSwordRef.current,
          state.current.lane,
          versusOpponentLane,
          now,
          terminalFacingRef.current,
        );
        if (!swing.used) return;
        terminalSwordRef.current = swing.self;
        terminalRivalSwordRef.current = swing.rival;
        if (swing.selfDamage)
          applyDirectMapDamage(swing.selfDamage, "SWORD MISSED");
        if (swing.rivalDamage)
          setVersusOpponentHearts((hp) => Math.max(0, hp - swing.rivalDamage));
        setTerminalSwordVersion((value) => value + 1);
      }
    } catch {
      if (!isOnlineVersus || isCurrent()) showAbilityNotice("SWORD COULD NOT SYNC · TRY AGAIN", 1200);
    } finally {
      if (!isOnlineVersus || isCurrent()) {
        terminalSwordBusyRef.current = false;
        setTerminalSwordVersion((value) => value + 1);
      }
    }
  }, [
    activeMapId,
    applyDirectMapDamage,
    applyTerminalSnapshot,
    isOnlineVersus,
    showAbilityNotice,
    versusOpponentLane,
  ]);
  const triggerPitchKatana = useCallback(() => {
    if (
      activeMapId !== "pitch" ||
      !state.current.running ||
      state.current.paused ||
      state.current.wavePause
    )
      return;
    const preflight = activatePitchKatana(
      pitchKatanaRef.current,
      Date.now(),
      frozenUntilRef.current > Date.now(),
      getWaveSpeedMultiplier(wave),
    );
    if (!preflight.activated) {
      const message =
        preflight.reason === "broken"
          ? "KATANA BROKEN FOR THIS MATCH"
          : preflight.reason === "frozen"
            ? "KATANA LOCKED WHILE FROZEN"
            : preflight.reason === "cooldown"
              ? "KATANA RECHARGING"
              : "KATANA ALREADY ACTIVE";
      showAbilityNotice(message, 850);
      return;
    }
    const beginGuard = (armed: typeof pitchKatanaRef.current) => {
      pitchKatanaRef.current = armed;
      setPitchKatanaVersion((value) => value + 1);
      void audioEngine.playSfx("shield");
      showAbilityNotice(`KATANA ACTIVE · ${pitchKatanaActiveSeconds(getWaveSpeedMultiplier(wave)).toFixed(2)} SECOND GUARD`, 650);
      if (pitchKatanaTimerRef.current)
        clearTimeout(pitchKatanaTimerRef.current);
      pitchKatanaTimerRef.current = setTimeout(
        () => {
          const settled = settlePitchKatanaWindow(
            pitchKatanaRef.current,
            Date.now(),
          );
          pitchKatanaRef.current = settled.state;
          setPitchKatanaVersion((value) => value + 1);
          if (settled.selfDamage > 0)
            applyDirectMapDamage(
              settled.selfDamage,
              "KATANA MISSED · 0.5 HP LOST",
            );
          pitchKatanaTimerRef.current = null;
        },
        Math.max(0,pitchKatanaRef.current.activeUntilMs-Date.now())+20,
      );
    };
    if (isOnlineVersus) {
      const matchId = versusMatchRef.current;
      if (!matchId || pitchKatanaArmingRef.current) return;
      const request = { userId: userIdRef.current, generation: authSessionGenerationRef.current, matchId };
      const isCurrent = () => mapRequestIsCurrent(request, {
        userId: userIdRef.current, generation: authSessionGenerationRef.current,
        sessionUserId: authSessionUserIdRef.current, matchId: versusMatchRef.current,
      }) && waveRef.current === wave;
      if (!isCurrent()) return;
      const intent = Symbol();
      pitchKatanaArmingRef.current = intent;
      showAbilityNotice("KATANA ARMING…", 650);
      void Promise.resolve(supabase.rpc("activate_1v1_katana", { p_match_id: matchId }))
        .catch(() => ({ data: null, error: { message: "KATANA SYNC INTERRUPTED" } }))
        .then(({data, error}) => {
          if (pitchKatanaArmingRef.current !== intent) return;
          pitchKatanaArmingRef.current = null;
          if (!isCurrent() || !state.current.running || state.current.paused ||
              state.current.wavePause || pitchKatanaRef.current.broken) return;
          const armed = !error && frozenUntilRef.current <= Date.now() &&
            confirmPitchKatana(preflight.state, matchId, data, Date.now());
          if (!armed) {
            if (error) setVersusResult(error.message);
            showAbilityNotice(error ? "KATANA COULD NOT ARM" : "KATANA WINDOW MISSED", 1000);
            void hydrateVersusStateRef.current?.(matchId, true);
            return;
          }
          beginGuard(armed);
        });
      return;
    }
    beginGuard(preflight.state);
  }, [activeMapId, applyDirectMapDamage, isOnlineVersus, showAbilityNotice,wave]);
  const completeMove = useCallback(
    (destination: number, direction: number) => {
      const origin=state.current.lane,r=overhaulRef.current;
      if(r?.hasPassive("Frontline")&&origin!==destination)for(const item of itemsSnapshotRef.current)if(item.lane===origin&&isHazardKind(item.kind))r.nearDodge(item);
      state.current.lane = destination;
      setLane(destination);
      volcanoStationaryMsRef.current = 0;
      if (isOnlineVersus && versusMatchRef.current) {
        const matchId = versusMatchRef.current;
        const request = { userId: userIdRef.current, generation: authSessionGenerationRef.current, matchId };
        const isCurrent = () => mapRequestIsCurrent(request, { userId: userIdRef.current, sessionUserId: authSessionUserIdRef.current, generation: authSessionGenerationRef.current, matchId: versusMatchRef.current });
        terminalPositionQueueRef.current = terminalPositionQueueRef.current
          .then(async () => {
            if (!isCurrent()) return;
            const { error } = await supabase.rpc("update_1v1_position", {
              p_match_id: matchId,
              p_lane_index: destination,
            });
            if (!isCurrent()) return;
            if (error && activeMapId === "terminal") {
              showAbilityNotice(error.message.toUpperCase(), 1200);
              void hydrateVersusStateRef.current?.(matchId, true);
            }
          })
          .catch(() => {});
      }
      void audioEngine.playSfx("move");
      const now = Date.now();

      if (hasCharacterAbility("tank_atlas")) atlasLaneElapsedRef.current = 0;
      if (hasCharacterAbility("runner_stride")) {
        strideMoveCountRef.current += 1;
        const seconds=strideShieldSeconds(strideMoveCountRef.current,mastered,strideFocusUntilRef.current>masteryRuntimeRef.current.elapsed);
        if (seconds>0) {
          strideShieldUntilRef.current=Date.now()+seconds*1000;
          grantInvincibility(seconds*1000);
          showAbilityNotice(`FLOW STRIDE · ${seconds} SECOND SHIELD`, 650);
        }
      }
      recordMastery({type:"lane-change"});
      if(flairEffects.laneChangeScore>0){scoreRef.current+=flairEffects.laneChangeScore;setScore(scoreRef.current);}
      if (hasCharacterAbility("tank_bastion")) {
        bastionChargeRemainingRef.current = 20000;
        bastionArmorChargedRef.current = false;
      }
      if (hasCharacterAbility("runner_drift")) {
        driftStackPercentRef.current =
          now - driftLastMoveAtRef.current <= 500
            ? Math.min(2, driftStackPercentRef.current + 0.15)
            : 0.15;
        driftLastMoveAtRef.current = now;
        driftBoostRemainingRef.current = 500;
        showAbilityNotice(
          `SLIPSTREAM · SCORE +${Math.round(driftStackPercentRef.current * 100)}% · HAZARD SPEED +${Math.round(driftStackPercentRef.current * 100)}%`,
          700,
        );
      }
      if (hasCharacterAbility("trickster_switch")) {
        switchLaneChangesRef.current += 1;
        if (switchLaneChangesRef.current >= 100)
          window.setTimeout(() => grantInvincibility(250), 10);
        switchLastDirectionRef.current = direction;
        setAbilityStateVersion((value) => value + 1);
      }
      if (activeLegacyCharacter === "trickster_hex" && !isOnlineVersus) {
        const voidCut = advanceHexVoidCut(
          hexVoidCutStateRef.current,
          hexStateRef.current.damnation,
          now,
        );
        hexVoidCutStateRef.current = voidCut.state;
        setAbilityStateVersion((value) => value + 1);
        if (voidCut.activated) {
          const effect = getHexVoidCutEffect();
          grantInvincibility(effect.shieldDurationMs);
          showAbilityNotice(
            "VOID CUT · 0.5 SECOND PHASE · HAZARDS STAY IN PLAY",
            1000,
          );
        }
      }
    },
    [
      activeCharacter,
      activeMapId,
      activeLegacyCharacter,
      setScore,
      grantInvincibility,
      hasCharacterAbility,
      isOnlineVersus,
      showAbilityNotice,
      mastered,
      recordMastery,
      flairEffects.laneChangeScore,
    ],
  );
  const move = useCallback(
    (d: number, input:"keyboard"|"touch"="keyboard") => {
      if (
        !state.current.running ||
        state.current.paused ||
        state.current.wavePause ||
        (activeMapId === "terminal" && terminalSwordBusyRef.current) ||
        (activeMapId === "terminal" && !isTerminalMoveAllowed(terminalFacingRef.current, d)) ||
        turnLockedRef.current ||
        (anchorLaneLockedRef.current &&
          anchorGuardUntilRef.current > Date.now()) ||
        (activeLegacyCharacter === "trickster_rogue" &&
          invincibleUntilRef.current > Date.now()) ||
        (activeMapId === "pitch" &&
          isPitchKatanaMovementLocked(pitchKatanaRef.current, Date.now()))
      )
        return;
      if (
        vortexBlocksTurn(
          d,
          vortexGravityRef.current.blockedDirection,
          vortexGravityRef.current.until,
          Date.now(),
        )
      )
        return;
      const runtime=overhaulRef.current;
      if(runtime&&activeLegacyCharacter==="__overhaul__"){
        const apply=()=>{if(overhaulRef.current!==runtime||!state.current.running||state.current.paused||state.current.wavePause)return;const destination=runtime.requestMove(d<0?-1:1,input);if(destination!==null)completeMove(destination,d);overhaulApplyEffectsRef.current();};
        const delay=runtime.modifiers().inputDelay+(frozenUntilRef.current>Date.now()?getFrozenTurnDelaySeconds(activeMapId):0)+(activeMapId==="volcano"?VOLCANO_RULES.turnDelaySeconds:0);
        if(delay>0){turnLockedRef.current=true;delayedMoveTimerRef.current=setTimeout(()=>{apply();turnLockedRef.current=false;delayedMoveTimerRef.current=null;},delay*1000);}else apply();return;
      }
      const terminalWrap =
        activeMapId === "terminal" &&
        terminalWrapWaveRef.current !== waveRef.current &&
        ((state.current.lane === 0 && d < 0) ||
          (state.current.lane === activeLaneCount - 1 && d > 0));
      const orbitWrap =
        hasCharacterAbility("runner_orbit") &&
        orbitCooldownRemainingRef.current <= 0 &&
        ((state.current.lane === 0 && d < 0) ||
          (state.current.lane === activeLaneCount - 1 && d > 0));
      const destination =
        orbitWrap || terminalWrap
          ? state.current.lane === 0
            ? activeLaneCount - 1
            : 0
          : Math.max(0, Math.min(activeLaneCount - 1, state.current.lane + d));
      if (destination === state.current.lane) return;
      const finishMove = () => {
        if (activeMapId === "terminal" && terminalSwordBusyRef.current) return;
        if (activeMapId === "terminal" && !isTerminalMoveAllowed(terminalFacingRef.current, d)) return;
        if (
          vortexBlocksTurn(
            d,
            vortexGravityRef.current.blockedDirection,
            vortexGravityRef.current.until,
            Date.now(),
          )
        )
          return;
        completeMove(destination, d);
        if (terminalWrap) {
          terminalWrapWaveRef.current = waveRef.current;
          showAbilityNotice("TERMINAL · EDGE WRAP USED", 850);
          setTerminalSwordVersion((value) => value + 1);
        }
        if (orbitWrap) {
          orbitCooldownRemainingRef.current = 3000;
          showAbilityNotice("LANE ORBIT · EDGE WRAP", 850);
        }
      };
      const combinedTurnDelay = addTurnDelays(
        frozenUntilRef.current > Date.now()
          ? mastered && hasCharacterAbility("medic_remedy") ? 0.1 : getFrozenTurnDelaySeconds(activeMapId)
          : 0,
        activeMapId === "volcano" ? VOLCANO_RULES.turnDelaySeconds : 0,
      );
      if (combinedTurnDelay > 0) {
        turnLockedRef.current = true;
        delayedMoveTimerRef.current = setTimeout(() => {
          if (
            state.current.running &&
            !state.current.paused &&
            !state.current.wavePause &&
            !(
              activeLegacyCharacter === "trickster_rogue" &&
              invincibleUntilRef.current > Date.now()
            )
          )
            finishMove();
          turnLockedRef.current = false;
          delayedMoveTimerRef.current = null;
        }, combinedTurnDelay * 1000);
        return;
      }
      finishMove();
    },
    [
      activeLaneCount,
      activeCharacter,
      activeMapId,
      completeMove,
      hasCharacterAbility,
      showAbilityNotice,
      mastered,
    ],
  );
  const startMobileLaneGesture = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.pointerType !== "touch" || !event.isPrimary) return;
      const target = event.target as HTMLElement;
      if (
        target.closest(
          'button,input,textarea,select,a,[role="button"],[contenteditable="true"]',
        )
      )
        return;
      mobileLaneGestureRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    [],
  );
  const finishMobileLaneGesture = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const gesture = mobileLaneGestureRef.current;
      if (!gesture || gesture.pointerId !== event.pointerId) return;
      mobileLaneGestureRef.current = null;
      if (event.currentTarget.hasPointerCapture(event.pointerId))
        event.currentTarget.releasePointerCapture(event.pointerId);
      const roadBounds = event.currentTarget.getBoundingClientRect();
      const direction = resolveMobileLaneIntent({
        startX: gesture.startX,
        startY: gesture.startY,
        endX: event.clientX,
        endY: event.clientY,
        roadLeft: roadBounds.left,
        roadWidth: roadBounds.width,
        laneCount: activeLaneCount,
        currentLane: state.current.lane,
      });
      if (direction !== 0) move(direction,"touch");
    },
    [activeLaneCount, move],
  );
  const cancelMobileLaneGesture = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (mobileLaneGestureRef.current?.pointerId === event.pointerId)
        mobileLaneGestureRef.current = null;
      if (event.currentTarget.hasPointerCapture(event.pointerId))
        event.currentTarget.releasePointerCapture(event.pointerId);
    },
    [],
  );
  const triggerCharacterAction = useCallback(() => {
    const cometIntermission =
      activeLegacyCharacter === "runner_comet" &&
      isVersusRun &&
      state.current.running &&
      state.current.paused &&
      versusPhase === "intermission" &&
      versusIntermissionReady;
    if (cometIntermission && !abilityChoice) {
      setAbilityChoice({
        kind: "comet-remove",
        options: ["barrel", "log", "snowflake", "car", "spikes", "rock"],
        targetWave: wave,
      });
      showAbilityNotice(
        "COMET DEFENSE · REMOVE NATURAL HAZARDS FROM THE NEXT WAVE",
        1200,
      );
      return;
    }
    if (
      !state.current.running ||
      state.current.paused ||
      state.current.wavePause ||
      abilityChoice ||
      pulseGame ||
      museGame
    )
      return;
    if(overhaulRef.current && activeLegacyCharacter==="__overhaul__"){
      overhaulRef.current.activate("e",itemsSnapshotRef.current);overhaulApplyEffectsRef.current();setAbilityStateVersion(v=>v+1);return;
    }
    if (mastered && activeLegacyCharacter === "medic_bloom") {
      const runtime=masteryRuntimeRef.current;
      const targetLane=consumeBloomAbility(runtime,state.current.lane,activeLaneCount,Math.random());
      if(targetLane===null){showAbilityNotice("BLOOM · GEM ALREADY GROWN THIS WAVE",850);return;}
      const nextItem:Item={id:id.current++,kind:"gem",lane:targetLane,y:-10,spawnedWave:wave};
      Object.assign(nextItem,decorateMasteryItem(runtime,nextItem,activeCharacter,true,false,Math.random(),false));
      // Queue behind any current object instead of overlapping or overtaking it.
      const inLane=itemsSnapshotRef.current.filter(item=>item.lane===targetLane);
      if(inLane.length)nextItem.y=Math.min(-10,...inLane.map(item=>item.y-MIN_SAME_LANE_GAP));
      const nextItems=[...itemsSnapshotRef.current,nextItem];itemsSnapshotRef.current=nextItems;setItems(nextItems);
      showAbilityNotice(`BLOOM · GEM GROWN IN LANE ${targetLane+1}`,1100);
      setAbilityStateVersion(value=>value+1);return;
    }
    if (mastered && activeLegacyCharacter === "runner_vault") {
      if(!vaultAvailable(masteryRuntimeRef.current,wave)){showAbilityNotice("VAULT · POLE RECOVERING",850);return;}
      masteryRuntimeRef.current.vaultPressedAt=masteryRuntimeRef.current.elapsed;
      showAbilityNotice("VAULT · POLE READY FOR 0.25 SECONDS",650);return;
    }
    if (mastered && activeLegacyCharacter === "tank_guard") {
      const contextId=isOnlineVersus?versusMatchRef.current:progressionRunIdRef.current;
      const uid=userIdRef.current,runtime=masteryRuntimeRef.current,enabled=!runtime.guard.mode;
      if(uid&&contextId)void Promise.resolve().then(()=>supabase.rpc("set_mastery_guard_mode",{p_context_id:contextId,p_enabled:enabled})).then(({error})=>{
        if(userIdRef.current!==uid||masteryRuntimeRef.current!==runtime)return;
        if(error){showAbilityNotice(error.message.toUpperCase(),1200);return;}
        runtime.guard.mode=enabled;showAbilityNotice(enabled?"GUARD MODE · TANK BLUE OBJECTS":"GUARD · 35% DAMAGE REDUCTION",1100);setAbilityStateVersion(value=>value+1);
      }).catch(()=>{if(userIdRef.current===uid&&masteryRuntimeRef.current===runtime)showAbilityNotice("GUARD MODE COULD NOT SYNC · TRY AGAIN",1100);});
      else{runtime.guard.mode=enabled;showAbilityNotice(enabled?"GUARD MODE · TANK BLUE OBJECTS":"GUARD · 35% DAMAGE REDUCTION",1100);setAbilityStateVersion(value=>value+1);}
      return;
    }
    if (
      activeLegacyCharacter === "runner_zenith" &&
      wave >= 15 &&
      !timeStopUsedRef.current
    ) {
      timeStopUsedRef.current = true;
      if (isOnlineVersus && versusMatchRef.current) {
        const matchId = versusMatchRef.current;
        showAbilityNotice("TIME STOP · SYNCHRONIZING BOTH RUNS", 1200);
        void supabase
          .rpc("activate_1v1_zenith_time_stop", {
            p_match_id: matchId,
            p_score: Math.floor(scoreRef.current),
          })
          .then(({ data, error }) => {
            if (versusMatchRef.current !== matchId) return;
            if (error) {
              timeStopUsedRef.current = false;
              setVersusResult(error.message);
              showAbilityNotice("TIME STOP COULD NOT ACTIVATE", 1300);
              void hydrateVersusStateRef.current?.(matchId, true);
              return;
            }
            const authoritativeScore = readMatchScore(data?.score);
            const authoritativeHearts = Number(data?.hearts);
            if (authoritativeScore !== undefined)
              setScore((earned) => Math.max(earned, authoritativeScore));
            if (Number.isFinite(authoritativeHearts)) {
              state.current.hearts = Math.max(
                0,
                Math.min(maxHearts, authoritativeHearts),
              );
              setHearts(state.current.hearts);
            }
            applyVersusTimeStopState(data ?? {}, true);
            void audioEngine.playSfx("shield");
          });
        return;
      }
      timeStopRemainingRef.current = 10000;
      timeStopDeadlineRef.current = Date.now() + 10000;
      permanentObstacleSlowRef.current = Math.min(
        permanentObstacleSlowRef.current,
        0.75,
      );
      scoreRef.current += 15000;
      setScore(scoreRef.current);
      state.current.hearts = maxHearts;
      setHearts(maxHearts);
      setAbilityStateVersion((value) => value + 1);
      showAbilityNotice("TIME STOP · FULL HP · +15,000 SCORE", 1800);
      void audioEngine.playSfx("shield");
      return;
    }
    if (activeLegacyCharacter === "runner_blitz") {
      if (blitzCooldownRemainingRef.current > 0) {
        showAbilityNotice("VOLT CLEAVE · RECHARGING", 700);
        return;
      }
      let destroyed = false;
      setItems((current) => {
        const target = current
          .filter(
            (item) =>
              item.lane === state.current.lane &&
              item.y >= -10 &&
              item.y < 91 &&
              isHazardKind(item.kind) &&
              item.kind !== "rock",
          )
          .sort((left, right) => right.y - left.y)[0];
        if (!target) return current;
        destroyed = true;
        return current.filter((item) => item.id !== target.id);
      });
      blitzBoostRemainingRef.current = 750;
      blitzCooldownRemainingRef.current = BLITZ_COOLDOWN_MS;
      grantInvincibility(400);
      showAbilityNotice(
        destroyed ? "VOLT CLEAVE · OBSTACLE DESTROYED" : "VOLT CLEAVE · DASH",
        950,
      );
      void audioEngine.playSfx("shield");
      return;
    }
    // Mimic owns the E key itself. Borrowed passives must never intercept the
    // picker (Dash is also checked through hasCharacterAbility below).
    if (activeLegacyCharacter === "misc_mimic") {
      setPaused(true);
      setAbilityChoice({
        kind: "mimic-passives",
        options: [...MIMIC_PASSIVE_KEYS],
        selected: [...mimicSelectedAbilities],
      });
      showAbilityNotice(
        isVersusRun
          ? "COPYCAT · CHOOSE TWO PASSIVES WHEN A MYTHIC CANNOT BE COPIED"
          : "COPYCAT · CHOOSE TWO RARE-OR-LOWER PASSIVES",
        1200,
      );
      return;
    }
    if (hasCharacterAbility("runner_dash")) {
      if (dashCooldownRemainingRef.current > 0) {
        showAbilityNotice("JET DASH · RECHARGING", 700);
        return;
      }
      dashBoostRemainingRef.current = 1000;
      dashCooldownRemainingRef.current = 5000-(mastered?1000:0)-flairEffects.dashCooldownReduction*1000;
      dashShieldUntilRef.current=Date.now()+350;
      grantInvincibility(350);
      recordMastery({type:"dash"});
      showAbilityNotice("JET DASH · SPEED BURST + DODGE SHIELD", 950);
      void audioEngine.playSfx("move");
      return;
    }
    if (activeLegacyCharacter === "trickster_gambit") {
      setGambitSelectedCards([]);
      setGambitPanelOpen(true);
      setPaused(true);
      showAbilityNotice("COUNTING CARDS · GAME PAUSED", 900);
      return;
    }
    if (activeLegacyCharacter === "trickster_echo") {
      const currentQuest = echoQuestStateRef.current.currentQuest;
      if (currentQuest) {
        showAbilityNotice(
          `THE MIRROR · ${ECHO_QUESTS[currentQuest].label} · ${ECHO_QUESTS[currentQuest].requirementLabel}`,
          1800,
        );
        setAbilityStateVersion((value) => value + 1);
        return;
      }
      if (!echoKnowingStateRef.current.awakened) {
        const charging = beginEchoKnowingCharge(
          echoKnowingStateRef.current,
          echoQuestStateRef.current,
          Date.now(),
        );
        if (!charging.ok) {
          showAbilityNotice("THE KNOWING · MIRROR SHARDS REQUIRED", 900);
          return;
        }
        echoKnowingStateRef.current = charging.state;
        setEchoKnowingState(charging.state);
        setEchoChargePercent(0);
        setPaused(true);
        showAbilityNotice("THE KNOWING · KEEP HOLDING E FOR 10 SECONDS", 1600);
        return;
      }
      const activated = activateEchoMirrorRealm(
        echoKnowingStateRef.current,
        Date.now(),
      );
      if (activated === echoKnowingStateRef.current) {
        showAbilityNotice("MIRROR REALM · ALREADY ACTIVE", 750);
        return;
      }
      echoKnowingStateRef.current = activated;
      setEchoKnowingState(activated);
      showAbilityNotice(
        isOnlineVersus
          ? "MIRROR REALM · SELF HEALING ACTIVE · ONLINE REFLECTION AWAITS SERVER RULES"
          : "MIRROR REALM · HITS HEAL 0.5 HP · 10 SECONDS",
        1600,
      );
      setAbilityStateVersion((value) => value + 1);
      return;
    }
    if (activeLegacyCharacter === "trickster_hex") {
      const currentHex = hexStateRef.current;
      if (currentHex.godMode) {
        const throne = activateHexThrone(currentHex, wave);
        if (!throne.ok) {
          showAbilityNotice("VOID THRONE · USED THIS WAVE", 800);
          return;
        }
        hexStateRef.current = throne.state;
        setHexState(throne.state);
        setPaused(true);
        showAbilityNotice("VOID THRONE · RETREATING FOR 3 SECONDS", 1200);
        hexThroneTimerRef.current = window.setTimeout(() => {
          hexThroneTimerRef.current = null;
          if (!state.current.running) return;
          setPaused(false);
          grantInvincibility(throne.invincibilityAfterReturnMs);
          showAbilityNotice("VOID THRONE · 10 SECOND INVINCIBILITY", 1400);
        }, throne.retreatDurationMs);
        return;
      }
      const voidEntry = enterHexVoid(currentHex, wave);
      if (voidEntry.ok) {
        const now = Date.now();
        const hadesChallenge = createHexHadesChallenge(
          now,
          getNextHexHadesRune(),
        );
        hexStateRef.current = voidEntry.state;
        setHexState(voidEntry.state);
        hexVoidCollectedRef.current = 0;
        setHexVoid({
          endsAt: now + voidEntry.durationMs,
          remaining: voidEntry.durationMs,
          encounter: voidEntry.encounter,
          collected: 0,
          hadesDodges: hadesChallenge.dodges,
          hadesMisses: hadesChallenge.misses,
          hadesPrompt: hadesChallenge.prompt,
          hadesNextDodgeAt: hadesChallenge.nextDodgeAtMs,
        });
        setPaused(true);
        showAbilityNotice(
          voidEntry.encounter === "hades"
            ? "VOID REALM · HADES AWAITS"
            : "VOID REALM · COLLECT THE DAMNED",
          1400,
        );
        return;
      }
      const souls = summonHexSouls(currentHex);
      if (souls.ok) {
        hexStateRef.current = souls.state;
        setHexState(souls.state);
        setAbilityStateVersion((value) => value + 1);
        showAbilityNotice(
          "SOULS OF THE DEAD · 3 HITS BLOCKED · -15 DAMNATION",
          1400,
        );
        return;
      }
      showAbilityNotice(
        wave % 2 === 1
          ? currentHex.damnation >= 60
            ? "SOULS OF THE DEAD · ACTIVE SOULS MUST BREAK FIRST"
            : "VOID REALM · AVAILABLE ON EVEN WAVES"
          : "VOID REALM · ALREADY USED THIS WAVE",
        1000,
      );
      return;
    }
    if (activeLegacyCharacter === "runner_comet") {
      showAbilityNotice(
        `HEATFEAST · ${Math.floor(heatfeastStateRef.current.stored)} STORED · PRESS R TO CONSUME`,
        1500,
      );
      return;
    }
    if (activeLegacyCharacter === "misc_muse") {
      const now = Date.now();
      if (!museChallengeUsedRef.current) {
        museChallengeUsedRef.current = true;
        const keys = ["A", "S", "D", "F"] as const;
        setPaused(true);
        setMuseGame({
          hits: 0,
          attempts: 0,
          prompt: keys[Math.floor(Math.random() * keys.length)],
          endsAt: now + MUSE_RHYTHM_DURATION_MS,
          remaining: MUSE_RHYTHM_DURATION_MS,
        });
        audioEngine.setTrack("muse");
        showAbilityNotice("RHYTHM BREAK · 15 SECONDS · MAX 30 HITS", 1200);
        return;
      }
      if (!museReward?.unlocksMuseMix) {
        showAbilityNotice("RHYTHM BREAK · CHALLENGE ALREADY USED", 800);
        return;
      }
      if (museMixCooldownUntilRef.current > now) {
        showAbilityNotice("MUSE MIX · RECHARGING", 700);
        return;
      }
      museMixStartedAtRef.current = now;
      museMixUntilRef.current = now + 30000;
      museMixCooldownUntilRef.current = now + 75000;
      museMixHealPulsesRef.current = 0;
      audioEngine.setTrack("muse");
      showAbilityNotice("MUSE MIX · +1 HP EVERY 10 SECONDS · 30 SECONDS", 1500);
      setAbilityStateVersion((value) => value + 1);
      return;
    }
    if (activeLegacyCharacter === "tank_hammer") {
      if (hammerCooldownUntilRef.current > Date.now()) {
        showAbilityNotice("HAMMER · RECHARGING", 700);
        return;
      }
      hammerCooldownUntilRef.current = Date.now() + HAMMER_COOLDOWN_MS;
      const currentLane = state.current.lane;
      const neighboring = getTrackLanes(activeLaneCount).filter(
        (candidate) => Math.abs(candidate - currentLane) === 1,
      );
      let destroyed = 0;
      setItems((current) => {
        const eligible = (lane: number) =>
          current
            .filter(
              (item) =>
                item.lane === lane &&
                item.y >= -10 &&
                item.y < 91 &&
                isHazardKind(item.kind) &&
                item.kind !== "rock",
            )
            .sort((left, right) => right.y - left.y);
        const targets = [
          eligible(currentLane)[0],
          ...neighboring.map((lane) => eligible(lane)[0]),
        ].filter(Boolean) as Item[];
        if (neighboring.length === 1) targets.push(eligible(neighboring[0])[1]);
        const targetIds = new Set(
          targets.filter(Boolean).map((item) => item.id),
        );
        destroyed = targetIds.size;
        return current.filter((item) => !targetIds.has(item.id));
      });
      showAbilityNotice(
        destroyed > 0
          ? `HAMMER · ${destroyed} OBSTACLE${destroyed === 1 ? "" : "S"} DESTROYED`
          : "HAMMER · NO NON-ROCK TARGETS",
        1000,
      );
      setAbilityStateVersion((value) => value + 1);
      return;
    }
    if (activeLegacyCharacter === "tank_anchor") {
      anchorGuardUntilRef.current = Date.now() + 5000;
      anchorLaneLockedRef.current = true;
      showAbilityNotice(
        "GROUND HOOK · LANE LOCKED · DAMAGE -75% · 5 SECONDS",
        1300,
      );
      return;
    }
    if (
      activeLegacyCharacter === "tank_sentinel" &&
      sentinelActionWaveRef.current !== wave
    ) {
      sentinelActionWaveRef.current = wave;
      sentinelBarrelSlowUntilRef.current = Date.now() + 15000;
      showAbilityNotice("STEEL SPEAR · BARRELS 75% SLOWER · 15 SECONDS", 1200);
      return;
    }
    if (activeLegacyCharacter === "trickster_smoke") { void performSmokeActionRef.current?.(0); return; }
    if (activeLegacyCharacter === "trickster_rogue") {
      const meter = rogueGrazeMeterRef.current;
      if (meter >= 10) {
        rogueGrazeMeterRef.current -= 10;
        grantInvincibility(5000);
        showAbilityNotice(
          "SHADOW METER ×10 · 5 SECOND SHIELD · LANES LOCKED",
          1300,
        );
      } else if (meter >= 5) {
        rogueGrazeMeterRef.current -= 5;
        setItems((current) =>
          current.filter((item) => !isHazardKind(item.kind)),
        );
        showAbilityNotice("SHADOW METER ×5 · ALL OBSTACLES CLEARED", 1200);
      } else if (meter >= 2) {
        rogueGrazeMeterRef.current -= 2;
        grantInvincibility(450);
        showAbilityNotice("SHADOW METER ×2 · 0.45 SECOND SHIELD", 900);
      } else showAbilityNotice(`SHADOW METER · ${meter}/2 GRAZES`, 750);
      setAbilityStateVersion((value) => value + 1);
      return;
    }
    if (
      activeLegacyCharacter === "trickster_flicker" &&
      flickerUsedWaveRef.current !== wave
    ) {
      flickerUsedWaveRef.current = wave;
      setItems((current) => {
        const closest = new Map<number, Item>();
        current.forEach((item) => {
          if (!isHazardKind(item.kind) || item.y >= 91) return;
          const previous = closest.get(item.lane);
          if (!previous || item.y > previous.y) closest.set(item.lane, item);
        });
        const targets = new Set(
          Array.from(closest.values()).map((item) => item.id),
        );
        const pickups: Kind[] = isVersusRun
          ? ["gem", "coin"]
          : ["gem", "melon"];
        return current.map((item) =>
          targets.has(item.id)
            ? {
                ...item,
                kind: pickups[Math.floor(Math.random() * pickups.length)],
              }
            : item,
        );
      });
      showAbilityNotice(
        "FLICKER · CLOSEST HAZARD IN EVERY LANE TRANSFORMED",
        1200,
      );
      return;
    }
    if (activeLegacyCharacter === "runner_flare") {
      if (flareCooldownUntilRef.current > Date.now()) {
        showAbilityNotice("SIGNAL FLARE · RECHARGING", 700);
        return;
      }
      flareLaneRef.current = state.current.lane;
      flareActiveUntilRef.current = Date.now() + 10000;
      flareCooldownUntilRef.current=Date.now()+30000;
      showAbilityNotice(
        `SIGNAL FLARE · LANE ${state.current.lane + 1} BURNS FOR 10 SECONDS`,
        1200,
      );
      return;
    }
    if (activeLegacyCharacter === "trickster_phantom" && phantomLordRef.current) {
      let destroyed = 0;
      setItems((current) => {
        const retained = current.filter((item) => {
          const projectile =
            isHazardKind(item.kind) &&
            item.kind !== "rock" &&
            item.kind !== "spikes" &&
            item.kind !== "current";
          if (projectile) destroyed += 1;
          return !projectile;
        });
        return retained;
      });
      showAbilityNotice(
        `EVISCERATE · ${destroyed} PROJECTILE${destroyed === 1 ? "" : "S"} ERASED`,
        1100,
      );
      void audioEngine.playSfx("shield");
      return;
    }
    if (activeLegacyCharacter === "medic_vial") {
      const now = Date.now();
      if (
        (isVersusRun && vialUsedRef.current) ||
        (!isVersusRun && vialCooldownUntilRef.current > now)
      ) {
        showAbilityNotice("SWITCH ALLEGIANCE · RECHARGING", 750);
        return;
      }
      if (isVersusRun) vialUsedRef.current = true;
      else vialCooldownUntilRef.current = now + VIAL_ENDLESS_COOLDOWN_MS;
      vialAllegianceUntilRef.current = Date.now() + 30000;
      showAbilityNotice(
        "SWITCH ALLEGIANCE · OBSTACLE EFFECTS REVERSED · 30 SECONDS",
        1400,
      );
      setAbilityStateVersion((value) => value + 1);
      return;
    }
    if (activeLegacyCharacter === "trickster_mirage") {
      if (mirageActionBusyRef.current) {
        showAbilityNotice("MIRAGE INVASION · SYNCHRONIZING", 700);
        return;
      }
      const startingLane =
        state.current.lane === versusOpponentLane
          ? (getTrackLanes(activeLaneCount).find(
              (candidate) => candidate !== versusOpponentLane,
            ) ?? state.current.lane)
          : state.current.lane;
      const invasion = startMirageInvasion({
        isVersus: isVersusRun,
        wave,
        nowMs: Date.now(),
        mirageLane: startingLane,
        opponentLane: versusOpponentLane,
        lastUsedWave:
          mirageUsedWaveRef.current > 0 ? mirageUsedWaveRef.current : null,
      });
      if (!invasion.ok) {
        showAbilityNotice(
          invasion.reason === "versus-only"
            ? "MIRAGE INVASION · 1V1 ONLY"
            : "MIRAGE INVASION · USED THIS WAVE",
          900,
        );
        return;
      }
      if (isOnlineVersus && versusMatchRef.current) {
        const matchId = versusMatchRef.current;
        mirageActionBusyRef.current = true;
        setAbilityStateVersion((version) => version + 1);
        void supabase
          .rpc("activate_1v1_mirage", {
            p_match_id: matchId,
            p_lane_index: startingLane,
          })
          .then(({ data, error }) => {
            mirageActionBusyRef.current = false;
            if (versusMatchRef.current !== matchId) return;
            if (error) {
              setVersusResult(error.message);
              showAbilityNotice("MIRAGE INVASION · COULD NOT START", 1100);
              setAbilityStateVersion((version) => version + 1);
              return;
            }
            const now = Date.now();
            const restoredLane = Number.isInteger(data?.lane_index)
              ? Math.max(
                  0,
                  Math.min(activeLaneCount - 1, Number(data.lane_index)),
                )
              : startingLane;
            const opponentLane = Number.isInteger(data?.opponent_lane_index)
              ? Math.max(
                  0,
                  Math.min(
                    activeLaneCount - 1,
                    Number(data.opponent_lane_index),
                  ),
                )
              : versusOpponentLane;
            const serverInvasion: MirageInvasionState = {
              ...invasion.state,
              startedAtMs: parseServerTime(data?.started_at, now),
              endsAtMs: parseServerTime(data?.ends_at, now + 5000),
              mirageLane: restoredLane,
              opponentLane,
              damageDealt: Math.max(0, Number(data?.damage_dealt) || 0),
            };
            mirageUsedWaveRef.current = wave;
            mirageInvasionRef.current = serverInvasion;
            setMirageInvasion(serverInvasion);
            state.current.lane = restoredLane;
            setLane(restoredLane);
            setVersusOpponentLane(opponentLane);
            setVersusResult("");
            setAbilityStateVersion((version) => version + 1);
            showAbilityNotice(
              "MIRAGE INVASION · MATCH THE RIVAL'S LANE TO DEAL DAMAGE",
              1500,
            );
          });
        return;
      }
      mirageUsedWaveRef.current = wave;
      mirageInvasionRef.current = invasion.state;
      setMirageInvasion(invasion.state);
      if (startingLane !== state.current.lane) {
        state.current.lane = startingLane;
        setLane(startingLane);
        if (isOnlineVersus && versusMatchRef.current)
          void supabase.rpc("update_1v1_position", {
            p_match_id: versusMatchRef.current,
            p_lane_index: startingLane,
          });
      }
      setAbilityStateVersion((value) => value + 1);
      showAbilityNotice(
        "MIRAGE INVASION · MATCH THE RIVAL'S LANE TO DEAL DAMAGE",
        1500,
      );
      return;
    }
    if (activeLegacyCharacter === "runner_scout") {
      const now = Date.now();
      if (scoutInputWindowUntilRef.current > now) {
        scoutInputWindowUntilRef.current = 0;
        scoutSnowflakeHealReadyRef.current = true;
        scoutCooldownUntilRef.current = now + 50000;
        showAbilityNotice(
          "TIMED INPUT PERFECT · NEXT SNOWFLAKE HEALS 0.5 HP",
          1200,
        );
      } else if (scoutCooldownUntilRef.current <= now) {
        scoutInputWindowUntilRef.current = now + 1500;
        showAbilityNotice(
          "QUICKSTEP INPUT · PRESS E AGAIN WITHIN 1.5 SECONDS",
          1500,
        );
      } else showAbilityNotice("QUICKSTEP INPUT · RECHARGING", 700);
      return;
    }
    if (activeLegacyCharacter === "tank_drag") {
      if (
        dragUsedWaveRef.current === wave &&
        (!dragChainRef.current || dragChainRef.current.wave !== wave)
      ) {
        showAbilityNotice("CHAIN LEAP · USED THIS WAVE", 700);
        return;
      }
      if (!dragChainRef.current || dragChainRef.current.wave !== wave) {
        dragChainRef.current = { wave, lane: state.current.lane };
        showAbilityNotice(`CHAIN SET · LANE ${state.current.lane + 1}`, 850);
      } else {
        state.current.lane = dragChainRef.current.lane;
        setLane(dragChainRef.current.lane);
        if (isOnlineVersus && versusMatchRef.current)
          void supabase.rpc("update_1v1_position", {
            p_match_id: versusMatchRef.current,
            p_lane_index: dragChainRef.current.lane,
          });
        grantInvincibility(700);
        dragChainRef.current = null;
        dragUsedWaveRef.current = wave;
        showAbilityNotice("CHAIN RETURN · COLLISION-PROOF PULL", 1000);
      }
      setAbilityStateVersion((value) => value + 1);
      return;
    }
    if (activeLegacyCharacter === "misc_broker") {
      if (isOnlineVersus) {
        showAbilityNotice(
          "ONLINE 1V1 · ATTACK COINS SETTLE DIRECTLY THROUGH THE SERVER",
          1200,
        );
        return;
      }
      const result = claimBrokerCoinFund(
        brokerFundsRef.current,
        versusPointsRef.current,
      );
      if (result.claimed <= 0) {
        showAbilityNotice("COIN FUND · NOTHING TO CLAIM", 750);
        return;
      }
      brokerFundsRef.current = result.funds;
      versusPointsRef.current = result.attackPoints;
      setVersusPoints(result.attackPoints);
      setAbilityStateVersion((value) => value + 1);
      showAbilityNotice(
        `COIN FUND CLAIMED · +${result.claimed.toFixed(2)} ATTACK COINS`,
        1100,
      );
      return;
    }
    if (activeLegacyCharacter === "misc_tinker") {
      if (tinkerInspirationRef.current < 2) {
        showAbilityNotice(
          `INSPIRATION · ${tinkerInspirationRef.current}/2`,
          750,
        );
        return;
      }
      tinkerInspirationRef.current -= 2;
      setItems((current) => {
        const target = current
          .filter(
            (item) =>
              item.lane === state.current.lane &&
              isHazardKind(item.kind) &&
              item.kind !== "rock" &&
              item.y < 91,
          )
          .sort((left, right) => right.y - left.y)[0];
        return target
          ? current.filter((item) => item.id !== target.id)
          : current;
      });
      showAbilityNotice("HANDMADE SPIKE · FIRST PROJECTILE DESTROYED", 1000);
      return;
    }
    if (activeLegacyCharacter === "runner_ranger") {
      if (rangerCooldownUntilRef.current > Date.now()) {
        showAbilityNotice("PICKUP ZIP · RECHARGING", 700);
        return;
      }
      const target = itemsSnapshotRef.current
        .filter(
          (item) =>
            ["gem", "coin", "melon"].includes(item.kind) &&
            (!item.scheduledAt || item.scheduledAt <= Date.now()),
        )
        .sort((left, right) => right.y - left.y)[0];
      if (!target) {
        showAbilityNotice("PICKUP ZIP · NO PICKUP ON SCREEN", 700);
        return;
      }
      state.current.lane = target.lane;
      setLane(target.lane);
      grantInvincibility(300);
      rangerCooldownUntilRef.current = Date.now() + 20000;
      showAbilityNotice(`PICKUP ZIP · LANE ${target.lane + 1}`, 900);
      return;
    }
    if (activeLegacyCharacter === "misc_lantern") {
      if (lanternCooldownUntilRef.current > Date.now()) {
        showAbilityNotice("FLASH OF LIGHT · RECHARGING", 700);
        return;
      }
      obstacleFreezeUntilRef.current = Date.now() + 2000;
      lanternCooldownUntilRef.current = Date.now() + 10000;
      showAbilityNotice(
        "FLASH OF LIGHT · ALL HAZARDS FROZEN FOR 2 SECONDS",
        1100,
      );
      return;
    }
    if (activeLegacyCharacter === "misc_weaver") {
      if (weaverSnowflakeCountRef.current < 5) {
        showAbilityNotice(
          `THREAD · ${weaverSnowflakeCountRef.current}/5 SNOWFLAKES`,
          750,
        );
        return;
      }
      weaverJacketRef.current = true;
      weaverSnowflakeCountRef.current = 0;
      weaverHealWaveRef.current = wave;
      weaverHealedAmountRef.current = 0;
      showAbilityNotice("THAWING JACKET · SNOWFLAKE IMMUNITY ACTIVE", 1100);
      return;
    }
    if (activeLegacyCharacter === "misc_catalyst") {
      setItems((current) =>
        current.map((item) =>
          ["gem", "coin", "melon"].includes(item.kind) &&
          (!item.scheduledAt || item.scheduledAt <= Date.now())
            ? { ...item, lane: state.current.lane, y: 90 }
            : item,
        ),
      );
      showAbilityNotice("FLUX PULL · ALL PICKUPS COLLECTED", 1000);
      return;
    }
    if (activeLegacyCharacter === "misc_harvester") {
      const entries = Object.entries(harvesterCountsRef.current) as Array<
        [keyof typeof harvesterCountsRef.current, number]
      >;
      const [source, amount] = entries.sort(
        (left, right) => right[1] - left[1],
      )[0];
      if (amount < 10 || harvesterCooldownUntilRef.current > Date.now()) {
        showAbilityNotice("HARVEST · NEED 10 OF ONE PICKUP TYPE", 800);
        return;
      }
      harvesterCooldownUntilRef.current =
        Date.now() + (amount >= 50 && source === "melons" ? 45000 : 30000);
      if (source === "gems") {
        grantInvincibility(amount >= 50 ? 20000 : 10000);
        showAbilityNotice(
          `GEM HARVEST · DEFLECTION ${amount >= 50 ? 20 : 10} SECONDS`,
          1100,
        );
      } else if (source === "melons") {
        setItems((current) => {
          if (amount >= 50)
            return current.filter((item) => !isHazardKind(item.kind));
          const closest = new Map<number, Item>();
          current.forEach((item) => {
            if (!isHazardKind(item.kind)) return;
            const old = closest.get(item.lane);
            if (!old || item.y > old.y) closest.set(item.lane, item);
          });
          const ids = new Set(
            Array.from(closest.values()).map((item) => item.id),
          );
          return current.filter((item) => !ids.has(item.id));
        });
        showAbilityNotice("MELON HARVEST · LANE FRONTS CLEARED", 1100);
      } else {
        versusPointsRef.current += amount >= 50 ? 20 : 10;
        setVersusPoints(versusPointsRef.current);
        showAbilityNotice(
          `COIN HARVEST · +${amount >= 50 ? 20 : 10} ATTACK COINS`,
          1000,
        );
      }
      return;
    }
    if (
      hasCharacterAbility("medic_lifeline") &&
      lifelineHookUsesRef.current < 3
    ) {
      setPaused(true);
      setAbilityChoice({ kind: "lifeline-lane" });
      showAbilityNotice("RESCUE HOOK · CHOOSE ANOTHER LANE", 1000);
      return;
    }
    if (hasCharacterAbility("medic_reserve") && reserveHealStoredRef.current) {
      reserveHealStoredRef.current = false;
      const healed = Math.min(maxHearts, state.current.hearts + 0.5);
      state.current.hearts = healed;
      setHearts(healed);
      setAbilityStateVersion((value) => value + 1);
      showAbilityNotice("RESERVE DOSE · +0.5 HP", 950);
      return;
    }
    if (hasCharacterAbility("medic_tonic") && tonicPotion > 0) {
      if (reviveFlyingRef.current) {
        showAbilityNotice("FLIGHT PREVENTS ALL HEALING", 900);
        return;
      }
      const healed = Math.min(maxHearts, state.current.hearts + tonicPotion);
      state.current.hearts = healed;
      setHearts(healed);
      showAbilityNotice(`POTION · +${tonicPotion} HP`, 950);
      setTonicPotion(0);
      return;
    }
    if (
      hasCharacterAbility("medic_sprout") &&
      sproutSeedWaveRef.current !== wave
    ) {
      let planted = false;
      setItems((current) => {
        const activeSeeds = current.filter(
          (item) => (item.seededUntilWave ?? 0) >= wave,
        ).length;
        if (activeSeeds >= 2) return current;
        const target = current
          .filter(
            (item) =>
              isHazardKind(item.kind) &&
              item.kind !== "barrel" &&
              item.y >= -10 &&
              item.y < 91 &&
              !item.seededUntilWave,
          )
          .sort((left, right) => {
            const lanePriority =
              Number(right.lane === state.current.lane) -
              Number(left.lane === state.current.lane);
            return lanePriority || right.y - left.y;
          })[0];
        if (!target) return current;
        planted = true;
        return current.map((item) =>
          item.id === target.id ? { ...item, seededUntilWave: wave + 2 } : item,
        );
      });
      if (planted) sproutSeedWaveRef.current = wave;
      showAbilityNotice(
        planted
          ? "SEED WARD · DAMAGE -0.5 HP"
          : "SEED WARD · NO VALID OBSTACLE",
        950,
      );
      return;
    }
    showAbilityNotice(
      hasCharacterAbility("medic_tonic")
        ? "BREW A POTION FROM THE LEFT-SIDE MENU"
        : "NO ACTIVE ABILITY READY",
      800,
    );
  }, [
    abilityChoice,
    activeLaneCount,
    activeCharacter,
    activeLegacyCharacter,
    setScore,
    applyVersusTimeStopState,
    grantInvincibility,
    hasCharacterAbility,
    isOnlineVersus,
    isVersusRun,
    maxHearts,
    mimicSelectedAbilities,
    museGame,
    museReward,
    pulseGame,
    showAbilityNotice,
    tonicPotion,
    versusIntermissionReady,
    versusPhase,
    versusOpponentLane,
    wave,
    mastered,
    flairEffects.dashCooldownReduction,
    recordMastery,
  ]);
  const performSmokeAction = useCallback(async (heldSeconds:number,actionId=crypto.randomUUID()) => {
    if(activeLegacyCharacter!=="trickster_smoke"||!state.current.running||state.current.paused||state.current.wavePause||smokeBusyRef.current)return;
    const runtime=masteryRuntimeRef.current;
    const matchId=versusMatchRef.current;
    const userId=userIdRef.current;
    const generation=authSessionGenerationRef.current;
    const isAttack=isVersusRun&&heldSeconds>=3;
    if(runtime.elapsed<runtime.smokeCooldownUntil||mastered&&runtime.smokeBombs<=0){showAbilityNotice(mastered&&runtime.smokeBombs<=0?"SMOKE · NO BOMBS LEFT THIS WAVE":"SMOKE BOMB · RECHARGING",800);return;}
    const occupied=new Set(itemsSnapshotRef.current.filter(item=>isHazardKind(item.kind)&&item.y>=42&&item.y<=104).map(item=>item.lane));
    const safeLanes=getTrackLanes(activeLaneCount).filter(candidate=>!occupied.has(candidate));
    if(!isAttack&&safeLanes.length===0){showAbilityNotice("SMOKE · NO SAFE LANE YET",800);return;}
    let strength:SmokeStrength|null=null;
    if(isOnlineVersus&&matchId){
      smokeBusyRef.current=true;
      smokeMutationVersionRef.current++;
      try{
        const {data,error}=await supabase.rpc("use_mastery_smoke",{p_match_id:matchId,p_hold_seconds:isAttack?(mastered&&heldSeconds>=10?10:mastered&&heldSeconds>=5?5:3):0,p_action_id:actionId});
        if(versusMatchRef.current!==matchId||userIdRef.current!==userId||authSessionGenerationRef.current!==generation||masteryRuntimeRef.current!==runtime)return;
        if(error){showAbilityNotice(error.message.toUpperCase(),1300);return;}
        if(mastered)runtime.smokeBombs=Math.max(0,Math.min(3,Number(data?.bombs_remaining) || 0));
        const cooldown=Date.parse(String(data?.cooldown_until??""));
        runtime.smokeCooldownUntil=runtime.elapsed+Math.max(0,Number.isFinite(cooldown)?(cooldown-Date.now())/1000:isAttack?20:5);
        strength=isAttack?data?.strength??"mild":null;
      }catch{if(masteryRuntimeRef.current===runtime)showAbilityNotice("SMOKE COULD NOT SYNC · TRY AGAIN",1100);return;}
      finally{if(masteryRuntimeRef.current===runtime){smokeBusyRef.current=false;smokeMutationVersionRef.current++;}}
    }else{
      const spent=spendLocalSmoke(runtime,mastered,heldSeconds,isVersusRun);
      if(!spent){showAbilityNotice("SMOKE · NOT ENOUGH BOMBS",900);return;}
      strength=spent.attack?.strength??null;
    }
    smokeCooldownUntilRef.current=Date.now()+Math.max(0,runtime.smokeCooldownUntil-runtime.elapsed)*1000;
    if(isAttack){
      // Practice uses the same spend/cooldown rules; the bot's next dodge is delayed by smoke.
      if(isBotPractice)botSmokeUntilRef.current=Date.now()+10000;
      recordMastery({type:"smoke",opponent:true});
      showAbilityNotice(`SMOKE SENT · ${strength?.toUpperCase()}${mastered?` · ${runtime.smokeBombs} BOMBS LEFT`:""}`,1300);
    }else{
      const originalLane=state.current.lane;
      const latestItems=itemsSnapshotRef.current;
      const latestOccupied=new Set(latestItems.filter(item=>isHazardKind(item.kind)&&item.y>=42&&item.y<=104).map(item=>item.lane));
      const latestSafe=getTrackLanes(activeLaneCount).filter(candidate=>!latestOccupied.has(candidate));
      if(!latestSafe.length){showAbilityNotice("SMOKE · NO SAFE LANDING · SHIELD DEPLOYED",1000);grantInvincibility(350);return;}
      const timeToImpact=smokeNearMissSeconds(latestItems,originalLane,item=>item.id===undefined?0:masteryItemVelocityRef.current.get(item.id)??0,kind=>isHazardKind(kind as Kind));
      const alternatives=latestSafe.filter(candidate=>candidate!==originalLane);
      const destination=(alternatives.length?alternatives:latestSafe)[Math.floor(Math.random()*(alternatives.length||latestSafe.length))];
      state.current.lane=destination;setLane(destination);grantInvincibility(350);
      if(isOnlineVersus&&matchId)void supabase.rpc("update_1v1_position",{p_match_id:matchId,p_lane_index:destination});
      recordMastery({type:"smoke",timeToImpact:destination!==originalLane?timeToImpact:undefined});
      showAbilityNotice(`SMOKE BOMB · LANE ${destination+1}${mastered?` · ${runtime.smokeBombs} BOMBS LEFT`:""}`,1000);
    }
    setAbilityStateVersion(value=>value+1);
  },[activeCharacter,activeLaneCount,grantInvincibility,isBotPractice,isOnlineVersus,isVersusRun,mastered,recordMastery,showAbilityNotice]);
  performSmokeActionRef.current=performSmokeAction;
  const beginSmokeHold = useCallback(()=>{
    if(activeLegacyCharacter!=="trickster_smoke"||!isVersusRun||smokeChargeRef.current||!state.current.running||state.current.paused||state.current.wavePause)return false;
    const actionId=crypto.randomUUID(),matchId=versusMatchRef.current,userId=userIdRef.current,runtime=masteryRuntimeRef.current,generation=authSessionGenerationRef.current;
    const pending=isOnlineVersus&&matchId?Promise.resolve().then(()=>supabase.rpc("begin_mastery_smoke_charge",{p_match_id:matchId,p_action_id:actionId})).then(({error})=>{
      if(error&&versusMatchRef.current===matchId&&userIdRef.current===userId)showAbilityNotice(error.message.toUpperCase(),1200);
      return !error&&versusMatchRef.current===matchId&&userIdRef.current===userId&&masteryRuntimeRef.current===runtime&&authSessionGenerationRef.current===generation;
    }).catch(()=>{if(masteryRuntimeRef.current===runtime)showAbilityNotice("SMOKE CHARGE COULD NOT SYNC · TRY AGAIN",1100);return false;}):Promise.resolve(true);
    smokeChargeRef.current={actionId,startedAt:runtime.elapsed,matchId,userId,generation,runtime,pending};
    showAbilityNotice(mastered?"HOLD E · 3s MILD / 5s GREY / 10s HEAVY":"HOLD E 3s TO THROW MILD SMOKE",1100);return true;
  },[activeCharacter,isOnlineVersus,isVersusRun,mastered,showAbilityNotice]);
  const releaseSmokeHold = useCallback(()=>{
    const charge=smokeChargeRef.current;if(!charge)return;
    smokeChargeRef.current=null;
    const held=Math.max(0,masteryRuntimeRef.current.elapsed-charge.startedAt);
    void charge.pending.then(ok=>{if(ok&&versusMatchRef.current===charge.matchId&&userIdRef.current===charge.userId&&authSessionGenerationRef.current===charge.generation&&masteryRuntimeRef.current===charge.runtime)void performSmokeActionRef.current?.(held,charge.actionId);});
  },[]);
  const triggerStrideFocus = useCallback(()=>{
    if(activeLegacyCharacter!=="runner_stride"||!mastered||!state.current.running||state.current.paused||state.current.wavePause)return;
    const now=masteryRuntimeRef.current.elapsed;
    if(strideFocusCooldownRef.current>now){showAbilityNotice("STRIDE F · RECHARGING",750);return;}
    strideFocusUntilRef.current=now+15;strideFocusCooldownRef.current=now+30;
    showAbilityNotice("STRIDE F · 0.3 SECOND DODGE SHIELDS · 15 SECONDS",1100);
    setAbilityStateVersion(value=>value+1);
  },[activeCharacter,mastered,showAbilityNotice]);
  const submitMuseInput = useCallback((pressed: string) => {
    const normalized = pressed.toUpperCase();
    if (!["A", "S", "D", "F"].includes(normalized)) return;
    setMuseGame((current) => {
      if (!current || current.hits >= MUSE_RHYTHM_MAX_HITS) return current;
      const keys = ["A", "S", "D", "F"] as const;
      let nextPrompt = keys[Math.floor(Math.random() * keys.length)];
      if (nextPrompt === current.prompt)
        nextPrompt = keys[(keys.indexOf(nextPrompt) + 1) % keys.length];
      const hits = clampMuseRhythmHits(
        current.hits + Number(normalized === current.prompt),
      );
      return {
        ...current,
        attempts: current.attempts + 1,
        hits,
        prompt: nextPrompt,
        endsAt: hits >= MUSE_RHYTHM_MAX_HITS ? Date.now() : current.endsAt,
      };
    });
    void audioEngine.playSfx("click");
  }, []);
  const consumeCometHeatfeast = useCallback(() => {
    if (activeLegacyCharacter !== "runner_comet" || !state.current.running) return;
    if (isOnlineVersus && versusMatchRef.current) {
      if (heatfeastConsumeBusyRef.current) return;
      const matchId = versusMatchRef.current;
      heatfeastConsumeBusyRef.current = true;
      void supabase
        .rpc("consume_1v1_heatfeast", {
          p_match_id: matchId,
          p_amount: 100,
        })
        .then(({ data, error }) => {
          heatfeastConsumeBusyRef.current = false;
          if (versusMatchRef.current !== matchId) return;
          if (error) {
            setVersusResult(error.message);
            showAbilityNotice("HEATFEAST · COULD NOT CONSUME", 1000);
            return;
          }
          applyHeatfeastPayload(data, waveRef.current);
          const amount = Math.max(0, Number(data?.amount) || 0);
          showAbilityNotice(
            amount > 0
              ? `HEATFEAST · CONSUMED ${Math.floor(amount)} · ${Math.floor(Number(data?.consumed) || 0)} TOTAL`
              : "HEATFEAST · NOTHING AVAILABLE THIS WAVE",
            1400,
          );
          if (amount > 0) void audioEngine.playSfx("shield");
        });
      return;
    }
    const result = consumeHeatfeast(
      heatfeastStateRef.current,
      waveRef.current,
      100,
    );
    if (result.amount <= 0) {
      showAbilityNotice(
        heatfeastStateRef.current.stored <= 0
          ? "HEATFEAST · NO STORED ATTACK COINS"
          : "HEATFEAST · 100 CONSUMPTION LIMIT REACHED THIS WAVE",
        1000,
      );
      return;
    }
    heatfeastStateRef.current = result.state;
    setHeatfeastState(result.state);
    setAbilityStateVersion((value) => value + 1);
    showAbilityNotice(
      `HEATFEAST · CONSUMED ${Math.floor(result.amount)} · ${Math.floor(result.state.consumed)} TOTAL`,
      1400,
    );
    void audioEngine.playSfx("shield");
  }, [
    activeCharacter,
    applyHeatfeastPayload,
    isOnlineVersus,
    showAbilityNotice,
  ]);
  const removeCometNaturalHazard = useCallback(
    async (kind: Kind) => {
      if (
        abilityChoice?.kind !== "comet-remove" ||
        !abilityChoice.options.includes(kind) ||
        activeLegacyCharacter !== "runner_comet"
      )
        return;
      const cost = getCometNaturalRemovalPrice(
        kind as "barrel" | "log" | "snowflake" | "car" | "spikes" | "rock",
        heatfeastStateRef.current.consumed,
      );
      if (versusPointsRef.current < cost) {
        setVersusResult("NOT ENOUGH ATTACK COINS");
        return;
      }
      if (isOnlineVersus) {
        const matchId = versusMatchRef.current;
        if (!matchId || cometRemovalBusyRef.current) return;
        cometRemovalBusyRef.current = true;
        setAbilityStateVersion((version) => version + 1);
        const purchaseId = `comet:${matchId}:${waveRef.current}:${kind}:${createVersusPickupNonce()}`;
        const { data, error } = await supabase.rpc(
          "purchase_1v1_comet_removal",
          {
            p_match_id: matchId,
            p_purchase_id: purchaseId,
            p_obstacle_type: kind,
          },
        );
        cometRemovalBusyRef.current = false;
        if (versusMatchRef.current !== matchId) return;
        if (error) {
          setVersusResult(error.message);
          setAbilityStateVersion((version) => version + 1);
          return;
        }
        applyAuthoritativeVersusPoints(data?.remaining_points);
        applyHeatfeastPayload(data?.heatfeast, waveRef.current);
        const receiptId = String(data?.receipt_id ?? "");
        const spawnWave = Number(data?.spawn_wave);
        if (receiptId && Number.isFinite(spawnWave))
          cometRemovalReceiptsRef.current = [
            ...cometRemovalReceiptsRef.current.filter(
              (receipt) => receipt.receiptId !== receiptId,
            ),
            {
              receiptId,
              kind: kind as CometRemovalReceipt["kind"],
              wave: Math.max(1, Math.floor(spawnWave)),
            },
          ];
        setVersusResult(
          `${kind.toUpperCase()} REMOVAL QUEUED · ${Number(data?.point_cost) || cost} COINS SPENT`,
        );
        setAbilityStateVersion((version) => version + 1);
        void audioEngine.playSfx("click");
        return;
      }
      versusPointsRef.current -= cost;
      setVersusPoints(versusPointsRef.current);
      const queued =
        cometRemovalQueueRef.current.wave === abilityChoice.targetWave
          ? cometRemovalQueueRef.current.counts
          : {};
      cometRemovalQueueRef.current = {
        wave: abilityChoice.targetWave,
        counts: { ...queued, [kind]: (queued[kind] ?? 0) + 1 },
      };
      const nextHeat = addHeatfeastSpending(heatfeastStateRef.current, cost);
      heatfeastStateRef.current = nextHeat;
      setHeatfeastState(nextHeat);
      setAbilityStateVersion((value) => value + 1);
      setVersusResult(
        `${kind.toUpperCase()} REMOVAL QUEUED · ${cost} COINS SPENT`,
      );
      void audioEngine.playSfx("click");
    },
    [
      abilityChoice,
      activeCharacter,
      applyAuthoritativeVersusPoints,
      applyHeatfeastPayload,
      isOnlineVersus,
    ],
  );
  const hexVoidEndsAt = hexVoid?.endsAt ?? 0;
  useEffect(() => {
    if (hexVoidEndsAt <= 0) return;
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, hexVoidEndsAt - Date.now());
      if (remaining > 0) {
        setHexVoid((current) =>
          current?.endsAt === hexVoidEndsAt
            ? { ...current, remaining }
            : current,
        );
        return;
      }
      window.clearInterval(timer);
      setHexVoid((current) =>
        current?.endsAt === hexVoidEndsAt ? null : current,
      );
      if (state.current.running) setPaused(false);
      showAbilityNotice("VOID REALM CLOSED · WAVE CLOCK RESUMED", 1200);
    }, 100);
    return () => window.clearInterval(timer);
  }, [hexVoidEndsAt, showAbilityNotice]);
  const collectVoidTarget = useCallback(() => {
    if (!hexVoid || hexVoid.encounter !== "damned") return;
    const result = collectHexDamnedForVoid(
      hexStateRef.current,
      hexVoidCollectedRef.current,
      1,
    );
    if (result.gained <= 0) {
      showAbilityNotice(
        `VOID LIMIT REACHED · ${HEX_DAMNATION_PER_VOID_CAP} DAMNATION THIS VISIT`,
        900,
      );
      return;
    }
    hexVoidCollectedRef.current = result.collectedThisVoid;
    hexStateRef.current = result.state;
    setHexState(result.state);
    setHexVoid((current) =>
      current ? { ...current, collected: result.collectedThisVoid } : current,
    );
    setAbilityStateVersion((value) => value + 1);
    showAbilityNotice(
      `DAMNED COLLECTED · ${result.collectedThisVoid}/${HEX_DAMNATION_PER_VOID_CAP} · ${result.state.damnation} TOTAL`,
      650,
    );
    void audioEngine.playSfx("gem");
  }, [hexVoid, showAbilityNotice]);
  const submitHexHadesInput = useCallback(
    (pressed: string) => {
      if (!hexVoid || hexVoid.encounter !== "hades") return;
      const normalized = pressed.toUpperCase();
      if (!HEX_HADES_RUNES.includes(normalized as HexHadesRune)) return;
      const result = resolveHexHadesInput(
        {
          dodges: hexVoid.hadesDodges,
          misses: hexVoid.hadesMisses,
          prompt: hexVoid.hadesPrompt,
          nextDodgeAtMs: hexVoid.hadesNextDodgeAt,
        },
        normalized,
        Date.now(),
        getNextHexHadesRune(hexVoid.hadesPrompt),
      );
      if (result.outcome === "waiting") return;
      if (result.outcome === "lost") {
        setHexVoid(null);
        setPaused(false);
        showAbilityNotice(
          `HADES WON · ${HEX_HADES_MAX_MISSES} MISSES · WAVE RESUMED`,
          1500,
        );
        void audioEngine.playSfx("hit");
        return;
      }
      setHexVoid((current) =>
        current?.encounter === "hades"
          ? {
              ...current,
              hadesDodges: result.challenge.dodges,
              hadesMisses: result.challenge.misses,
              hadesPrompt: result.challenge.prompt,
              hadesNextDodgeAt: result.challenge.nextDodgeAtMs,
            }
          : current,
      );
      showAbilityNotice(
        result.outcome === "won"
          ? "HADES EXPOSED · DESTROY THE VOID REALM"
          : result.outcome === "dodged"
            ? `HADES DODGED · ${result.challenge.dodges}/${HEX_HADES_REQUIRED_DODGES}`
            : `HADES HIT · ${result.challenge.misses}/${HEX_HADES_MAX_MISSES} MISSES`,
        result.outcome === "won" ? 1200 : 500,
      );
      void audioEngine.playSfx(result.outcome === "missed" ? "hit" : "move");
    },
    [hexVoid, showAbilityNotice],
  );
  const defeatHexHades = useCallback(() => {
    if (
      !hexVoid ||
      hexVoid.encounter !== "hades" ||
      hexVoid.hadesDodges < HEX_HADES_REQUIRED_DODGES
    )
      return;
    const godState = becomeHexGod(hexStateRef.current);
    hexStateRef.current = godState;
    setHexState(godState);
    state.current.hearts = godState.godMaxHearts;
    setHearts(godState.godMaxHearts);
    setHexVoid(null);
    setPaused(false);
    setAbilityStateVersion((value) => value + 1);
    showAbilityNotice("HADES DEFEATED · VOID GOD AWAKENED · MAX HP 5", 2200);
    void audioEngine.playSfx("shield");
  }, [hexVoid, showAbilityNotice]);
  const throwHexChakram = useCallback(() => {
    if (
      !hasCharacterAbility("trickster_hex") ||
      !state.current.running ||
      state.current.paused ||
      state.current.wavePause
    )
      return;
    const now = Date.now();
    if (hexChakramCooldownUntilRef.current > now) {
      showAbilityNotice(
        `VOID CHAKRAM · ${Math.ceil((hexChakramCooldownUntilRef.current - now) / 1000)}s COOLDOWN`,
        700,
      );
      return;
    }
    const candidates = itemsSnapshotRef.current
      .filter((item) => isHazardKind(item.kind) && item.y >= -10 && item.y < 91)
      .map((item) => ({
        id: item.id,
        lane: item.lane,
        distanceAhead: 91 - item.y,
      }));
    const result = resolveHexChakram(
      candidates,
      state.current.lane,
      isVersusRun,
    );
    if (!result.target) {
      showAbilityNotice("VOID CHAKRAM · NO OBSTACLE IN THIS LANE", 800);
      return;
    }
    const target = itemsSnapshotRef.current.find(
      (item) => item.id === result.target?.id,
    );
    if (!target) return;
    hexChakramCooldownUntilRef.current = now + HEX_CHAKRAM_COOLDOWN_MS;
    setAbilityStateVersion((value) => value + 1);
    itemsSnapshotRef.current = itemsSnapshotRef.current.filter(item => item.id !== target.id);
    setItems(itemsSnapshotRef.current);
    if (isBotPractice) {
      const attackKind =
        target.kind === "spikes" ? "spike" : (target.kind as AttackId);
      playerAttacksAgainstBotRef.current.push(
        ...Array.from(
          { length: result.sentCopiesToOpponent },
          () => attackKind,
        ),
      );
    }
    showAbilityNotice(
      isBotPractice
        ? `VOID CHAKRAM · ${target.kind.toUpperCase()} ERASED · ×${result.sentCopiesToOpponent} SENT`
        : `VOID CHAKRAM · ${target.kind.toUpperCase()} ERASED`,
      1100,
    );
    void audioEngine.playSfx("shield");
  }, [
    hasCharacterAbility,
    isBotPractice,
    isVersusRun,
    showAbilityNotice,
  ]);
  useEffect(() => {
    if (
      !mirageInvasionRef.current ||
      activeLegacyCharacter !== "trickster_mirage" ||
      !state.current.running
    )
      return;
    const timer = window.setInterval(
      () => {
        const current = mirageInvasionRef.current;
        if (!current) return;
        if (isOnlineVersus && versusMatchRef.current) {
          if (mirageDamageBusyRef.current) return;
          const matchId = versusMatchRef.current;
          mirageDamageBusyRef.current = true;
          void supabase
            .rpc("apply_1v1_mirage_damage", {
              p_match_id: matchId,
              // This is only a poll hint. Supabase derives every due 500ms tick
              // from server-owned lane positions and timestamps.
              p_damage: 1,
            })
            .then(({ data, error }) => {
              mirageDamageBusyRef.current = false;
              if (versusMatchRef.current !== matchId) return;
              if (error) {
                setVersusResult("MIRAGE ABILITY DATABASE SETUP IS MISSING");
                mirageInvasionRef.current = null;
                setMirageInvasion(null);
                return;
              }
              const selfHearts = Number(data?.self_hearts);
              if (Number.isFinite(selfHearts)) {
                state.current.hearts = Math.max(0, selfHearts);
                setHearts(state.current.hearts);
              }
              const opponentHearts = Number(data?.opponent_hearts);
              if (Number.isFinite(opponentHearts))
                setVersusOpponentHearts(Math.max(0, opponentHearts));
              const damageApplied = Math.max(
                0,
                Number(data?.damage_applied) || 0,
              );
              if (damageApplied > 0)
                showAbilityNotice(
                  `MIRAGE HIT · RIVAL -${damageApplied} HP`,
                  550,
                );
              if (data?.active === false) {
                mirageInvasionRef.current = null;
                setMirageInvasion(null);
                showAbilityNotice("MIRAGE RETURN · -1 HP", 1100);
                setAbilityStateVersion((version) => version + 1);
                return;
              }
              const nextInvasion: MirageInvasionState = {
                ...current,
                endsAtMs: parseServerTime(data?.ends_at, current.endsAtMs),
                mirageLane: state.current.lane,
                opponentLane: versusOpponentLane,
                damageDealt: current.damageDealt + damageApplied,
              };
              mirageInvasionRef.current = nextInvasion;
              setMirageInvasion(nextInvasion);
              setAbilityStateVersion((version) => version + 1);
            });
          return;
        }
        const step = advanceMirageInvasion(current, {
          nowMs: Date.now(),
          mirageLane: state.current.lane,
          opponentLane: versusOpponentLane,
        });
        mirageInvasionRef.current = step.state;
        setMirageInvasion(step.state);
        if (step.opponentDamage > 0) {
          if (isBotPractice) {
            const nextOpponentHearts = Math.max(
              0,
              versusOpponentHearts - step.opponentDamage,
            );
            setVersusOpponentHearts(nextOpponentHearts);
            showAbilityNotice(
              `MIRAGE HIT · RIVAL -${step.opponentDamage} HP`,
              550,
            );
            if (nextOpponentHearts <= 0) {
              setVersusResult("PRACTICE VICTORY · MIRAGE INVASION");
              setVersusPhase("finished");
              setVersusIntermissionReady(false);
              setRunning(false);
              setOver(true);
            }
          }
        }
        if (step.selfDamage > 0) {
          window.clearInterval(timer);
          mirageInvasionRef.current = null;
          setMirageInvasion(null);
          applyCharacterSelfDamage(step.selfDamage, "MIRAGE RETURN · -1 HP");
        }
        setAbilityStateVersion((value) => value + 1);
      },
      isOnlineVersus ? 200 : 100,
    );
    return () => window.clearInterval(timer);
  }, [
    activeCharacter,
    applyCharacterSelfDamage,
    isBotPractice,
    isOnlineVersus,
    mirageInvasion?.startedAtMs,
    showAbilityNotice,
    versusOpponentHearts,
    versusOpponentLane,
  ]);
  useEffect(() => {
    if (!isOnlineVersus || activeLegacyCharacter !== "runner_comet" || !running)
      return;
    const matchId = versusMatchRef.current;
    if (!matchId) return;
    let stopped = false;
    const pollSharedHeatfeast = async () => {
      const { data, error } = await supabase.rpc("get_1v1_ability_state", {
        p_match_id: matchId,
      });
      if (stopped || error || versusMatchRef.current !== matchId) return;
      const payload = (data ?? {}) as VersusAbilityStatePayload;
      applyHeatfeastPayload(payload.heatfeast, waveRef.current);
    };
    void pollSharedHeatfeast();
    const timer = window.setInterval(() => void pollSharedHeatfeast(), 1500);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [activeCharacter, applyHeatfeastPayload, isOnlineVersus, running]);
  const toggleManualPause = useCallback(() => {
    if (
      isOnlineVersus ||
      !state.current.running ||
      (state.current.paused && !state.current.pauseMenuOpen)
    )
      return;
    const nextOpen = !state.current.pauseMenuOpen;
    setPauseMenuOpen(nextOpen);
    setPaused(nextOpen);
    void audioEngine.playSfx("click");
    if (!nextOpen) void audioEngine.resume();
  }, [isOnlineVersus]);
  const resumeFromPause = () => {
    setPauseMenuOpen(false);
    setPaused(false);
    void audioEngine.playSfx("click");
    void audioEngine.resume();
  };
  const returnHomeFromPause = () => {
    void audioEngine.playSfx("click");
    resetGameToMenu();
  };
  const closeVersusChannel = () => {
    versusSnapshotRefreshRef.current?.close();
    versusSnapshotRefreshRef.current = null;
    versusHydrationIntentRef.current += 1;
    if (realtimeRef.current) {
      void supabase.removeChannel(realtimeRef.current);
      realtimeRef.current = null;
    }
    cloudflareRealtimeRef.current?.close();
    cloudflareRealtimeRef.current = null;
    setRealtimeMutationListener(null);
  };
  const acknowledgeSpawnedVersusAttacks = useCallback(
    async function acknowledgeSpawnedAttacks(
      matchId: string,
      attackIds: string[],
      attempt = 0,
    ) {
      if (attackIds.length === 0 || versusMatchRef.current !== matchId) return;
      const { error } = await supabase.rpc("acknowledge_1v1_attacks", {
        p_match_id: matchId,
        p_attack_ids: attackIds,
      });
      if (!error) {
        attackIds.forEach((attackId) =>
          spawnedAttackIdsRef.current.delete(attackId),
        );
        return;
      }
      if (attempt < 3 && versusMatchRef.current === matchId)
        setTimeout(
          () => void acknowledgeSpawnedAttacks(matchId, attackIds, attempt + 1),
          750 * (attempt + 1),
        );
    },
    [],
  );
  const subscribeToMatch = (matchId: string) => {
    closeVersusChannel();
    if (realtimeMode !== "supabase") {
      const actorId = userIdRef.current;
      const snapshotRefresh = createVersusSnapshotRefresh(
        async () => {
          await hydrateVersusStateRef.current?.(matchId, versusRunHydratedRef.current);
        },
        () =>
          versusMatchRef.current === matchId &&
          userIdRef.current === actorId,
      );
      versusSnapshotRefreshRef.current = snapshotRefresh;
      if (actorId) {
        const relay = new CloudflareVersusRealtime();
        cloudflareRealtimeRef.current = relay;
        setRealtimeMutationListener((functionName, args) => {
          if (
            cloudflareRealtimeRef.current !== relay ||
            args.p_match_id !== matchId
          )
            return;
          if (functionName === "update_1v1_position") {
            const lane = Number(args.p_lane_index);
            if (Number.isInteger(lane)) relay.sendMotion(lane);
            return;
          }
          relay.sendInvalidate(
            ["match", "players", "attacks", "ability", "gambit"],
            functionName,
          );
        });
        void relay.connect(
          matchId,
          () => userIdRef.current === actorId && versusMatchRef.current === matchId
            ? getRealtimeAccessToken(actorId)
            : null,
          {
            onInvalidate: () => {
              snapshotRefresh.request();
            },
            onOpponentLane: (laneIndex) => {
              if (versusMatchRef.current !== matchId) return;
              const laneCount = getMapRules(versusMapRef.current).laneCount;
              setVersusOpponentLane(
                Math.max(0, Math.min(laneCount - 1, laneIndex)),
              );
            },
            onPeerStatus: () => {
              snapshotRefresh.request();
            },
            onFallback: (message) => {
              if (
                realtimeMode === "cloudflare" &&
                versusMatchRef.current === matchId
              )
                setVersusResult(message.toUpperCase());
            },
          },
        );
      }
    }
    // Never subscribe to Supabase database events while Neon owns game data.
    // This guard is intentionally independent of the environment-mode parser.
    if (isNeonDataEnabled || realtimeMode === "cloudflare") return;
    const channel = supabase
      .channel(`skyway-1v1-${matchId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "multiplayer_attacks",
          filter: `match_id=eq.${matchId}`,
        },
        (payload) => {
          if (versusMatchRef.current !== matchId) return;
          const attack = payload.new as {
            id: string;
            target_user_id: string;
            obstacle_type: Kind | "spike";
            lane_index?: number | null;
            lane_group?: number | null;
            lane_position?: number | null;
            escape_lane_index?: number | null;
          };
          if (attack.target_user_id === userIdRef.current) {
            const kind = normalizeVersusObstacle(attack.obstacle_type);
            if (
              kind &&
              !incomingAttacksRef.current.some(
                (pending) => pending.id === attack.id,
              )
            )
              incomingAttacksRef.current.push({
                id: attack.id,
                kind,
                lane:
                  Number.isInteger(attack.lane_index) &&
                  attack.lane_index !== null
                    ? Number(attack.lane_index)
                    : undefined,
                laneGroup:
                  Number.isInteger(attack.lane_group) &&
                  attack.lane_group !== null
                    ? Number(attack.lane_group)
                    : undefined,
                lanePosition:
                  Number.isInteger(attack.lane_position) &&
                  attack.lane_position !== null
                    ? Number(attack.lane_position)
                    : undefined,
                escapeLane:
                  Number.isInteger(attack.escape_lane_index) &&
                  attack.escape_lane_index !== null
                    ? Number(attack.escape_lane_index)
                    : undefined,
              });
          }
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "multiplayer_players",
          filter: `match_id=eq.${matchId}`,
        },
        (payload) => {
          if (versusMatchRef.current !== matchId) return;
          const player = payload.new as {
            user_id: string;
            hearts: number;
            status: string;
            score?: number;
            current_wave_mushrooms?: number;
            obstacle_points?: number;
            username?: string;
            zenith_time_stop_until?: string | null;
            zenith_time_stop_used?: boolean;
            obstacle_speed_multiplier?: number;
            lane_index?: number | null;
            mirage_active_until?: string | null;
            mirage_exit_damage_applied?: boolean;
          };
          if (player.user_id === userIdRef.current) {
            applyVersusTimeStopState(player, true);
            return;
          }
          setVersusOpponentHearts(Number(player.hearts));
          const rivalScore = readMatchScore(player.score);
          if (rivalScore !== undefined) setVersusOpponentScore(rivalScore);
          if (Number.isFinite(Number(player.current_wave_mushrooms)))
            setVersusOpponentMushrooms(
              Math.max(0, Number(player.current_wave_mushrooms)),
            );
          if (player.username) setVersusOpponent(player.username);
          if (Number.isInteger(player.lane_index))
            setVersusOpponentLane(
              Math.max(
                0,
                Math.min(activeLaneCount - 1, Number(player.lane_index)),
              ),
            );
          const opponentMirageEndsAt = parseServerTime(
            player.mirage_active_until,
            0,
          );
          setVersusOpponentMirageUntil(
            opponentMirageEndsAt > Date.now() &&
              !player.mirage_exit_damage_applied
              ? opponentMirageEndsAt
              : 0,
          );
          if (player.status === "eliminated") {
            setVersusOpponentHearts(0);
            if (!versusSelfEliminatedRef.current)
              setVersusResult("RIVAL FINISHED · KEEP RUNNING FOR SCORE");
          }
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "multiplayer_matches",
          filter: `id=eq.${matchId}`,
        },
        (payload) => {
          if (versusMatchRef.current !== matchId) return;
          const previousMatch = payload.old as {
            status?: string;
            intermission_ends_at?: string | null;
          };
          const match = payload.new as {
            status: string;
            winner_user_id: string | null;
            is_draw?: boolean;
            intermission_ends_at?: string | null;
          };
          if (match.status === "finished" || match.status === "cancelled") {
            versusFinishedRef.current = true;
            forgetActiveVersusSession();
            setVersusResult(
              match.status === "cancelled"
                ? "MATCH CANCELLED"
                : match.is_draw
                  ? "DRAW"
                  : match.winner_user_id === userIdRef.current
                    ? "VICTORY"
                    : "DEFEAT",
            );
            setVersusPhase("finished");
            setVersusIntermissionReady(false);
            setRunning(false);
            setOver(true);
            void hydrateVersusStateRef.current?.(matchId, true);
            return;
          }
          if (match.status === "intermission") {
            const enteredIntermission = previousMatch.status !== "intermission";
            const deadlineChanged =
              previousMatch.intermission_ends_at !== match.intermission_ends_at;
            if (!enteredIntermission && !deadlineChanged) return;
            const remaining = secondsUntil(
              match.intermission_ends_at,
              VERSUS_INTERMISSION_SECONDS,
            );
            setVersusCountdown(remaining);
            setVersusPhase("intermission");
            setVersusIntermissionReady(true);
            setPaused(true);
            setVersusResult(
              remaining > 0 ? "INTERMISSION" : "STARTING NEXT WAVE",
            );
            void enqueueVersusStateSync(async () => {
              await hydrateVersusState(matchId, versusRunHydratedRef.current);
            });
            return;
          }
          if (
            match.status === "playing" &&
            (previousMatch.status === "intermission" ||
              previousMatch.status === "countdown")
          ) {
            if (versusTransitionBusyRef.current) {
              versusHydrationIntentRef.current += 1;
              return;
            }
            const preserveRunState = versusRunHydratedRef.current;
            void hydrateVersusState(
              matchId,
              preserveRunState,
              !preserveRunState && previousMatch.status === "countdown",
            );
          }
        },
      )
      .subscribe();
    realtimeRef.current = channel;
  };
  const hydrateVersusAbilityState = async (
    matchId: string,
    characterKey: CharacterKey,
    restoredWave: number,
    laneCount: number,
  ) => {
    const intent = versusHydrationIntentRef.current;
    const actorId = userIdRef.current;
    const current = () => versusMatchRef.current === matchId &&
      userIdRef.current === actorId && versusHydrationIntentRef.current === intent;
    if (characterKey === "trickster_gambit") {
      const gambit = await supabase.rpc("get_1v1_gambit_state", {
        p_match_id: matchId,
      });
      if (!current()) return;
      if (gambit.error)
        setVersusResult("COUNTING CARDS SYNC INTERRUPTED · RETRYING");
      else applyOnlineGambitPayload((gambit.data ?? {}) as OnlineGambitPayload);
    }
    const { data, error } = await supabase.rpc("get_1v1_ability_state", {
      p_match_id: matchId,
    });
    if (!current()) return;
    if (error) {
      if (
        characterKey === "runner_comet" ||
        characterKey === "trickster_mirage"
      )
        setVersusResult("CHARACTER ABILITY SYNC INTERRUPTED · RETRYING");
      return;
    }
    const payload = (data ?? {}) as VersusAbilityStatePayload;
    applyHeatfeastPayload(payload.heatfeast, restoredWave);
    cometRemovalReceiptsRef.current = (
      payload.pending_comet_removals ?? []
    ).flatMap((receipt): CometRemovalReceipt[] => {
      const kind = normalizeVersusObstacle(receipt.obstacle_type);
      const receiptId = String(receipt.receipt_id ?? "");
      const receiptWave = Number(receipt.spawn_wave);
      if (
        !receiptId ||
        !kind ||
        kind === "current" ||
        !Number.isFinite(receiptWave)
      )
        return [];
      return [
        {
          receiptId,
          kind: kind as CometRemovalReceipt["kind"],
          wave: Math.max(1, Math.floor(receiptWave)),
        },
      ];
    });
    const opponentLane = Number(payload.opponent?.lane_index);
    if (Number.isInteger(opponentLane))
      setVersusOpponentLane(Math.max(0, Math.min(laneCount - 1, opponentLane)));
    const opponentHearts = Number(payload.opponent?.hearts);
    if (Number.isFinite(opponentHearts))
      setVersusOpponentHearts(Math.max(0, opponentHearts));
    const opponentEndsAt = parseServerTime(payload.opponent?.mirage_ends_at, 0);
    setVersusOpponentMirageUntil(
      payload.opponent?.mirage_active ? opponentEndsAt : 0,
    );
    const usedWave = Number(payload.self?.mirage_used_wave);
    if (Number.isFinite(usedWave))
      mirageUsedWaveRef.current = Math.max(
        mirageUsedWaveRef.current,
        Math.floor(usedWave),
      );
    if (payload.self?.mirage_active) {
      const now = Date.now();
      const startedAt = parseServerTime(payload.self.mirage_started_at, now);
      const endsAt = parseServerTime(payload.self.mirage_ends_at, now + 5000);
      const ownLane = Number(payload.self.lane_index);
      const restoredLane = Number.isInteger(ownLane)
        ? Math.max(0, Math.min(laneCount - 1, ownLane))
        : state.current.lane;
      state.current.lane = restoredLane;
      setLane(restoredLane);
      const invasion: MirageInvasionState = {
        wave: Math.max(1, restoredWave),
        startedAtMs: startedAt,
        endsAtMs: endsAt,
        mirageLane: restoredLane,
        opponentLane: Number.isInteger(opponentLane)
          ? Math.max(0, Math.min(laneCount - 1, opponentLane))
          : versusOpponentLane,
        matchingSinceMs: null,
        nextDamageAtMs: null,
        damageDealt: Math.max(0, Number(payload.self.mirage_damage_dealt) || 0),
        finished: false,
        exitDamageApplied: false,
      };
      mirageInvasionRef.current = invasion;
      setMirageInvasion(invasion);
    } else if (characterKey === "trickster_mirage") {
      mirageInvasionRef.current = null;
      setMirageInvasion(null);
      const ownHearts = Number(payload.self?.hearts);
      if (Number.isFinite(ownHearts)) {
        state.current.hearts = Math.max(0, ownHearts);
        setHearts(state.current.hearts);
      }
    }
  };
  const hydrateVersusState = async (
    matchId: string,
    background = false,
    joinedCountdown = false,
  ) => {
    const hydrationIntent = ++versusHydrationIntentRef.current;
    const actorId = userIdRef.current;
    const { data, error } = await supabase.rpc("get_1v1_state", {
      p_match_id: matchId,
    });
    if (
      versusMatchRef.current !== matchId ||
      userIdRef.current !== actorId
    ) return false;
    if (versusHydrationIntentRef.current !== hydrationIntent) return true;
    if (error || !data) {
      setVersusResult(error?.message ?? "COULD NOT RESTORE THIS MATCH");
      return false;
    }
    const snapshot = data as VersusStatePayload;
    const matchStatus = snapshot.match?.status;
    if (!matchStatus || !snapshot.self) return false;
    const { ignore, preserveRunState, freshMatch } = versusHydrationPlan(
      hydratedMatchStatusRef.current, matchStatus, background, joinedCountdown,
    );
    if (ignore) return true;
    const network=readOverhaulNetwork(snapshot);
    hydratedMatchStatusRef.current = matchStatus;
    versusRunHydratedRef.current = true;
    if(network)setOverhaulRival(network.rival);
    // Retired Test Mode cannot start new runs; old in-flight test runs stay unranked.
    const restoredRunTestMode = snapshot.self?.test_mode === true;
    const restoredMode = snapshot.match?.mode ?? "casual";
    rngAssignedCharacterRef.current =
      restoredMode === "rng" ? (snapshot.self?.character_key ?? null) : null;
    setVersusMode(restoredMode);
    setMainView(
      restoredMode === "rng" || restoredMode === "hardcore_duel"
        ? "modes"
        : "versus",
    );
    runIsTestModeRef.current = restoredRunTestMode;
    setRunIsTestMode(restoredRunTestMode);
    const restoredMap = normalizeMapId(snapshot.match?.map_key);
    const restoredMapRules = getMapRules(restoredMap);
    const restoredCenterLane = Math.floor(restoredMapRules.laneCount / 2);
    versusMapRef.current = restoredMap;
    setVersusMap(restoredMap);
    const validatedCharacter = getValidatedVersusCharacter(
      snapshot.self?.character_key,
      snapshot.self?.character_class,
    );
    const restoredCandidate =
      isCharacterAvailable(
        restoredMode === "rng" ||
          isCharacterOwned(unlocks, validatedCharacter.characterKey),
        {
          isAdmin,
          testModeEnabled: restoredRunTestMode,
        },
      ) &&
      (network?.cartography?.selfLocked || restoredRunTestMode ||
        isCharacterClassAllowed(
          restoredMap,
          getCharacterClassKey(validatedCharacter.characterKey),
        ))
        ? validatedCharacter.characterKey
        : "runner_ace";
    const characterKey =
      (!network?.cartography?.selfLocked&&(!restoredRunTestMode || restoredMap === "terminal")
        ? restoredMapRules.forcedCharacterId
        : null) ?? restoredCandidate;
    const characterClass = getCharacterClassKey(characterKey);
    const rawMaxHearts = Number(snapshot.self?.max_hearts);
    const restoredMaxHearts =
      Number.isFinite(rawMaxHearts) &&
      rawMaxHearts >= 1 &&
      rawMaxHearts <= VERSUS_MAX_HEARTS &&
      characterKey === validatedCharacter.characterKey
        ? normalizeVersusHearts(rawMaxHearts)
        : applyMapHealthModifiers(
            restoredMap,
            getCharacterStartingHearts(characterKey, characterClass),
            getCharacterMaxHearts(characterKey, characterClass),
          ).maxHp;
    const previousClientWave = waveRef.current;
    const restoredProgress = reconcileVersusProgress({
      preserveRunState,
      localScore: scoreRef.current,
      localWave: previousClientWave,
      savedScore: Number(snapshot.self?.score),
      savedWave: Number(snapshot.self?.wave),
    });
    const restoredWave = restoredProgress.wave;
    waveRef.current = restoredWave;
    let restoredScore = restoredProgress.score;
    const restoredHearts = Math.min(
      restoredMaxHearts,
      normalizeVersusHearts(Number(snapshot.self?.hearts) || 0),
      preserveRunState &&
        restoredMap === "terminal" &&
        restoredWave === previousClientWave
        ? Math.max(
            0,
            state.current.hearts -
              Math.max(
                0,
                (Number(snapshot.self?.sword_damage_total) || 0) -
                  terminalDamageSeenRef.current,
              ),
          )
        : restoredMaxHearts,
    );
    if (restoredMap === "terminal") {
      if (!preserveRunState) terminalFacingIntentRef.current = 0;
      applyTerminalSnapshot(snapshot, preserveRunState);
    }
    if (
      restoredMap === "meadow" &&
      Number.isInteger(snapshot.wave_rules?.bonus_lane_index)
    ) {
      meadowBonusLaneRef.current = Number(
        snapshot.wave_rules?.bonus_lane_index,
      );
      setMeadowBonusLane(meadowBonusLaneRef.current);
    }
    const authoritativeConveyor =
      restoredMap === "factory"
        ? readFactoryConveyorFromWaveRules(
            snapshot.wave_rules,
            restoredMapRules.laneCount,
            restoredWave,
          )
        : null;
    if (matchStatus !== "countdown") {
      setCharacterSelectionEndsAt(null);
      setMatchSetup(null);
    }
    const selfEliminated = snapshot.self.status === "eliminated" ||
      (preserveRunState && versusSelfEliminatedRef.current);
    const matchFinished = matchStatus === "finished";
    const matchCancelled = matchStatus === "cancelled";

    setVersusCharacter(characterKey);
    // A temporary Pacer/Mimic form from another run must not override the
    // server-confirmed character selected for this match.
    if (!preserveRunState) setRunCharacterOverride(null);
    setVersusServerMaxHearts(restoredMaxHearts);
    // Clear the previous run before applying this match's saved streak.
    if (!preserveRunState) resetCharacterAbilityState(freshMatch ? undefined : restoredWave);
    if (network) {
      overhaulClockRef.current = network.clock;
      overhaulDeliveriesRef.current = network.deliveries.filter(event => event.action !== "score");
    }
    if(!preserveRunState||!overhaulRef.current?.online){
      overhaulRef.current?.close();
      const runtime=new OverhaulRuntime({key:characterKey,owned:ownedCharacterKeys,online:true,map:restoredMap,initialWave:restoredWave,laneCount:restoredMapRules.laneCount,opponentKey:snapshot.opponent?.character_key||undefined,legalKeys:OVERHAUL_CHARACTERS.filter(c=>isCharacterClassAllowed(restoredMap,c.classKey)).map(c=>c.key)});
      overhaulRef.current=runtime;
      const checkpoint=network?.checkpoint;
      const restored=checkpoint&&runtime.restoreCheckpoint(checkpoint);
      runtime.synchronize(restoredHearts,Number(snapshot.self?.max_hearts)||runtime.maxHp,(Number.isInteger(snapshot.self?.lane_index)?Number(snapshot.self?.lane_index):restoredCenterLane),restoredMapRules.laneCount);

      if(checkpoint&&typeof checkpoint.pickupNonce==="string"&&/^[a-z0-9-]{1,80}$/i.test(checkpoint.pickupNonce))versusPickupNonceRef.current=checkpoint.pickupNonce;
      if(checkpoint&&Number.isSafeInteger(checkpoint.nextItemId))id.current=Math.max(id.current,Number(checkpoint.nextItemId));
      if(restored&&checkpoint&&Number.isSafeInteger(checkpoint.gemStreak))gemStreakRef.current=Math.max(0,Number(checkpoint.gemStreak));
    }
    const currentRuntime = overhaulRef.current;
    if (currentRuntime && network && !matchFinished && !matchCancelled) {
      const transfers = reconcileScoreDeliveries(
        scoreRef.current, readMatchScore(snapshot.self.score) ?? restoredScore,
        preserveRunState, network.deliveries, id => currentRuntime.claimDelivery(id),
      );
      restoredScore = transfers.score;
      if (transfers.acknowledge.length)
        void queueOverhaulNetwork(currentRuntime, "acknowledge_six_class_events",
          { p_event_ids: transfers.acknowledge });
    }
    if (!preserveRunState) {
      const restoredLane =
        restoredMap === "terminal" &&
        Number.isInteger(snapshot.self?.lane_index)
          ? Math.max(0, Math.min(4, Number(snapshot.self?.lane_index)))
          : restoredCenterLane;
      setLane(restoredLane);
      state.current.lane = restoredLane;
      void supabase.rpc("update_1v1_position", {
        p_match_id: matchId,
        p_lane_index: restoredLane,
      });
      const visible=network?.checkpoint?readCheckpointItems(network.checkpoint.items,restoredMapRules.laneCount).map(v=>({id:Number(v.id),kind:v.kind as Kind,lane:Number(v.lane),y:Number(v.y),...(typeof v.special==="string"?{special:v.special as Item["special"]}:{}),...(v.accelerated===true?{accelerated:true}:{}),...(v.deactivated===true?{deactivated:true}:{}),...(v.overhaulDamageMultiplier===2?{overhaulDamageMultiplier:2}:{})})):[];
      itemsSnapshotRef.current = visible;
      setItems(visible);
      processedPickupIdsRef.current.clear();
      ambientHazardStreakRef.current = { kind: null, count: 0 };
      const restoredWaveProgress = (restoredWave - 1) * WAVE_PROGRESS_LENGTH;
      waveProgressRef.current = restoredWaveProgress;
      setWaveProgress(restoredWaveProgress);
      setPauseMenuOpen(false);
      setInvincible(false);
      invincibleUntilRef.current = 0;
      if (invincibilityTimerRef.current) {
        clearTimeout(invincibilityTimerRef.current);
        invincibilityTimerRef.current = null;
      }
      clearFreezeEffect();
      if (delayedMoveTimerRef.current) {
        clearTimeout(delayedMoveTimerRef.current);
        delayedMoveTimerRef.current = null;
      }
      turnLockedRef.current = false;
      damageLockedRef.current = false;
      setAbilityNotice("");
      if (abilityNoticeTimerRef.current) {
        clearTimeout(abilityNoticeTimerRef.current);
        abilityNoticeTimerRef.current = null;
      }
      if (waveAnnouncementTimerRef.current) {
        clearTimeout(waveAnnouncementTimerRef.current);
        waveAnnouncementTimerRef.current = null;
      }
      last.current = 0;
      pitchKatanaRef.current = createPitchKatanaState();
      volcanoStationaryMsRef.current = 0;
      const restoredConveyor =
        authoritativeConveyor ?? createFactoryConveyorState();
      factoryConveyorRef.current = restoredConveyor;
      setFactoryConveyor(restoredConveyor);
    } else if (authoritativeConveyor) {
      factoryConveyorRef.current = authoritativeConveyor;
      setFactoryConveyor(authoritativeConveyor);
    }
    if (!preserveRunState)
      timeStopUsedRef.current = Boolean(snapshot.self?.zenith_time_stop_used);
    applyVersusTimeStopState(snapshot.self ?? {});
    setScore(restoredScore);
    setWave(restoredWave);
    // Only Terminal has authoritative cross-player sword damage. An ordinary
    // background snapshot must not undo a local hit/heal/ability before its
    // serialized state write arrives at the server.
    if (!preserveRunState || restoredMap === "terminal") {
      setHearts(restoredHearts);
      state.current.hearts = restoredHearts;
      if(!preserveRunState)masteryHeartsRef.current=restoredHearts;
    }
    // A mid-wave poll must not erase locally collected coins that are waiting
    // for the intermission-only batch receipt. The authoritative balance is
    // applied immediately after that batch succeeds.
    if (pendingVersusCoinPickupIdsRef.current.size === 0)
      applyAuthoritativeVersusPoints(snapshot.self?.obstacle_points ?? 0);
    setVersusOpponent(snapshot.opponent?.username || "RIVAL");
    setVersusOpponentCharacter(
      snapshot.opponent?.character_key
        ? getValidatedVersusCharacter(
            snapshot.opponent.character_key,
            snapshot.opponent.character_class,
          ).characterKey
        : null,
    );
    setVersusOpponentLane(
      Number.isInteger(snapshot.opponent?.lane_index)
        ? Math.max(
            0,
            Math.min(
              restoredMapRules.laneCount - 1,
              Number(snapshot.opponent?.lane_index),
            ),
          )
        : restoredCenterLane,
    );
    setVersusOpponentHearts(
      Math.max(0, Number(snapshot.opponent?.hearts) || 0),
    );
    const rivalScore = readMatchScore(snapshot.opponent?.score);
    const finalRival = matchFinished || matchCancelled
      ? readMatchScore(snapshot.opponent?.final_score) : undefined;
    const displayedRival = finalRival ?? rivalScore;
    if (displayedRival !== undefined) setVersusOpponentScore(displayedRival);
    setVersusSelfMushrooms(
      Math.max(0, Number(snapshot.self?.current_wave_mushrooms) || 0),
    );
    if (snapshot.self?.purchase_counts)
      setAttackPurchaseCounts(snapshot.self.purchase_counts);
    setRuinsBannedCharacters(snapshot.self?.ruins_banned_characters ?? []);
    applyRuinsPumpkinSnapshot(snapshot);
    setVersusOpponentMushrooms(
      Math.max(0, Number(snapshot.opponent?.current_wave_mushrooms) || 0),
    );
    setVersusSelfEliminated(selfEliminated);
    versusSelfEliminatedRef.current = selfEliminated;
    const restoredKatanaCooldownValue =
      snapshot.self?.katana_cooldown_until ??
      snapshot.self?.katana_cooldown_ends_at;
    const restoredKatanaCooldown =
      typeof restoredKatanaCooldownValue === "string"
        ? Date.parse(restoredKatanaCooldownValue)
        : NaN;
    pitchKatanaRef.current = {
      ...pitchKatanaRef.current,
      broken:
        pitchKatanaRef.current.broken || Boolean(snapshot.self?.katana_broken),
      activeUntilMs: snapshot.self?.katana_broken
        ? 0
        : pitchKatanaRef.current.activeUntilMs,
      cooldownUntilMs: Number.isFinite(restoredKatanaCooldown)
        ? Math.max(
            pitchKatanaRef.current.cooldownUntilMs,
            restoredKatanaCooldown,
          )
        : pitchKatanaRef.current.cooldownUntilMs,
    };
    setPitchKatanaVersion((value) => value + 1);
    if(!selfEliminated && !matchFinished && !matchCancelled && (overhaulCharacter(characterKey)?.legacyRuntime||masteries.account.quests[characterKey as MasteryKey]?.masteryEnabled))await hydrateVersusAbilityState(
      matchId,
      characterKey,
      restoredWave,
      restoredMapRules.laneCount,
    );
    if (versusMatchRef.current !== matchId || userIdRef.current !== actorId) return false;
    if (versusHydrationIntentRef.current !== hydrationIntent) return true;
    if(!selfEliminated && overhaulRef.current&&matchStatus==="playing"){
      const runtime=overhaulRef.current;
      if(network&&network.clock.wave>runtime.wave&&!runtime.phase){runtime.beginWave(network.clock.wave);overhaulNextWaveRef.current=null;}
      receiveOverhaulDeliveries();overhaulApplyEffectsRef.current();
      // A completion submitted just before the server's 40-second boundary
      // returns the old playing row. Retry only after the shared clock opens,
      // and stop as soon as this player's intermission has been accepted.
      if (network && !runtime.phase && !network.clock.paused &&
          snapshot.self.status === "playing" && !state.current.wavePause &&
          restoredWave === network.clock.wave + 1 &&
          network.clock.serverAt - network.clock.startedAt >= 40_000)
        setVersusSyncRetry(v => v + 1);
    }
    setPlayScope("versus");
    if (!preserveRunState) setVersusGuideOpen(true);
    setOver(selfEliminated || matchFinished || matchCancelled);
    setRunning(
      !selfEliminated &&
        !matchFinished &&
        !matchCancelled &&
        matchStatus !== "countdown",
    );

    const pending = (
      restoredMap === "terminal" ? [] : (snapshot.pending_attacks ?? [])
    ).flatMap((attack): PendingVersusAttack[] => {
      const kind = normalizeVersusObstacle(attack.obstacle_type);
      if (!attack.id || !kind) return [];
      return [
        {
          id: attack.id,
          kind,
          lane:
            Number.isInteger(attack.lane_index) && attack.lane_index !== null
              ? Number(attack.lane_index)
              : undefined,
          laneGroup:
            Number.isInteger(attack.lane_group) && attack.lane_group !== null
              ? Number(attack.lane_group)
              : undefined,
          lanePosition:
            Number.isInteger(attack.lane_position) &&
            attack.lane_position !== null
              ? Number(attack.lane_position)
              : undefined,
          escapeLane:
            Number.isInteger(attack.escape_lane_index) &&
            attack.escape_lane_index !== null
              ? Number(attack.escape_lane_index)
              : undefined,
        },
      ];
    });
    const mergedPending = new Map(
      incomingAttacksRef.current.map((attack) => [attack.id, attack]),
    );
    pending.forEach((attack) => mergedPending.set(attack.id, attack));
    incomingAttacksRef.current = Array.from(mergedPending.values());

    if (matchFinished || matchCancelled) {
      forgetActiveVersusSession();
      setPaused(false);
      setVersusPhase("finished");
      setVersusIntermissionReady(false);
      versusFinishedRef.current = true;
      const finalSelfScore = readMatchScore(snapshot.self?.final_score);
      if (finalSelfScore !== undefined) setScore(finalSelfScore);
      if (matchCancelled) setVersusResult("MATCH CANCELLED");
      else {
        const outcome = String(
          snapshot.outcome ?? snapshot.match?.outcome ?? "",
        ).toLowerCase();
        setVersusResult(
          snapshot.match?.is_draw || outcome === "draw"
            ? "DRAW"
            : outcome === "win" ||
                snapshot.match?.winner_user_id === userIdRef.current
              ? "VICTORY"
              : "DEFEAT",
        );
      }
    } else if (selfEliminated) {
      setPaused(false);
      setVersusPhase("eliminated");
      setVersusIntermissionReady(false);
      setVersusResult("RUN COMPLETE · RIVAL STILL RUNNING");
    } else if (matchStatus === "intermission") {
      const remaining = secondsUntil(
        snapshot.match?.intermission_ends_at,
        VERSUS_INTERMISSION_SECONDS,
      );
      setVersusCountdown(remaining);
      setVersusPhase("intermission");
      setVersusIntermissionReady(true);
      setVersusResult("INTERMISSION");
      setPaused(true);
    } else if (matchStatus === "countdown") {
      const deadline = Date.parse(
        snapshot.match?.character_selection_ends_at ?? "",
      );
      setCharacterSelectionEndsAt(Number.isFinite(deadline) ? deadline : null);
      setVersusPhase("ready");
      setPaused(true);
      const setupPhase = snapshot.match?.setup_phase;
      setMatchSetup({
        phase:
          setupPhase === "ban" || setupPhase === "announce"
            ? setupPhase
            : "character",
        deadline: parseServerTime(
          snapshot.match?.setup_deadline ??
            snapshot.match?.character_selection_ends_at,
          Date.now() + 15_000,
        ),
        candidates: snapshot.match?.map_candidates ?? [],
        ownBan: snapshot.match?.own_map_ban ?? null,
        revealedBans: snapshot.match?.revealed_bans ?? [],
        rarity: snapshot.match?.rng_rarity ?? null,
        confirmed: snapshot.self?.character_confirmed === true,
        cartography:network?.cartography,
      });
      setVersusResult("");
    } else if (snapshot.self?.status === "intermission" || network&&restoredWave>network.clock.wave) {
      setVersusCountdown(VERSUS_INTERMISSION_SECONDS);
      setVersusPhase("intermission");
      setVersusIntermissionReady(false);
      setVersusResult("WAITING FOR RIVAL");
      setPaused(true);
    } else {
      const attacks = Array.from(mergedPending.values()).filter(
        (attack) =>
          !spawnedAttackIdsRef.current.has(attack.id) &&
          !queuedAttackTokenIdsRef.current.has(attack.id),
      );
      incomingAttacksRef.current = [];
      if (attacks.length > 0) {
        const hasServerFormation = attacks.every(
          (attack) =>
            Number.isInteger(attack.lane) && Number.isInteger(attack.laneGroup),
        );
        enqueueDeferredAttackItems(
          hasServerFormation
            ? appendServerAttackGroups(
                [],
                attacks,
                () => id.current++,
                restoredMapRules.laneCount,
                preserveRunState ? state.current.lane : restoredCenterLane,
                restoredMap,
              )
            : appendSafeAttackWave(
                [],
                attacks.map((attack) => attack.kind),
                () => id.current++,
                preserveRunState ? state.current.lane : restoredCenterLane,
                restoredMapRules.laneCount,
                restoredMap,
                attacks.map((attack) => attack.id),
              ),
        );
      }
      setCharacterSelectionEndsAt(null);
      setVersusPhase("playing");
      setVersusIntermissionReady(false);
      setPaused(false);
      void audioEngine.start(soundtrack);
      if (
        shouldAnnounceHydratedVersusWave({
          preserveRunState,
          previousWave: previousClientWave,
          restoredWave,
        })
      )
        announceWave(
          restoredWave,
          preserveRunState ? true : freshMatch,
          characterKey,
          restoredMap,
          true,
        );
    }
    if(overhaulRef.current?.phase&&!matchFinished&&!matchCancelled&&!selfEliminated){state.current.paused=true;setPaused(true);}
    return true;
  };
  hydrateVersusStateRef.current = hydrateVersusState;
  useEffect(() => {
    if (realtimeMode !== "cloudflare" || playScope !== "versus" || versusPhase === "finished") return;
    const matchId = versusMatchRef.current;
    if (!matchId) return;
    let pending = false;
    const sync = async () => {
      if (pending || versusMatchRef.current !== matchId) return;
      if (versusSnapshotRefreshRef.current) {
        versusSnapshotRefreshRef.current.request();
        return;
      }
      pending = true;
      try {
        await hydrateVersusStateRef.current?.(matchId, true);
      } finally {
        pending = false;
      }
    };
    const resume = () => {
      if (document.visibilityState === "visible") void sync();
    };
    const timer = window.setInterval(() => void sync(), 1_500);
    window.addEventListener("online", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("online", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [playScope, versusPhase]);
  const beginVersusMatch = async (
    matchId: string,
    opponent: string,
    serverStatus?: string,
    serverMap?: unknown,
  ) => {
    versusReconnectPendingRef.current = false;
    cancelPendingProgressionStart();
    runIsTestModeRef.current = adminTestModeActive;
    setRunIsTestMode(adminTestModeActive);
    resetVersusClientSync();
    progressionStartIntentRef.current += 1;
    progressionRunIdRef.current = matchId;
    progressionAwardedRunIdRef.current = null;
    setProgressionRunVersion((value) => value + 1);
    versusMatchRef.current = matchId;
    rememberActiveVersusSession(matchId, serverStatus);
    const joinedMap = normalizeMapId(serverMap);
    versusMapRef.current = joinedMap;
    setVersusMap(joinedMap);
    versusFinishedRef.current = false;
    versusSelfEliminatedRef.current = false;
    setVersusSelfEliminated(false);
    setSettingsOpen(false);
    setAdminOpen(false);
    setShopOpen(false);
    setInventoryOpen(false);
    setLeaderboardOpen(false);
    setMainView("versus");
    setVersusOpponent(opponent || "RIVAL");
    setVersusOpponentHearts(3);
    setScore(0);
    setVersusOpponentScore(0);
    setVersusSelfMushrooms(0);
    setVersusOpponentMushrooms(0);
    pitchKatanaRef.current = createPitchKatanaState();
    setPitchKatanaVersion((value) => value + 1);
    setVersusPoints(0);
    versusPointsRef.current = 0;
    setVersusResult("");
    setVersusIntermissionReady(false);
    incomingAttacksRef.current = [];
    spawnedAttackIdsRef.current.clear();
    queuedAttackTokenIdsRef.current.clear();
    deferredAttackGroupsRef.current = [];
    setDeferredAttackGroups([]);
    subscribeToMatch(matchId);
    setPlayScope("versus");
    setVersusPhase("ready");
    setRunning(false);
    const freshMatch = serverStatus === "countdown";
    const restored = await hydrateVersusState(matchId, false, freshMatch);
    if (!restored && versusMatchRef.current === matchId) {
      setVersusResult("MATCH CONNECTION INTERRUPTED · RETRYING");
      const retryHydration = () => {
        setTimeout(async () => {
          if (versusMatchRef.current !== matchId || versusRunHydratedRef.current) return;
          const recovered = await hydrateVersusState(
            matchId,
            false,
            freshMatch,
          );
          if (!recovered && versusMatchRef.current === matchId)
            retryHydration();
        }, 1200);
      };
      retryHydration();
    }
  };
  beginVersusMatchRef.current = beginVersusMatch;
  const unlockRanked = async () => {
    const owner = userIdRef.current;
    if (
      !owner ||
      guest ||
      rankedUnlockBusy ||
      adminTestModeActive ||
      !rankedAvailable
    )
      return false;
    setRankedUnlockBusy(true);
    try {
      const { data, error } = await supabase.rpc("unlock_ranked_1v1");
      if (userIdRef.current !== owner) return false;
      if (error) {
        setVersusResult(error.message);
        return false;
      }
      applyProgressionPayload(data, owner);
      return true;
    } catch {
      if (userIdRef.current === owner)
        setVersusResult(
          "Could not confirm the unlock. Refresh your account before trying again.",
        );
      return false;
    } finally {
      setRankedUnlockBusy(false);
    }
  };
  const invalidateVersusSearch = () => {
    versusSearchingRef.current = false;
    versusSearchTokenRef.current += 1;
    if (versusPollTimerRef.current) {
      clearTimeout(versusPollTimerRef.current);
      versusPollTimerRef.current = null;
    }
  };
  const submitMatchChoice = async (kind: "ban" | "character" | "cartographer", key: string) => {
    const matchId = versusMatchRef.current,uid=userIdRef.current,generation=authSessionGenerationRef.current;
    const current=()=>versusMatchRef.current===matchId&&userIdRef.current===uid&&authSessionGenerationRef.current===generation;
    if (!matchId || characterPickBusy) return;
    setCharacterPickBusy(true);
    try {
      const { error } = await supabase.rpc(
        kind === "ban" ? "ban_1v1_map" : kind==="cartographer"?"select_cartographer_map_v1":"choose_1v1_character",
        kind !== "character"
          ? { p_match_id: matchId, p_map_key: key }
          : { p_match_id: matchId, p_character_key: key },
      );
      if (!current()) return;
      if (error) setVersusResult(error.message);
      else await hydrateVersusState(matchId, kind === "ban");
    } catch {
      if(current())setVersusResult("COULD NOT SAVE YOUR CHOICE · TRY AGAIN");
    } finally {
      if(current())setCharacterPickBusy(false);
    }
  };
  const findVersusMatch = async (preserveResult = false) => {
    if (guest) {
      setVersusResult("SIGN IN TO PLAY 1V1");
      return;
    }
    const effectiveVersusMode = versusMode;
    if (!socialAvailable) {
      setVersusResult("1V1 UNLOCKS AT 1H 30M OF PLAYTIME");
      return;
    }
    if (effectiveVersusMode === "ranked" && !rankedAvailable) {
      setVersusResult("RANKED UNLOCKS AT 3H OF PLAYTIME");
      return;
    }
    if (["rng", "hardcore_duel", "quicksand", "mundane"].includes(effectiveVersusMode) &&
        (!advancedAvailable || effectiveVersusMode !== rotatingMode)) {
      setVersusResult("PLAY 6H AND CHOOSE TODAY’S ACTIVE MODE");
      return;
    }
    if (effectiveVersusMode === "unlimited" && (!advancedAvailable || !playerProgression.unlimited_unlocked)) {
      setVersusResult("COMPLETE THE UNLIMITED REQUIREMENTS FIRST");
      return;
    }
    if (versusSearchingRef.current || versusLeaving || versusMatchRef.current || rankedUnlockBusy) return;
    versusReconnectIntentRef.current += 1;
    versusReconnectPendingRef.current = false;
    invalidateVersusSearch();
    const searchToken = versusSearchTokenRef.current;
    if (!preserveResult) setVersusResult("");
    setVersusPhase("searching");
    versusSearchingRef.current = true;
    if (effectiveVersusMode === "ranked" && !playerProgression.ranked_unlocked) {
      const enrolled = await unlockRanked();
      if (searchToken !== versusSearchTokenRef.current) return;
      if (!enrolled) {
        invalidateVersusSearch();
        setVersusPhase("idle");
        return;
      }
    }
    const poll = async () => {
      const { data, error } = await supabase.rpc("join_1v1_queue", {
        p_mode: effectiveVersusMode,
      });
      if (searchToken !== versusSearchTokenRef.current) {
        if (
          data?.match_id &&
          !versusMatchRef.current &&
          !versusSearchingRef.current
        )
          void supabase.rpc("leave_1v1");
        return;
      }
      if (error) {
        setVersusResult(error.message);
        setVersusPhase("idle");
        versusSearchingRef.current = false;
        return;
      }
      if (data?.match_id) {
        if (["casual", "ranked", "rng", "hardcore_duel"].includes(data.mode))
          setVersusMode(data.mode);
        versusSearchingRef.current = false;
        if (versusPollTimerRef.current) {
          clearTimeout(versusPollTimerRef.current);
          versusPollTimerRef.current = null;
        }
        void beginVersusMatch(
          data.match_id,
          data.opponent_username,
          data.status,
          data.map_key,
        );
        return;
      }
      if (
        versusSearchingRef.current &&
        searchToken === versusSearchTokenRef.current
      )
        versusPollTimerRef.current = setTimeout(() => void poll(), 1800);
    };
    versusMatchRef.current = null;
    await poll();
  };

  const clearVersusLocalSession = () => {
    setVersusCharacter("runner_ace");
    setRunCharacterOverride(null);
    setMatchSetup(null);
    rngAssignedCharacterRef.current = null;
    setCharacterSelectionEndsAt(null);
    versusReconnectIntentRef.current += 1;
    versusReconnectPendingRef.current = false;
    resetVersusClientSync();
    versusMatchRef.current = null;
    forgetActiveVersusSession();
    closeVersusChannel();
    incomingAttacksRef.current = [];
    spawnedAttackIdsRef.current.clear();
    queuedAttackTokenIdsRef.current.clear();
    deferredAttackGroupsRef.current = [];
    setDeferredAttackGroups([]);
    versusAttackBusyRef.current = false;
    botAttackPointsRef.current = 0;
    botScoreRef.current = 0;
    botScoreCarryRef.current = 0;
    practiceBotMaxHeartsRef.current = BOT_MAX_HEARTS;
    practiceBotNextWaveHeartsRef.current = null;
    playerAttacksAgainstBotRef.current = [];
    setVersusAttackBusy(false);
    setVersusIntermissionReady(false);
    setPlayScope("single");
    versusMapRef.current = "classic";
    setVersusMap("classic");
    setVersusPhase("idle");
    setPaused(false);
    setVersusPoints(0);
    versusPointsRef.current = 0;
    setVersusOpponent("WAITING…");
    setVersusOpponentCharacter(null);
    setVersusOpponentLane(0);
    setVersusOpponentHearts(3);
    setVersusOpponentScore(0);
    setVersusSelfMushrooms(0);
    setVersusOpponentMushrooms(0);
    setVersusSelfEliminated(false);
    versusSelfEliminatedRef.current = false;
    pitchKatanaRef.current = createPitchKatanaState();
    setPitchKatanaVersion((value) => value + 1);
  };
  const leaveVersusSession = async () => {
    if (versusLeavingRef.current) return false;
    const leavingUserId = userIdRef.current;
    const wasSearching = versusSearchingRef.current;
    const activeMatchId = versusMatchRef.current;
    const storedSession = readActiveVersusSession();
    const shouldTellServer = shouldNotifyServerBeforeVersusExit(
      Boolean(userIdRef.current),
      {
        activeMatchId,
        searching: wasSearching,
        storedSession,
        reconnecting: versusReconnectPendingRef.current,
      },
    );
    versusReconnectIntentRef.current += 1;
    versusReconnectPendingRef.current = false;
    invalidateVersusSearch();
    versusLeavingRef.current = true;
    setVersusLeaving(shouldTellServer);
    if (!shouldTellServer) {
      clearVersusLocalSession();
      versusLeavingRef.current = false;
      return true;
    }
    try {
      const { error } = await supabase.rpc("leave_1v1");
      if (userIdRef.current !== leavingUserId) return false;
      if (error) {
        setVersusResult(error.message);
        if (wasSearching && !activeMatchId) {
          // Keep Cancel available for a retry. Never rejoin a search the
          // player explicitly tried to leave.
          versusSearchingRef.current = true;
          setVersusPhase("searching");
        }
        return false;
      }
      clearVersusLocalSession();
      return true;
    } catch {
      if (userIdRef.current !== leavingUserId) return false;
      setVersusResult("COULD NOT LEAVE 1V1 CLEANLY · TRY AGAIN");
      if (wasSearching && !activeMatchId) {
        versusSearchingRef.current = true;
        setVersusPhase("searching");
      }
      return false;
    } finally {
      versusLeavingRef.current = false;
      setVersusLeaving(false);
    }
  };
  const cancelVersus = async () => {
    setVersusResult("");
    const left = await leaveVersusSession();
    if (left) setVersusResult("MATCHMAKING CANCELLED");
  };
  const switchMainView = async (nextView: MainView) => {
    if (
      ((nextView === "versus" || nextView === "quests") && !socialAvailable) ||
      ((nextView === "photon" || nextView === "modes") && !advancedAvailable) ||
      (nextView === "progress" && (running || isVersusRun || activeTrial))
    ) return;
    if (nextView === mainView && !versusLeaving) return;
    if (nextView === "progress" || (mainView === "progress" && nextView === "endless")) {
      if (nextView === "progress") cancelPendingProgressionStart();
      setMainView(nextView);
      return;
    }
    setPauseMenuOpen(false);
    setCharacterSelectionEndsAt(null);
    if (
      (nextView === "versus" || nextView === "modes") &&
      !isVersusRun &&
      !versusSearchingRef.current
    ) {
      cancelPendingProgressionStart();
      progressionStartIntentRef.current += 1;
      progressionRunIdRef.current = null;
      progressionAwardedRunIdRef.current = null;
      if (running && playScope === "single") resetGameToMenu();
      setPaused(false);
      setMainView(nextView);
      setVersusMode(nextView === "modes" ? rotatingMode : "casual");
      return;
    }
    const left = await leaveVersusSession();
    if (!left) return;
    resetGameToMenu();
    setVersusResult("");
    setMainView(nextView);
  };
  const backToMenu = () => {
    const wasVersus =
      isVersusRun ||
      Boolean(versusMatchRef.current) ||
      Boolean(readActiveVersusSession()) ||
      versusReconnectPendingRef.current;
    if (wasVersus) {
      void leaveVersusSession().then((left) => {
        if (!left) return;
        resetGameToMenu();
        setMainView(
          versusMode === "rng" || versusMode === "hardcore_duel"
            ? "modes"
            : "versus",
        );
        if (versusMode === "ranked") void loadVersusLeaderboard();
      });
    } else {
      resetGameToMenu();
      setMainView("endless");
    }
  };
  const sendVersusAttack = async (kind: PurchasableAttackId) => {
    const attack = VERSUS_ATTACKS.find((entry) => entry.kind === kind);
    if (
      !attack ||
      !canPurchaseAttack(activeMapId, kind, attackPurchaseCounts) ||
      versusPhase !== "intermission" ||
      !versusIntermissionReady ||
      versusCountdown <= 0 ||
      versusAttackBusyRef.current
    )
      return;
    const attackPrice = getAttackPointCost(activeMapId, kind, countPriorAttackPurchases(attackPurchaseCounts));
    if (attackPrice === null) return;
    if (isBotPractice) {
      const cometPurchase =
        activeLegacyCharacter === "runner_comet"
          ? getCometSendPurchase(
              attackPrice,
              1,
              heatfeastStateRef.current.consumed,
            )
          : { price: attackPrice, amount: 1 };
      const gambitSendMultiplier =
        activeLegacyCharacter === "trickster_gambit"
          ? Math.max(
              1,
              Math.floor(
                getActiveGambitEffects(
                  Math.max(1, waveRef.current - 1),
                  state.current.hearts,
                ).sentObstacleMultiplier,
              ),
            )
          : 1;
      const sentAmount = cometPurchase.amount * gambitSendMultiplier;
      if (versusPointsRef.current < cometPurchase.price) {
        setVersusResult("NOT ENOUGH ATTACK COINS");
        return;
      }
      versusPointsRef.current -= cometPurchase.price;
      playerAttacksAgainstBotRef.current.push(
        ...Array.from({ length: sentAmount }, () => kind),
      );
      if (activeLegacyCharacter === "runner_comet") {
        const nextHeat = addHeatfeastSpending(
          heatfeastStateRef.current,
          cometPurchase.price,
        );
        heatfeastStateRef.current = nextHeat;
        setHeatfeastState(nextHeat);
        setAbilityStateVersion((value) => value + 1);
      }
      setVersusPoints(versusPointsRef.current);
      setAttackPurchaseCounts((counts) => ({...counts, [kind]: (counts[kind] ?? 0) + 1}));
      setVersusResult(
        `${attack.label} ×${sentAmount} QUEUED FOR THE BOT'S NEXT WAVE`,
      );
      void audioEngine.playSfx("click");
      return;
    }
    if (!versusMatchRef.current) return;
    const matchId = versusMatchRef.current;
    const pointsBeforeAttack = versusPointsRef.current;
    const refreshAttackCoins = async () => {
      const refreshResult: { data: VersusStatePayload | null } = { data: null };
      await enqueueVersusStateSync(async () => {
        const { data } = await supabase.rpc("get_1v1_state", {
          p_match_id: matchId,
        });
        refreshResult.data = data as VersusStatePayload | null;
      });
      if (versusMatchRef.current !== matchId) return;
      const snapshot = refreshResult.data;
      const authoritativePoints = Number(snapshot?.self?.obstacle_points);
      if (snapshot?.self?.purchase_counts)
        setAttackPurchaseCounts(snapshot.self.purchase_counts);
      if (Number.isFinite(authoritativePoints))
        applyAuthoritativeVersusPoints(authoritativePoints);
      const remaining = secondsUntil(snapshot?.match?.intermission_ends_at, 0);
      setVersusCountdown(remaining);
      setVersusIntermissionReady(snapshot?.match?.status === "intermission");
    };
    versusAttackBusyRef.current = true;
    setVersusAttackBusy(true);
    try {
      const attackResult: {
        data: {
          remaining_points?: number;
          quantity?: number;
          point_cost?: number;
          heatfeast?: HeatfeastPayload | null;
        } | null;
        error: string;
      } = { data: null, error: "" };
      await enqueueVersusStateSync(async () => {
        if (versusMatchRef.current !== matchId) return;
        const { data, error } = await supabase.rpc("send_1v1_attack", {
          p_match_id: matchId,
          p_obstacle_type: kind,
        });
        attackResult.data = data as typeof attackResult.data;
        attackResult.error = error?.message ?? "";
      });
      if (versusMatchRef.current !== matchId) return;
      if (attackResult.error) {
        setVersusResult(attackResult.error);
        await refreshAttackCoins();
        return;
      }
      if (typeof attackResult.data?.remaining_points === "number")
        applyAuthoritativeVersusPoints(attackResult.data.remaining_points);
      const purchaseCounts = (
        attackResult.data as { purchase_counts?: Record<string, number> } | null
      )?.purchase_counts;
      if (purchaseCounts) setAttackPurchaseCounts(purchaseCounts);
      const receivedHeatfeast = applyHeatfeastPayload(
        attackResult.data?.heatfeast,
        waveRef.current,
      );
      if (activeLegacyCharacter === "runner_comet" && !receivedHeatfeast) {
        const remaining = Number(attackResult.data?.remaining_points);
        const spent = Number.isFinite(remaining)
          ? Math.max(0, pointsBeforeAttack - remaining)
          : attackPrice;
        const nextHeat = addHeatfeastSpending(heatfeastStateRef.current, spent);
        heatfeastStateRef.current = nextHeat;
        setHeatfeastState(nextHeat);
        setAbilityStateVersion((value) => value + 1);
      }
      const quantity = Math.max(1, Number(attackResult.data?.quantity) || 1);
      void audioEngine.playSfx("attackSent");
      setVersusResult(quantity > 1 ? `${attack.label} ×${quantity} SENT` : "");
    } catch {
      if (versusMatchRef.current === matchId) {
        setVersusResult("COULD NOT SEND THAT ATTACK · TRY AGAIN");
        await refreshAttackCoins();
      }
    } finally {
      if (versusMatchRef.current === matchId) {
        versusAttackBusyRef.current = false;
        setVersusAttackBusy(false);
      }
    }
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        !authReady || authPanelOpen || recoveryToken || playerAccessChecking ||
        !playerAccess || playerAccessError || playerAccess.account_banned || playerAccess.device_banned ||
        mainView === "progress" || mainView === "photon" || mainView === "quests" ||
        overhaulRef.current?.phase || matchSetup || activeTrial || trialRequest
      ) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]'))
        return;
      if (target?.closest("button") && ["Enter", " "].includes(e.key)) return;
      const runtime=overhaulRef.current;
      if(runtime&&state.current.running&&!state.current.paused&&!state.current.wavePause&&!e.repeat){
        if(runtime.split&&["ArrowLeft","ArrowRight"].includes(e.key)){e.preventDefault();runtime.moveSecond(e.key==="ArrowLeft"?-1:1);setAbilityStateVersion(v=>v+1);return;}
        if(runtime.name==="Figment"){
          const direction=["f","arrowdown"].includes(e.key.toLowerCase())?-1:["g","arrowup"].includes(e.key.toLowerCase())?1:0;
          if(direction){e.preventDefault();move(direction);return;}
          if(["a","d","arrowleft","arrowright"].includes(e.key.toLowerCase())){e.preventDefault();return;}
        }
        if(/[1-4wrbpl]/i.test(e.key)&&e.key.length===1&&runtime.activate(e.key,itemsSnapshotRef.current)){e.preventDefault();overhaulApplyEffectsRef.current();return;}
      }
      if (hexVoid?.encounter === "hades") {
        e.preventDefault();
        if (!e.repeat) submitHexHadesInput(e.key);
        return;
      }
      if (museGame) {
        e.preventDefault();
        if (!e.repeat) submitMuseInput(e.key);
        return;
      }
      if (pulseGame) {
        e.preventDefault();
        const pressed = e.key.toUpperCase();
        setPulseGame((current) => {
          if (!current || pressed !== current.prompt) return current;
          const keys = ["A", "S", "D", "F"] as const;
          let nextPrompt = keys[Math.floor(Math.random() * keys.length)];
          if (nextPrompt === current.prompt)
            nextPrompt = keys[(keys.indexOf(nextPrompt) + 1) % keys.length];
          return { ...current, hits: current.hits + 1, prompt: nextPrompt };
        });
        void audioEngine.playSfx("click");
        return;
      }
      const facing = terminalFacingForKey(e.key);
      if (activeMapId === "terminal" && isVersusRun && facing !== null) {
        e.preventDefault();
        if (!e.repeat) changeTerminalFacing(facing);
        return;
      }
      if (
        (e.key === "r" || e.key === "R") &&
        activeLegacyCharacter === "runner_comet"
      ) {
        e.preventDefault();
        consumeCometHeatfeast();
        return;
      }
      if (
        (e.key === "r" || e.key === "R") &&
        hasCharacterAbility("trickster_hex")
      ) {
        e.preventDefault();
        if (!e.repeat) throwHexChakram();
        return;
      }
      if (["ArrowLeft", "a", "A"].includes(e.key)) {
        e.preventDefault();
        move(-1);
      }
      if (["ArrowRight", "d", "D"].includes(e.key)) {
        e.preventDefault();
        move(1);
      }
      if (e.key.toLowerCase() === "q" && isVersusRun && !e.repeat) {
        e.preventDefault();
        if (activeMapId === "pitch") triggerPitchKatana();
        else if (activeMapId === "terminal") void triggerTerminalSword();
      }
      if (
        e.key === " " &&
        state.current.running &&
        activeMapId === "pitch" &&
        isVersusRun
      ) {
        e.preventDefault();
        triggerPitchKatana();
      } else if (e.key === " " && state.current.running && !isOnlineVersus) {
        e.preventDefault();
        toggleManualPause();
      }
      if (e.key === "e" || e.key === "E") {
        e.preventDefault();
        if(e.repeat&&["runner_vault","medic_bloom","tank_guard"].includes(activeCharacter))return;
        if(activeLegacyCharacter==="trickster_smoke"&&isVersusRun){if(!e.repeat)beginSmokeHold();return;}
        if (e.repeat && activeLegacyCharacter === "trickster_echo") return;
        triggerCharacterAction();
      }
      if(e.key.toLowerCase()==="f"&&activeLegacyCharacter==="runner_stride"&&mastered){e.preventDefault();if(!e.repeat)triggerStrideFocus();}
      if (
        e.key === "Enter" &&
        !state.current.running &&
        mainView === "endless" &&
        !settingsOpen &&
        !shopOpen &&
        !inventoryOpen &&
        !leaderboardOpen &&
        !adminOpen &&
        !usernameRequired
      )
        reset();
    };
    const keyUp = (e: KeyboardEvent) => {
      if(e.key.toLowerCase()==="e"&&activeLegacyCharacter==="trickster_smoke")releaseSmokeHold();
      if (
        (e.key === "e" || e.key === "E") &&
        activeLegacyCharacter === "trickster_echo"
      )
        cancelEchoKnowingHold();
    };
    addEventListener("keydown", key);
    addEventListener("keyup", keyUp);
    return () => {
      removeEventListener("keydown", key);
      removeEventListener("keyup", keyUp);
    };
  }, [
    adminOpen,
    authReady,
    authPanelOpen,
    recoveryToken,
    playerAccess,
    playerAccessChecking,
    playerAccessError,
    activeCharacter,
    activeMapId,
    changeTerminalFacing,
    matchSetup,
    cancelEchoKnowingHold,
    consumeCometHeatfeast,
    inventoryOpen,
    isOnlineVersus,
    isVersusRun,
    leaderboardOpen,
    mainView,
    move,
    museGame,
    hexVoid,
    hasCharacterAbility,
    pulseGame,
    reset,
    settingsOpen,
    shopOpen,
    submitMuseInput,
    submitHexHadesInput,
    throwHexChakram,
    toggleManualPause,
    triggerPitchKatana,
    triggerTerminalSword,
    triggerCharacterAction,
    triggerStrideFocus,
    beginSmokeHold,
    releaseSmokeHold,
    mastered,
    usernameRequired,
    activeTrial,
    trialRequest,
  ]);
  useEffect(() => {
    if (!pulseGame) return;
    const timer = setInterval(() => {
      const remaining = Math.max(0, pulseGame.endsAt - Date.now());
      if (remaining > 0) {
        setPulseGame((current) =>
          current ? { ...current, remaining } : current,
        );
        return;
      }
      clearInterval(timer);
      const restoredHearts =
        pulseGame.hits >= 30
          ? maxHearts
          : pulseGame.hits >= 20
            ? Math.min(maxHearts, 2)
            : pulseGame.hits >= 10
              ? Math.min(maxHearts, 1)
              : 0;
      setPulseGame(null);
      state.current.hearts = restoredHearts;
      setHearts(restoredHearts);
      if (restoredHearts > 0) {
        setPaused(false);
        setRunning(true);
        showAbilityNotice(
          `LAST PULSE · ${pulseGame.hits} HITS · ${restoredHearts} HP`,
          1600,
        );
      } else {
        setPaused(false);
        setRunning(false);
        setOver(true);
        if (isBotPractice) {
          setVersusResult("PRACTICE DEFEAT");
          setVersusPhase("finished");
        } else if (isOnlineVersus) {
          setVersusSelfEliminated(true);
          versusSelfEliminatedRef.current = true;
          setVersusPhase("eliminated");
          setVersusResult("RUN COMPLETE · RIVAL STILL RUNNING");
        }
        showAbilityNotice("LAST PULSE · RESCUE FAILED", 1600);
      }
    }, 100);
    return () => clearInterval(timer);
  }, [isBotPractice, isOnlineVersus, maxHearts, pulseGame, showAbilityNotice]);
  useEffect(() => {
    if (!museGame) return;
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, museGame.endsAt - Date.now());
      if (remaining > 0) {
        setMuseGame((current) =>
          current ? { ...current, remaining } : current,
        );
        return;
      }
      window.clearInterval(timer);
      const accuracy =
        museGame.attempts > 0 ? (museGame.hits / museGame.attempts) * 100 : 0;
      const reward = getMuseReward(accuracy);
      setMuseGame(null);
      setMuseReward(reward);
      setPaused(false);
      setAbilityStateVersion((value) => value + 1);
      showAbilityNotice(
        `RHYTHM BREAK · ${Math.round(accuracy)}% · ${reward.tier.toUpperCase()} TIER`,
        2200,
      );
      audioEngine.setTrack(soundtrack);
    }, 100);
    return () => window.clearInterval(timer);
  }, [museGame, showAbilityNotice, soundtrack]);
  useEffect(() => {
    if (!running || paused || wavePause) return;
    let raf = 0,
      prev = performance.now();
    const resetFrameClock=()=>{prev=performance.now();};
    document.addEventListener("visibilitychange",resetFrameClock);
    const tick = (now: number) => {
      const activeElapsedMs=Math.min(1000,Math.max(0,now-prev));
      const dt=Math.min(32,activeElapsedMs);
      prev=now;
      const overhaul=overhaulRef.current;
      if(overhaul?.online){receiveOverhaulDeliveries();const clock=overhaulClockRef.current;overhaul.networkPaused=clock?.paused===true;if(overhaul.networkPaused&&!overhaul.phase){raf=requestAnimationFrame(tick);return;}}
      if(overhaul){overhaul.synchronize(state.current.hearts,overhaul.maxHp,state.current.lane,activeLaneCount);overhaul.tick(activeElapsedMs/1000);
        if(overhaul.online){const clock=overhaulClockRef.current;if(clock&&clock.wave===overhaul.wave)overhaul.waveElapsed=sharedWaveElapsed(clock);}
        if(now-overhaulCheckpointAtRef.current>=3000){overhaulCheckpointAtRef.current=now;void saveOverhaulCheckpoint(overhaul);}
        applyOverhaulEffects();if(overhaul.phase){const progress=(wave-1)*WAVE_PROGRESS_LENGTH+Math.min(1,overhaul.waveElapsed/overhaulWaveSeconds(overhaul.name,isOnlineVersus))*WAVE_PROGRESS_LENGTH;waveProgressRef.current=progress;setWaveProgress(progress);return;}}

      if (hasCharacterAbility("trickster_clockwork"))
        clockworkElapsedMsRef.current += dt;
      if (
        anchorLaneLockedRef.current &&
        anchorGuardUntilRef.current <= Date.now()
      ) {
        anchorLaneLockedRef.current = false;
        showAbilityNotice("GROUND HOOK RELEASED · LANE MOVEMENT RESTORED", 900);
      }
      if (activeLegacyCharacter === "misc_muse" && museMixUntilRef.current > 0) {
        const clockNow = Date.now();
        if (museMixUntilRef.current > clockNow) {
          const completedPulses = Math.min(
            3,
            Math.floor((clockNow - museMixStartedAtRef.current) / 10000),
          );
          if (completedPulses > museMixHealPulsesRef.current) {
            const pulses = completedPulses - museMixHealPulsesRef.current;
            museMixHealPulsesRef.current = completedPulses;
            state.current.hearts = Math.min(6, state.current.hearts + pulses);
            setHearts(state.current.hearts);
            showAbilityNotice(`MUSE MIX · +${pulses} HP`, 900);
          }
        } else {
          museMixUntilRef.current = 0;
          audioEngine.setTrack(soundtrack);
          setAbilityStateVersion((value) => value + 1);
          showAbilityNotice("MUSE MIX ENDED · 45 SECOND COOLDOWN", 1100);
        }
      }
      if (timeStopDeadlineRef.current > 0) {
        timeStopRemainingRef.current = Math.max(
          0,
          timeStopDeadlineRef.current - Date.now(),
        );
        if (timeStopRemainingRef.current === 0) {
          timeStopDeadlineRef.current = 0;
          setAbilityStateVersion((value) => value + 1);
          showAbilityNotice(
            permanentObstacleSlowRef.current < 1
              ? "TIME RESUMED · OBSTACLES PERMANENTLY 25% SLOWER"
              : "TIME RESUMED",
            1800,
          );
        }
        raf = requestAnimationFrame(tick);
        return;
      }
      const currentSpeedMultiplier = overhaulWaveSpeed(overhaulRef.current?.name || "Ace",wave);
      startMasteryWave(masteryRuntimeRef.current,wave);
      masteryRuntimeRef.current.elapsed+=dt/1000;
      if(isBotPractice&&botSmokeUntilRef.current>Date.now())botSmokeExposureRef.current+=dt/1000;
      const pacerRushActive =
        activeLegacyCharacter === "runner_pacer" && pacerRushRemainingRef.current > 0;
      if (hasCharacterAbility("runner_velocity")) {
        velocityChargeMsRef.current = Math.min(
          100000,
          velocityChargeMsRef.current + dt,
        );
        const displayPercent = Math.min(
          100,
          Math.floor(velocityChargeMsRef.current / 1000),
        );
        if (displayPercent !== velocityDisplayPercentRef.current) {
          velocityDisplayPercentRef.current = displayPercent;
          setVelocityDisplayPercent(displayPercent);
        }
        const milestone = Math.min(
          100,
          Math.floor(velocityChargeMsRef.current / 10000) * 10,
        );
        if (milestone > velocityMilestoneRef.current) {
          velocityMilestoneRef.current = milestone;
          setAbilityStateVersion((value) => value + 1);
          showAbilityNotice(
            milestone === 100
              ? "MAXIMUM VELOCITY · SCORE ×3 · SPEED ×2"
              : milestone === 50
                ? "VELOCITY 50% · UPBEAT MIX ENGAGED"
                : `VELOCITY ${milestone}% · MOMENTUM RISING`,
            1100,
          );
          if (milestone >= 50) audioEngine.setTrack("energetic");
        }
      }
      const missingHealthRatio = Math.max(
        0,
        Math.min(1, 1 - roundedHealthForConditions(state.current.hearts) / Math.max(0.5, maxHearts)),
      );
      let characterSpeedMultiplier = overhaulRef.current?.modifiers().speed ?? 1;
      if(mastered&&activeCharacter==="runner_dash")characterSpeedMultiplier*=1.15/1.06;
      if(masteryRuntimeRef.current.vaultUntil>masteryRuntimeRef.current.elapsed)characterSpeedMultiplier*=masteryRuntimeRef.current.vaultSpeed;

      if(dashBoostRemainingRef.current>0)characterSpeedMultiplier*=1.5;
      characterSpeedMultiplier*=salveLowHealthMultipliers(state.current.hearts,mastered&&activeCharacter==="medic_salve").speed;
      const obstacleSpeedMultiplier =
        currentSpeedMultiplier *
        characterSpeedMultiplier *
        (hardcoreDuel ? 1.1 : versusMode==="quicksand"&&isVersusRun ? 4 : 1);
      if (activeMapId === "volcano") {
        const previousStationaryMs = volcanoStationaryMsRef.current;
        const nextStationaryMs = previousStationaryMs + dt;
        volcanoStationaryMsRef.current = nextStationaryMs;
        const stationaryDamage = getNewVolcanoStationaryDamage(
          previousStationaryMs / 1000,
          nextStationaryMs / 1000,
        );
        if (stationaryDamage > 0)
          applyDirectMapDamage(
            stationaryDamage,
            "VOLCANO HEAT · KEEP SWITCHING LANES",
          );
      }
      if (hasCharacterAbility("tank_atlas")) {
        atlasLaneElapsedRef.current += dt;
        if (atlasLaneElapsedRef.current >= atlasLaneLimitRef.current) {
          atlasLaneElapsedRef.current = 0;
          resetRunGemStreak();
          const nextHearts = Math.max(0, state.current.hearts - 2);
          const finalCrush = nextHearts <= 0;
          state.current.hearts = nextHearts;
          setHearts(nextHearts);
          void audioEngine.playSfx("hit");
          setFlash("life-two");
          setTimeout(() => setFlash(""), 240);
          showAbilityNotice(
            finalCrush
              ? "WORLD BEARER · THE SKY CRUSHED ATLAS"
              : "WORLD BEARER · SKY CRUSH · -2 HP",
            1200,
          );
          if (finalCrush) {
            setRunning(false);
            setPaused(false);
            setOver(true);
            if (isOnlineVersus) {
              setVersusSelfEliminated(true);
              versusSelfEliminatedRef.current = true;
              setVersusPhase("eliminated");
            }
          }
        }
      }
      if (
        activeMapId !== "terminal" &&
        now - last.current >
          Math.max(330, 980 - wave * 55) /
            activeMapRules.totalObstacleMultiplier
      ) {
        last.current = now;
        const r = Math.random(),
          danger = Math.min(0.82, 0.59 + wave * 0.025),
          baseGemChance = mode === "normal" ? 0.06 : 0.1,
          characterGemMultiplier =
            (hasCharacterAbility("misc_broker") ? 1.25 : 1) *
            (hasCharacterAbility("misc_prospector") ? 1.6 : 1),
          gemChance = hasCharacterAbility("runner_fortune")
            ? getFortuneGemSpawnChance(
                baseGemChance,
                fortuneGemCountRef.current,
              )
            : Math.min(0.3, baseGemChance * characterGemMultiplier),
          gemThreshold = 1 - gemChance,
          versusGemThreshold =
            1 -
            (hasCharacterAbility("runner_fortune")
              ? getFortuneGemSpawnChance(0.025, fortuneGemCountRef.current)
              : 0.025 * characterGemMultiplier),
          attackPickupChance = hasCharacterAbility("misc_broker")
            ? ATTACK_COIN_SPAWN_CHANCE * 1.25
            : ATTACK_COIN_SPAWN_CHANCE,
          sameHazardLimit =
            activeLegacyCharacter === "misc_muse"
              ? 2
              : hasCharacterAbility("misc_scribe")
                ? 3
                : MAX_SAME_HAZARD_STREAK;
        const uncappedHazardChoices =
          ambientHazardStreakRef.current.count >= sameHazardLimit
            ? AMBIENT_HAZARDS.filter(
                (hazard) => hazard !== ambientHazardStreakRef.current.kind,
              )
            : AMBIENT_HAZARDS;
        const scribeCapReached =
          hasCharacterAbility("misc_scribe") &&
          scribeHazard !== null &&
          (scribeSpawnCountsRef.current[scribeHazard] ?? 0) >=
            getScribeHazardCap(wave);
        const hazardChoices = scribeCapReached
          ? uncappedHazardChoices.filter((hazard) => hazard !== scribeHazard)
          : uncappedHazardChoices;
        const randomHazard = () => {
          const plannedWave = waveSpawnPlanRef.current;
          if (
            plannedWave?.wave === wave &&
            plannedWave.cursor < plannedWave.kinds.length
          )
            return plannedWave.kinds[plannedWave.cursor];
          let selected: Kind = "log";
          for (let attempt = 0; attempt < 8; attempt += 1) {
            const natural = chooseNaturalObstacle(
              isVersusRun ? activeMapId : "classic",
            );
            selected = natural === "spike" ? "spikes" : natural;
            if (
              !(scribeCapReached && selected === scribeHazard) &&
              (ambientHazardStreakRef.current.count < sameHazardLimit ||
                selected !== ambientHazardStreakRef.current.kind)
            )
              break;
          }
          return scribeCapReached && selected === scribeHazard
            ? (hazardChoices[
                Math.floor(Math.random() * hazardChoices.length)
              ] ?? "log")
            : selected;
        };
        let kind: Kind;
        const needsPumpkinOutcome = activeMapId === "ruins" &&
          !pumpkinOutcomesRef.current.has(wave) && pumpkinServerWaveRef.current < wave;
        if (needsPumpkinOutcome && pumpkinWaveRef.current !== wave) {
          pumpkinWaveRef.current = wave;
          pumpkinSpawnProgressRef.current =
            (wave - 1) * WAVE_PROGRESS_LENGTH +
            (Math.random() * 0.7 + 0.1) * WAVE_PROGRESS_LENGTH;
        }
        if (
          needsPumpkinOutcome &&
          waveProgressRef.current >= pumpkinSpawnProgressRef.current
        )
          kind = "pumpkin";
        else if (isVersusRun && r < attackPickupChance) kind = "coin";
        else if (!isVersusRun && r < attackPickupChance) kind = "melon";
        else if (isVersusRun && r > versusGemThreshold) kind = "gem";
        else if (activeMapId === "grove" && Math.random() < 0.15)
          kind = "mushroom";
        else if (r < danger || isVersusRun) kind = randomHazard();
        else if (r > gemThreshold) kind = "gem";
        else kind = randomHazard();
        if(overhaul?.name==="Sage"&&overhaul.active("luck")&&!["gem","melon","coin","mushroom","pumpkin"].includes(kind)){
          const luckRoll=Math.random(),normalHazardProbability=Math.max(.1,1-attackPickupChance-(isVersusRun?1-versusGemThreshold:gemChance));
          if(luckRoll<.05/normalHazardProbability)kind="gem";else if(luckRoll<.1/normalHazardProbability)kind="melon";
        }
        const advancePlannedHazard = () => {
          const plannedWave = waveSpawnPlanRef.current;
          if (
            plannedWave?.wave === wave &&
            plannedWave.kinds[plannedWave.cursor] === kind
          )
            plannedWave.cursor += 1;
        };
        const onlineCometRemoval =
          activeLegacyCharacter === "runner_comet" && isOnlineVersus
            ? cometRemovalReceiptsRef.current.find(
                (receipt) => receipt.wave === wave && receipt.kind === kind,
              )
            : undefined;
        const queuedCometRemoval =
          activeLegacyCharacter === "runner_comet" &&
          isHazardKind(kind) &&
          (Boolean(onlineCometRemoval) ||
            (cometRemovalQueueRef.current.wave === wave &&
              (cometRemovalQueueRef.current.counts[kind] ?? 0) > 0));
        if (queuedCometRemoval) {
          if (onlineCometRemoval && versusMatchRef.current) {
            const matchId = versusMatchRef.current;
            cometRemovalReceiptsRef.current =
              cometRemovalReceiptsRef.current.filter(
                (receipt) => receipt.receiptId !== onlineCometRemoval.receiptId,
              );
            void supabase
              .rpc("redeem_1v1_comet_removal", {
                p_match_id: matchId,
                p_receipt_id: onlineCometRemoval.receiptId,
                p_obstacle_id: `natural:${versusPickupNonceRef.current}:${wave}:${kind}:${id.current}`,
              })
              .then(({ error }) => {
                if (error && versusMatchRef.current === matchId)
                  setVersusResult(
                    "COMET REMOVAL RECEIPT COULD NOT BE VERIFIED",
                  );
              });
          } else {
            const remaining =
              (cometRemovalQueueRef.current.counts[kind] ?? 0) - 1;
            cometRemovalQueueRef.current = {
              ...cometRemovalQueueRef.current,
              counts: {
                ...cometRemovalQueueRef.current.counts,
                [kind]: remaining,
              },
            };
          }
          advancePlannedHazard();
          showAbilityNotice(
            `COMET DEFENSE · NATURAL ${kind.toUpperCase()} REMOVED`,
            850,
          );
          setAbilityStateVersion((value) => value + 1);
        } else {
          const currentItems = itemsSnapshotRef.current;
          const activeProspectorWarnings = prospectorWarningRef.current.filter(
            (warning) => warning.spawnAt > Date.now(),
          );
          if (
            activeProspectorWarnings.length !==
            prospectorWarningRef.current.length
          ) {
            prospectorWarningRef.current = activeProspectorWarnings;
            setProspectorWarnings(activeProspectorWarnings);
          }
          const reservedAttackSafeLanes = new Set(
            [
              ...currentItems.filter(
                (item) => item.attackSafeLanes !== undefined && item.y < 91,
              ),
              ...(deferredAttackGroupsRef.current[0] ?? []).filter(
                (item) =>
                  item.attackReleaseProgress === undefined ||
                  item.attackReleaseProgress <= waveProgressRef.current,
              ),
            ].flatMap((item) =>
              item.attackSafeLanes
                ? [...item.attackSafeLanes]
                : Number.isInteger(item.attackEscapeLane)
                  ? [Number(item.attackEscapeLane)]
                  : [],
            ),
          );
          const queuedAttackLanes = new Set(
            (deferredAttackGroupsRef.current[0] ?? [])
              .filter(
                (item) =>
                  item.attackReleaseProgress === undefined ||
                  item.attackReleaseProgress <= waveProgressRef.current,
              )
              .map((item) => item.lane),
          );
          const hazardLanes = new Set(
            currentItems
              .filter((item) => isHazardKind(item.kind) && item.y < 18)
              .map((item) => item.lane),
          );
          const hazardLaneLimitReached =
            isHazardKind(kind) &&
            (hazardLanes.size >=
              (isVersusRun
                ? Math.max(1, activeLaneCount - 1)
                : modeRules.hazardLaneLimit) ||
              (activeLegacyCharacter === "misc_muse" &&
                getMuseRemainingObstacleSlots(
                  currentItems.filter(
                    (item) => isHazardKind(item.kind) && item.y < 108,
                  ).length,
                ) === 0));
          // A lane stays occupied until its current object leaves the track.
          // This prevents fast barrels or snowflakes from overtaking rocks,
          // gems, and every other slower object in the same lane.
          const blocked = new Set(
            currentItems
              .filter(
                (item) =>
                  item.y < 108 &&
                  (!item.scheduledAt || item.scheduledAt <= Date.now()),
              )
              .map((item) => item.lane),
          );
          const spawnableLanes =
            kind === "current"
              ? [...getCurrentAllowedLaneIndexes(activeMapId)]
              : getTrackLanes(activeLaneCount);
          const lanes = hazardLaneLimitReached
            ? []
            : spawnableLanes.filter(
                (lane) =>
                  !blocked.has(lane) &&
                  !queuedAttackLanes.has(lane) &&
                  (!isHazardKind(kind) || !reservedAttackSafeLanes.has(lane)),
              );
          if (lanes.length > 0) {
            if (kind === "pumpkin") pumpkinSpawnProgressRef.current = Infinity;
            const spawnLane = lanes[Math.floor(Math.random() * lanes.length)];
            advancePlannedHazard();
            if (isHazardKind(kind)) {
              const previous = ambientHazardStreakRef.current;
              ambientHazardStreakRef.current =
                previous.kind === kind
                  ? { kind, count: previous.count + 1 }
                  : { kind, count: 1 };
              if (hasCharacterAbility("misc_scribe"))
                scribeSpawnCountsRef.current[kind] =
                  (scribeSpawnCountsRef.current[kind] ?? 0) + 1;
            }
            const nextItemId = id.current++;
            let scheduledAt: number | undefined;
            if (kind === "gem" && hasCharacterAbility("misc_prospector")) {
              const schedule = getProspectorGemWarningSchedule(
                nextItemId,
                spawnLane,
                Date.now() + 4000,
                activeLaneCount,
              );
              scheduledAt = schedule.spawnAtMs;
              const warning = {
                itemId: nextItemId,
                lane: schedule.lane,
                spawnAt: schedule.spawnAtMs,
              };
              prospectorWarningRef.current = [
                ...prospectorWarningRef.current,
                warning,
              ];
              setProspectorWarnings(prospectorWarningRef.current);
              showAbilityNotice(
                `GEM SURVEY · GEM IN LANE ${spawnLane + 1} IN 4 SECONDS`,
                1500,
              );
            }
            const masteryTags=decorateMasteryItem(masteryRuntimeRef.current,{id:nextItemId,kind},activeCharacter,mastered,flairEffects.dashGreenDenominator===90,Math.random(),isHazardKind(kind));
            const nextItems = [
              ...currentItems,
              {
                id: nextItemId,
                lane: spawnLane,
                y: -10,
                kind,
                scheduledAt,
                spawnedWave: wave,
                ...masteryTags,
                ...(overhaul?.decorate({id:nextItemId,kind,lane:spawnLane,y:-10})||{}),
              },
            ];
            itemsSnapshotRef.current = nextItems;
            setItems(nextItems);
          }
        }
      }
      const nextFrameItems=((old:Item[]) => {
        let clearRecoveryZone = false;
        if (activeMapId === "terminal") {
          const course = terminalCourseRef.current;
          const elapsed = course.startsAt
            ? Math.max(0, Date.now() - course.startsAt)
            : 0;
          old = visibleTerminalCourse(
            combineTerminalCourse(
              course.items,
              terminalSharedAttacksRef.current,
            ),
            elapsed,
            terminalConsumedRef.current,
          );
        }
        old=old.map(item=>({...item,...decorateMasteryItem(masteryRuntimeRef.current,item,activeCharacter,mastered,flairEffects.dashGreenDenominator===90,Math.random(),isHazardKind(item.kind))}));
        let clearDamagedLane = false;
        let relayDischarge = false;
        const getItemSpeedFactor = (item: Item) => {
          const isHazard = isHazardKind(item.kind);
          let speedFactor =
            item.formationSpeed !== undefined
              ? item.formationSpeed
              : item.kind === "barrel"
                ? 1.75
                : item.kind === "current"
                  ? 1.75 * CURRENT_RULES.barrelSpeedMultiplier
                  : item.kind === "pumpkin"
                    ? 1
                    : item.kind === "car"
                      ? 1.28
                      : item.kind === "log"
                        ? 0.72
                        : item.kind === "rock"
                          ? 0.3
                          : item.kind === "vortex"
                            ? VORTEX_SPEED_FACTOR
                            : 1;
          if (isHazard) {
            speedFactor *= permanentObstacleSlowRef.current;
            if (beaconActiveRef.current) speedFactor *= 0.5;
            if (obstacleFreezeUntilRef.current > Date.now()) speedFactor = 0;
            if (hasCharacterAbility("runner_drift"))
              speedFactor *= 1 + driftStackPercentRef.current;
            if (hasCharacterAbility("trickster_clockwork")) {
              const slow = Math.min(
                0.6,
                0.1 + (clockworkElapsedMsRef.current / 1000) * 0.005,
              );
              speedFactor *= 1 - slow;
            }
            if (
              hasCharacterAbility("tank_colossus") &&
              roundedHealthForConditions(state.current.hearts) > 3
            )
              speedFactor *= Math.max(
                0.2,
                1 - (roundedHealthForConditions(state.current.hearts) - 3) * 0.05,
              );
            if (
              hasCharacterAbility("trickster_jester") &&
              jesterEffectRef.current.kind === "neutral"
            )
              speedFactor *= 1 + jesterEffectRef.current.percent;
          }
          if (
            isHazard &&
            item.formationSpeed === undefined &&
            activeMapId === "factory"
          )
            speedFactor *= getFactoryObstacleSpeedMultiplier(
              item.lane,
              factoryConveyorRef.current,
            );
          if (isHazard && hasCharacterAbility("misc_nomad"))
            speedFactor *= 0.93;
          if (
            item.formationSpeed === undefined &&
            item.kind === "spikes" &&
            hasCharacterAbility("misc_tinker")
          )
            speedFactor *= 0.75;
          if (
            item.formationSpeed === undefined &&
            (item.kind === "rock" || item.kind === "spikes") &&
            hasCharacterAbility("misc_lantern")
          )
            speedFactor *= 0.85;
          if (
            item.formationSpeed === undefined &&
            item.kind === "snowflake" &&
            hasCharacterAbility("misc_weaver")
          )
            speedFactor *= 0.65;
          if (
            (item.kind === "gem" ||
              item.kind === "coin" ||
              item.kind === "melon") &&
            hasCharacterAbility("misc_harvester")
          )
            speedFactor *= 0.55;
          if (isHazard && activeLegacyCharacter === "misc_muse" && museReward)
            speedFactor *= 1 - museReward.hazardSlow;
          if (
            item.formationSpeed === undefined &&
            item.kind === "barrel" &&
            activeLegacyCharacter === "tank_sentinel" &&
            sentinelBarrelSlowUntilRef.current > Date.now()
          )
            speedFactor *= 0.25;
          // Purchased formations start from one shared speed so mixed obstacle
          // types keep the same readable safe route. Global character effects
          // still apply, including freeze, Drift, Clockwork, and Jester.
          if(overhaul){
            const mods=overhaul.modifiers();speedFactor*=isHazard?mods.hazardSpeed:mods.pickupSpeed;
            speedFactor*=overhaulItemSpeed(overhaul.context,item.kind,item.lane);
            if(item.accelerated)speedFactor*=2;
            if((item.stoppedUntil||0)>overhaul.elapsed)speedFactor=0;
          }
          return speedFactor;
        };
        const nextYById = new Map<number, number>();
        const itemsByLane = new Map<number, Item[]>();
        old.forEach((item) => {
          const laneItems = itemsByLane.get(item.lane) ?? [];
          laneItems.push(item);
          itemsByLane.set(item.lane, laneItems);
        });
        itemsByLane.forEach((laneItems) => {
          let frontY = Number.POSITIVE_INFINITY;
          [...laneItems]
            .sort((left, right) => right.y - left.y || left.id - right.id)
            .forEach((item) => {
              if (item.scheduledAt && item.scheduledAt > Date.now()) {
                // Prospector's five-second survey is only a warning. The gem
                // does not reserve its lane or push live objects backward
                // until it actually materializes.
                nextYById.set(item.id, item.y);
                return;
              }
              const proposedY = item.sharedCourse
                ? item.y
                : pendingKatanaReflectionIdsRef.current.has(item.id)
                  ? 65
                  : item.y +
                    BASE_ITEM_SPEED *
                      obstacleSpeedMultiplier *
                      getItemSpeedFactor(item) *
                      dt;
              const separatedY = Number.isFinite(frontY)
                ? Math.min(proposedY, frontY - MIN_SAME_LANE_GAP)
                : proposedY;
              nextYById.set(item.id, separatedY);
              frontY = separatedY;
            });
        });
        old.forEach(item=>{
          const y=nextYById.get(item.id)??item.y,previous=masteryItemPositionRef.current.get(item.id)??item.y;
          masteryItemVelocityRef.current.set(item.id,Math.max(0,y-previous)/(dt/1000));
          masteryItemPositionRef.current.set(item.id,y);
        });
        const activeProspectorWarnings = prospectorWarningRef.current.filter(
          (warning) => warning.spawnAt > Date.now(),
        );
        if (
          activeProspectorWarnings.length !==
          prospectorWarningRef.current.length
        ) {
          prospectorWarningRef.current = activeProspectorWarnings;
          setProspectorWarnings(activeProspectorWarnings);
        }
        const advanced = old.flatMap((item) => {
          if(state.current.hearts<=0)return [item];
          const isHazard = isHazardKind(item.kind);
          const n = {
            ...item,
            y: nextYById.get(item.id) ?? item.y,
          };
          if (
            activeLegacyCharacter === "runner_flare" &&
            flareActiveUntilRef.current > Date.now() &&
            n.lane === flareLaneRef.current &&
            (n.kind === "log" || n.kind === "barrel" || n.kind === "snowflake")
          ) {
            // Flare burns the hazard. Like Hex and Relay, its incoming token
            // is acknowledged with the wave, never spent as a Pitch block.
            return [];
          }
          if (pendingKatanaReflectionIdsRef.current.has(n.id)) return [n];
          const crossedRunnerBand = item.y < 91 && n.y >= 65;
          if(overhaul?.name==="Paradox"&&crossedRunnerBand&&n.lane===overhaul.ghostLane){
            if(overhaul.paradoxContact(n.id,n.kind))overhaulApplyEffectsRef.current();
            if(n.lane!==state.current.lane)return [];
          }
          const splitContact=overhaul?.split&&n.lane===overhaul.secondLane;
          if (
            n.kind === "vortex" &&
            crossedRunnerBand &&
            Math.abs(n.lane - state.current.lane) === 1 &&
            !vortexSeenRef.current.has(n.id)
          ) {
            vortexSeenRef.current.add(n.id);
            vortexGravityRef.current = {
              blockedDirection: Math.sign(state.current.lane - n.lane),
              until: Date.now() + 500,
            };
            void audioEngine.playSfx("vortex");
            showAbilityNotice("VORTEX · GRAVITATED", 500);
          }
          if(overhaul?.hasPassive("Rogue")&&isHazard&&Math.abs(n.lane-state.current.lane)===1&&crossedRunnerBand)overhaul.nearDodge(n);
          const abilityGraze =
            activeLegacyCharacter === "trickster_rogue" &&
            isHazard &&
            Math.abs(n.lane - state.current.lane) === 1 &&
            crossedRunnerBand &&
            !rogueGrazedItemIdsRef.current.has(n.id);
          if (abilityGraze) {
            rogueGrazedItemIdsRef.current.add(n.id);
            if (
              activeLegacyCharacter === "trickster_rogue" &&
              rogueGrazeCooldownUntilRef.current <= Date.now()
            ) {
              rogueGrazeCooldownUntilRef.current = Date.now() + 5000;
              rogueGrazeMeterRef.current += 1;
              setAbilityStateVersion((value) => value + 1);
              showAbilityNotice(
                `SHADOW METER · ${rogueGrazeMeterRef.current} GRAZE${rogueGrazeMeterRef.current === 1 ? "" : "S"}`,
                850,
              );
            }
          }
          const rangerPickup =
            (hasCharacterAbility("runner_ranger") || ["Trunk","Orbit"].includes(overhaul?.name||"")&&n.kind==="melon") &&
            (n.kind === "gem" || n.kind === "coin" || n.kind === "melon") &&
            Math.abs(n.lane - state.current.lane) <= 1;
          const rangerPulled = rangerPickup && n.lane !== state.current.lane;
          const currentInteraction =
            n.kind === "current"
              ? resolveCurrentInteraction(
                  activeMapId,
                  state.current.lane,
                  n.lane,
                )
              : null;
          const currentContact =
            currentInteraction !== null && currentInteraction.kind !== "none";
          if(overhaul&&crossedRunnerBand&&n.kind==="current"&&currentInteraction?.kind==="push")overhaul.currentPush();
          if (
            !damageLockedRef.current &&
            (n.lane === state.current.lane || splitContact || overhaul?.active("networkChip")&&isHazard || rangerPickup || currentContact) &&
            crossedRunnerBand
          ) {
            let phantomIgnore = false;
            let overhaulHit:ReturnType<OverhaulRuntime["hit"]>|null=null;
            if(overhaul){
              overhaul.synchronize(state.current.hearts,overhaul.maxHp,state.current.lane,activeLaneCount);
              if(overhaul.specialContact(n))return [];
              if(isHazard&&activeLegacyCharacter==="__overhaul__"&&!(n.kind==="current"&&currentInteraction?.kind==="push")){
                const occupied=new Set(old.filter(item=>isHazardKind(item.kind)&&item.y>=65&&item.y<102).map(item=>item.lane));
                const safe=getTrackLanes(activeLaneCount).filter(lane=>lane!==state.current.lane&&!occupied.has(lane));
                const base=n.kind==="snowflake"?0:n.kind==="rock"?2:n.kind==="barrel"?.5:n.kind==="current"?currentInteraction?.damage??.5:1;
                overhaulHit=overhaul.hit(n.kind as import("./overhaul-passives").OverhaulHazard,base*(n.overhaulDamageMultiplier||1),safe);
                if(overhaulHit.melon){overhaul.pickup("melon");scoreRef.current+=Math.floor(melonBaseScore(wave,isVersusRun?versusMode:undefined)*overhaul.modifiers().score);setScore(scoreRef.current);return [];}
                if(overhaulHit.ignored)return [];
              }
            }

            if (n.sharedCourse) terminalConsumedRef.current.add(n.id);
            const masteryRuntime=masteryRuntimeRef.current;
            if(isHazard&&n.kind!=="snowflake"&&flairEffects.postHitSeconds>0&&flairPostHitUntilRef.current>masteryRuntime.elapsed){
              flairPostHitUntilRef.current=masteryRuntime.elapsed+flairEffects.postHitSeconds;
              if(flairEffects.postHitInvincible)grantInvincibility(flairEffects.postHitSeconds*1000);
            }
            if(n.dashGreen&&activeLegacyCharacter==="runner_dash"&&mastered&&dashShieldUntilRef.current>Date.now()){
              masteryRuntime.resolvedMisses.add(n.id);
              const greenEventId=crypto.randomUUID();
              recordMastery({type:"block",source:"dash",green:true,event_id:greenEventId});
              const before=state.current.hearts;
              if(isOnlineVersus&&versusMatchRef.current){
                const matchId=versusMatchRef.current,uid=userIdRef.current,generation=authSessionGenerationRef.current;
                void flushMastery().then(async ok=>{
                  if(!ok||userIdRef.current!==uid||authSessionGenerationRef.current!==generation||versusMatchRef.current!==matchId||masteryRuntimeRef.current!==masteryRuntime)return;
                  const {data,error}=await supabase.rpc("apply_mastery_heal",{p_match_id:matchId,p_event_id:greenEventId,p_kind:"dash-green"});
                  if(userIdRef.current!==uid||authSessionGenerationRef.current!==generation||versusMatchRef.current!==matchId||masteryRuntimeRef.current!==masteryRuntime||!state.current.running)return;
                  if(error){showAbilityNotice("GREEN DASH · HEAL COULD NOT SYNC",1100);return;}
                  const authoritative=Number(data?.hearts);
                  if(Number.isFinite(authoritative)){const healed=Math.max(state.current.hearts,Math.min(maxHearts,authoritative,state.current.hearts+1));state.current.hearts=healed;setHearts(healed);}
                }).catch(()=>{if(masteryRuntimeRef.current===masteryRuntime)showAbilityNotice("GREEN DASH · HEAL COULD NOT SYNC",1100);});
              }else{
                state.current.hearts=Math.min(maxHearts,before+(healingEnabled?getAllowedHealing(activeMapId,1):0));setHearts(state.current.hearts);
                if(state.current.hearts>before)recordMastery({type:"heal",source:"other",amount:state.current.hearts-before});
              }
              grantInvincibility(2000);void audioEngine.playSfx("heal");
              showAbilityNotice(isOnlineVersus?"GREEN DASH · 2 SECOND SHIELD · HEAL SYNCING":"GREEN DASH · +1 HP · 2 SECOND SHIELD",1100);return [];
            }
            if(mastered&&activeLegacyCharacter==="tank_guard"&&isHazard&&(n.guardBlue||n.kind==="snowflake"||invincibleUntilRef.current<=Date.now())){
              const contact=resolveGuardContact(masteryRuntime,n.kind as import("./mastery-rules").MasteryHazard,wave,(waveProgressRef.current%WAVE_PROGRESS_LENGTH)/WAVE_PROGRESS_LENGTH,!!n.guardBlue);
              if(contact.immune){void audioEngine.playSfx("shield");showAbilityNotice(`GUARD MEMORY · ${n.kind.toUpperCase()} IMMUNE`,800);return [];}
              if(contact.blue){
                masteryRuntime.resolvedMisses.add(n.id);
                const damage=guardBlueDamage(state.current.hearts);
                collisionWaveRef.current=wave;
                if(damage>0){recordMastery({type:"damage",hazard:n.kind as import("./mastery-rules").MasteryHazard,before:state.current.hearts,damage,baseDamage:0.5});applyCharacterSelfDamage(damage,"GUARD BLUE · TYPE IMMUNITY FOR THIS WAVE");}
                else showAbilityNotice("GUARD BLUE · TYPE IMMUNITY FOR THIS WAVE",1000);
                return [];
              }
            }
            if(isHazard&&mastered&&activeLegacyCharacter==="trickster_smoke"&&masteryRuntime.smokeBombs===0&&Math.random()<0.5){
              const occupied=new Set(old.filter(item=>isHazardKind(item.kind)&&item.y>=42&&item.y<=104).map(item=>item.lane));
              const safe=getTrackLanes(activeLaneCount).filter(candidate=>candidate!==state.current.lane&&!occupied.has(candidate));
              if(safe.length){const destination=safe[Math.floor(Math.random()*safe.length)];state.current.lane=destination;setLane(destination);if(isOnlineVersus&&versusMatchRef.current)void supabase.rpc("update_1v1_position",{p_match_id:versusMatchRef.current,p_lane_index:destination});showAbilityNotice("LIFEGUESS · HIT DODGED",900);return [];}
            }
            if (
              activeMapId === "terminal" &&
              (n.kind === "rock" || n.kind === "spikes")
            ) {
              if (terminalSwordRef.current.durability === 1)
                void audioEngine.playSfx("swordBreak");
              terminalSwordRef.current = {
                ...terminalSwordRef.current,
                durability: Math.max(
                  0,
                  terminalSwordRef.current.durability - 1,
                ),
              };
              setTerminalSwordVersion((value) => value + 1);
              if (isOnlineVersus && versusMatchRef.current)
                void supabase.rpc("record_1v1_terminal_contact", {
                  p_match_id: versusMatchRef.current,
                  p_item_id: String(n.id),
                  p_kind: n.kind,
                });
            }
            if (isHazard) {
              collisionWaveRef.current = wave;
              if (hasCharacterAbility("runner_velocity")) {
                velocityChargeMsRef.current = 0;
                velocityMilestoneRef.current = 0;
                velocityDisplayPercentRef.current = 0;
                setVelocityDisplayPercent(0);
                setAbilityStateVersion((value) => value + 1);
                showAbilityNotice("FULL VELOCITY · MOMENTUM RESET", 800);
              }
              if (activeLegacyCharacter === "trickster_phantom") {
                const priorHits = phantomKindHitsRef.current[n.kind] ?? 0;
                const ignoreCount =
                  !phantomLordRef.current && wave % 2 === 0 ? 2 : 1;
                phantomKindHitsRef.current[n.kind] = priorHits + 1;
                phantomIgnore = priorHits < ignoreCount;
              }
            }
            if (rangerPulled)
              showAbilityNotice("PICKUP MAGNET · ADJACENT PICKUP");
            if (
              n.kind === "gem" ||
              n.kind === "coin" ||
              n.kind === "melon" ||
              n.kind === "mushroom" || n.kind === "pumpkin"
            ) {
              if (processedPickupIdsRef.current.has(n.id)) return [];
              processedPickupIdsRef.current.add(n.id);
              masteryRuntimeRef.current.resolvedMisses.add(n.id);
              if (hasCharacterAbility("runner_courier")) {
                courierBoostRemainingRef.current = 4000;
                showAbilityNotice("SPECIAL DELIVERY · SCORE ×1.25", 900);
              }
            }
            if (isHazard && lifelineImmuneKindsRef.current.has(n.kind)) {
              void audioEngine.playSfx("shield");
              showAbilityNotice(
                `LIFELINE · ${n.kind.toUpperCase()} IMMUNE`,
                850,
              );
              return [];
            }
            if (isHazard && beaconActiveRef.current && n.kind === "spikes") {
              void audioEngine.playSfx("shield");
              showAbilityNotice("BEACON · SPIKES DEACTIVATED", 850);
              return [];
            }
            if (
              isHazard &&
              reviveFlyingRef.current &&
              (n.kind === "log" || n.kind === "spikes")
            ) {
              showAbilityNotice("FLIGHT · OBSTACLE CLEARED", 750);
              return [];
            }
            if (
              isHazard &&
              hasCharacterAbility("medic_seraph") &&
              seraphTeleportChanceRef.current > 0 &&
              Math.random() * 100 < seraphTeleportChanceRef.current
            ) {
              const occupiedLanes = new Set(
                old
                  .filter(
                    (candidate) =>
                      candidate.id !== n.id &&
                      isHazardKind(candidate.kind) &&
                      candidate.y >= 48 &&
                      candidate.y <= 102,
                  )
                  .map((candidate) => candidate.lane),
              );
              const emptyLanes = getTrackLanes(activeLaneCount).filter(
                (candidateLane) =>
                  candidateLane !== state.current.lane &&
                  !occupiedLanes.has(candidateLane),
              );
              if (emptyLanes.length > 0) {
                const destination =
                  emptyLanes[Math.floor(Math.random() * emptyLanes.length)];
                state.current.lane = destination;
                setLane(destination);
                seraphTeleportChanceRef.current = Math.max(
                  0,
                  seraphTeleportChanceRef.current - 5,
                );
                setAbilityStateVersion((value) => value + 1);
                if (isOnlineVersus && versusMatchRef.current)
                  void supabase.rpc("update_1v1_position", {
                    p_match_id: versusMatchRef.current,
                    p_lane_index: destination,
                  });
                showAbilityNotice(
                  `SERAPHIC SHIFT · ${seraphTeleportChanceRef.current}% REMAINS`,
                  1000,
                );
                void audioEngine.playSfx("shield");
                return [];
              }
            }
            if (
              isHazard &&
              hasCharacterAbility("runner_vector") &&
              (state.current.lane === 0 ||
                state.current.lane === activeLaneCount - 1) &&
              vectorBlockWaveRef.current !== wave
            ) {
              vectorBlockWaveRef.current = wave;
              showAbilityNotice("EDGE VECTOR · FIRST EDGE HIT BLOCKED", 900);
              void audioEngine.playSfx("shield");
              return [];
            }
            if (
              isHazard &&
              activeLegacyCharacter === "medic_oracle" &&
              oracleInvincibleWaveRef.current === wave
            ) {
              showAbilityNotice("NO-HIT PROPHECY · INVINCIBLE", 800);
              return [];
            }
            if (isHazard && activeMapId === "pitch") {
              const attackKind: AttackId =
                n.kind === "spikes" ? "spike" : (n.kind as AttackId);
              const katanaCollision = resolvePitchKatanaCollision(
                pitchKatanaRef.current,
                attackKind,
                Date.now(),
              );
              if (katanaCollision.kind !== "inactive") {
                void audioEngine.playSfx("katanaBlock");
                pitchKatanaRef.current = katanaCollision.state;
                setPitchKatanaVersion((value) => value + 1);
                const reflectionId = `katana:${versusPickupNonceRef.current}:${n.attackToken ?? n.id}`;
                if (isOnlineVersus && versusMatchRef.current) {
                  const matchId = versusMatchRef.current;
                  const waitsForServer = katanaCollision.kind === "deflected";
                  if (waitsForServer)
                    pendingKatanaReflectionIdsRef.current.add(n.id);
                  const request = { userId: userIdRef.current, generation: authSessionGenerationRef.current, matchId };
                  // The legacy three-argument wrapper forwards null here.
                  // Always name the four-argument overload to keep routing unambiguous.
                  const reflectionArgs = {
                    p_match_id: matchId,
                    p_reflection_id: reflectionId,
                    p_obstacle_type: attackKind,
                    p_source_attack_id: n.attackToken ?? null,
                  };
                  void Promise.resolve(supabase.rpc("reflect_1v1_attack", reflectionArgs))
                    .catch(() => ({data:null, error:{message:"KATANA SYNC INTERRUPTED"}}))
                    .then(({ data, error }) => {
                      if (!mapRequestIsCurrent(request, {
                        userId: userIdRef.current, generation: authSessionGenerationRef.current,
                        sessionUserId: authSessionUserIdRef.current, matchId: versusMatchRef.current,
                      })) return;
                      pendingKatanaReflectionIdsRef.current.delete(n.id);
                      if (waveRef.current !== wave || !state.current.running) return;
                      if (error || data?.match_id !== matchId ||
                          data?.reflection_id !== reflectionId ||
                          data?.outcome !== (waitsForServer ? "reflected" : "broken")) {
                        setVersusResult(error?.message ?? "KATANA SYNC INTERRUPTED");
                        void hydrateVersusStateRef.current?.(matchId, true);
                        if (waitsForServer) {
                          pitchKatanaRef.current = {
                            ...pitchKatanaRef.current,
                            activeUntilMs: 0,
                            hitDuringActivation: true,
                            whiffSettled: true,
                          };
                          setPitchKatanaVersion((value) => value + 1);
                          showAbilityNotice("KATANA REFLECTION REJECTED", 1100);
                        }
                        return;
                      }
                      const cooldownValue =
                        data?.katana_cooldown_until ??
                        data?.katana_cooldown_ends_at;
                      const cooldown =
                        typeof cooldownValue === "string"
                          ? Date.parse(cooldownValue)
                          : NaN;
                      pitchKatanaRef.current = {
                        ...pitchKatanaRef.current,
                        broken:
                          pitchKatanaRef.current.broken ||
                          Boolean(data?.katana_broken),
                        activeUntilMs: data?.katana_broken
                          ? 0
                          : pitchKatanaRef.current.activeUntilMs,
                        cooldownUntilMs: Number.isFinite(cooldown)
                          ? cooldown
                          : pitchKatanaRef.current.cooldownUntilMs,
                      };
                      setPitchKatanaVersion((value) => value + 1);
                      if (waitsForServer) {
                        // The next frame reads this snapshot before React may
                        // commit. Remove the confirmed hazard from both.
                        itemsSnapshotRef.current = itemsSnapshotRef.current.filter(candidate => candidate.id !== n.id);
                        setItems(itemsSnapshotRef.current);
                        void audioEngine.playSfx("shield");
                        setFlash("shield");
                        setTimeout(() => setFlash(""), 150);
                        showAbilityNotice(
                          `${attackKind.toUpperCase()} REFLECTED`,
                          900,
                        );
                      }
                    });
                  if (waitsForServer) return [{ ...n, y: 65 }];
                } else if (isBotPractice && katanaCollision.sendToOpponent)
                  playerAttacksAgainstBotRef.current.push(attackKind);
                if (katanaCollision.kind === "deflected" && !isOnlineVersus) {
                  void audioEngine.playSfx("shield");
                  setFlash("shield");
                  setTimeout(() => setFlash(""), 150);
                  showAbilityNotice(
                    `${attackKind.toUpperCase()} REFLECTED`,
                    900,
                  );
                  return [];
                }
                showAbilityNotice("ROCK SHATTERED YOUR KATANA", 1300);
              }
            }
            if (
              activeLegacyCharacter === "trickster_phantom" &&
              wave % 5 === 0 &&
              phantomBloodmoonKindsRef.current.has(n.kind)
            ) {
              state.current.hearts = Math.min(
                phantomHealthCapRef.current,
                state.current.hearts + 2,
              );
              setHearts(state.current.hearts);
              void audioEngine.playSfx("shield");
              showAbilityNotice(
                `BLOODMOON ${n.kind.toUpperCase()} · +2 HP`,
                1000,
              );
              return [];
            }
            const vialAllegianceActive =
              !!overhaulRef.current?.active("vial");
            if (vialAllegianceActive && n.kind === "current") {
              const previousLane = state.current.lane;
              if (previousLane !== n.lane) {
                state.current.lane += Math.sign(n.lane - previousLane);
                setLane(state.current.lane);
                if (isOnlineVersus && versusMatchRef.current)
                  void supabase.rpc("update_1v1_position", {
                    p_match_id: versusMatchRef.current,
                    p_lane_index: state.current.lane,
                  });
                showAbilityNotice(
                  "SWITCHED CURRENT · PULLED ONE LANE CLOSER",
                  950,
                );
              } else {
                showAbilityNotice(
                  "SWITCHED CURRENT · NO EFFECT IN ITS LANE",
                  850,
                );
              }
              return [];
            }
            if (vialAllegianceActive && n.kind === "snowflake") {
              state.current.hearts = Math.min(
                maxHearts,
                state.current.hearts + 1,
              );
              setHearts(state.current.hearts);
              clearFreezeEffect();
              showAbilityNotice("SWITCHED SNOWFLAKE · +1 HP", 900);
              return [];
            }
            if (vialAllegianceActive && isHazard) {
              const healing =
                n.kind === "rock" ? 2 : n.kind === "barrel" ? 0.5 : 1;
              state.current.hearts = Math.min(
                maxHearts,
                state.current.hearts + healing,
              );
              setHearts(state.current.hearts);
              showAbilityNotice(
                `SWITCHED ${n.kind.toUpperCase()} · +${healing} HP`,
                900,
              );
              return [];
            }
            if (n.kind === "pumpkin") {
              recordRuinsPumpkin(n.spawnedWave ?? wave, true);
              void audioEngine.playSfx("gem");
              showAbilityNotice("PUMPKIN COLLECTED", 750);
            } else if (n.kind === "mushroom") {
              void audioEngine.playSfx("gem");
              scoreRef.current += GROVE_RULES.mushroomScore;
              setScore(scoreRef.current);
              setVersusSelfMushrooms((value) => value + 1);
              showAbilityNotice(
                `MUSHROOM · +${GROVE_RULES.mushroomScore} SCORE`,
                900,
              );
              const matchId = versusMatchRef.current;
              if (isOnlineVersus && matchId)
                void supabase
                  .rpc("award_1v1_mushroom", {
                    p_match_id: matchId,
                    p_wave: wave,
                    p_pickup_id: `mushroom:${versusPickupNonceRef.current}:${n.id}`,
                  })
                  .then(({ data, error }) => {
                    if (error || versusMatchRef.current !== matchId) {
                      if (error) setVersusResult(error.message);
                      return;
                    }
                    const authoritativeScore = Number(data?.score);
                    if (Number.isFinite(authoritativeScore)) {
                      scoreRef.current = Math.max(
                        scoreRef.current,
                        Math.max(0, authoritativeScore),
                      );
                      setScore(scoreRef.current);
                    }
                    const authoritativeMushrooms = Number(
                      data?.current_wave_mushrooms ?? data?.wave_mushrooms,
                    );
                    if (Number.isFinite(authoritativeMushrooms))
                      setVersusSelfMushrooms(
                        Math.max(0, authoritativeMushrooms),
                      );
                    applyAuthoritativeVersusPoints(data?.obstacle_points);
                  });
            } else if (n.kind === "gem") {
              const streakPickup = n.guardBlue && !isVersusRun
                ? guardBlueGemPickup(gemStreakRef.current)
                : advanceGemStreak({ consecutivePickups: gemStreakRef.current });
              const pickup=overhaul?.pickup("gem",streakPickup.state.consecutivePickups);
              if(pickup?.handled)return [];

              masteryRuntime.resolvedMisses.add(n.id);
              void audioEngine.playSfx("gem");
              gemStreakRef.current = streakPickup.state.consecutivePickups;
              // Duels use the hitless chain for character effects, while the
              // wallet still gets the match receipt's one-Gem base reward.
              if (isVersusRun && gemStreakRef.current > 1)
                showAbilityNotice(`GEM STREAK · ${gemStreakRef.current}`, 950);
              const gemAward = isVersusRun ? 1 : pickup?.gemCount ?? streakPickup.gemsAwarded;
              const adjustedGemAward = hasCharacterAbility(
                "trickster_pickpocket",
              )
                ? gemAward * 2
                : gemAward;
              const brokerBanksGem =
                hasCharacterAbility("misc_broker") && !isVersusRun;
              if (brokerBanksGem) {
                brokerFundsRef.current = addToBrokerFund(
                  brokerFundsRef.current,
                  "gems",
                  adjustedGemAward,
                );
                setAbilityStateVersion((value) => value + 1);
                showAbilityNotice(
                  `BROKER GEM FUND · +${adjustedGemAward}`,
                  900,
                );
              } else if (!isBotPractice && !runIsTestModeRef.current) {
                const total = gemsRef.current + adjustedGemAward;
                gemsRef.current = total;
                setGems(total);
                setGemBump(false);
                requestAnimationFrame(() => setGemBump(true));
                setTimeout(() => setGemBump(false), 500);
                if (guest && adjustedGemAward > 1)
                  showAbilityNotice(
                    `GEM STREAK ×${streakPickup.multiplier} · +${adjustedGemAward} GEMS`,
                    950,
                  );
              }
              if (hasCharacterAbility("runner_spark")) {
                sparkGemCountRef.current += 1;
                setAbilityStateVersion((value) => value + 1);
                showAbilityNotice(
                  `CRYSTAL CHARGE · PERMANENT RUN SCORE +${sparkGemCountRef.current}%`,
                  900,
                );
              }
              if (hasCharacterAbility("runner_fortune")) {
                fortuneGemCountRef.current += 1;
                setAbilityStateVersion((value) => value + 1);
                showAbilityNotice(
                  `FORTUNE FINDER · +${fortuneGemCountRef.current}% GEM CHANCE`,
                  900,
                );
              }
              if (hasCharacterAbility("misc_harvester"))
                harvesterCountsRef.current.gems += 1;
              if (
                healingEnabled &&
                hasCharacterAbility("medic_bloom") &&
                !reviveFlyingRef.current &&
                (mastered || bloomGemWaveRef.current !== wave)
              ) {
                const healAmount=resolveBloomCollection(masteryRuntime,n.id,mastered);
                bloomGemWaveRef.current = wave;
                masteryHealSourceRef.current="bloom";
                setHearts((value) => {
                  const healed = Math.min(maxHearts, value + healAmount);
                  state.current.hearts = healed;
                  return healed;
                });
                showAbilityNotice(`HEALING BLOOM · +${healAmount} HP`, 850);
              }
              if (hasCharacterAbility("medic_tonic")) {
                setTonicIngredients((value) => value + 1);
                showAbilityNotice("FIELD ALCHEMY · +1 INGREDIENT", 750);
              }
              if (activeLegacyCharacter === "medic_vial") {
                const vialDamage =
                  vialAllegianceUntilRef.current > Date.now() ? 2 : 1;
                applyCharacterSelfDamage(
                  vialDamage,
                  `VIAL GEM COST · -${vialDamage} HP`,
                );
              }
              const gemContextId = progressionRunIdRef.current;
              const gemRequestUserId = userIdRef.current;
              if (
                !brokerBanksGem &&
                !isBotPractice &&
                gemRequestUserId &&
                gemContextId
              )
                queueGemClaim(gemContextId, n.id, gemRequestUserId,!!n.guardBlue&&!isVersusRun);
            } else if (n.kind === "melon") {
              const pickup=overhaul?.pickup("melon");

              void audioEngine.playSfx("gem");
              masteryRuntime.resolvedMisses.add(n.id);
              const melonBeforeMap = (pickup?.scoreOverride ?? melonBaseScore(wave,isVersusRun?versusMode:undefined)*(pickup?.scoreMultiplier??1)) * currentCoinMultiplierRef.current * (hasCharacterAbility("runner_ranger") ? 2 : 1) * (n.guardBlue?3:1);
              const melonScore = activeMapId === "terminal"
                ? terminalMelonScore(melonBeforeMap, Boolean(n.attackCoinReplacement))
                : Math.max(0, Math.round(melonBeforeMap));
              if (vialAllegianceActive) {
                scoreRef.current = Math.max(0, scoreRef.current - melonScore);
                setScore(scoreRef.current);
                applyCharacterSelfDamage(
                  1,
                  `SWITCHED MELON · -1 HP · -${melonScore} SCORE`,
                );
              } else {
                if (hasCharacterAbility("misc_broker")) {
                  brokerFundsRef.current = addToBrokerFund(
                    brokerFundsRef.current,
                    "melons",
                    melonScore,
                  );
                  setAbilityStateVersion((value) => value + 1);
                  showAbilityNotice(
                    `BROKER MELON FUND · +${melonScore} SCORE`,
                    900,
                  );
                } else {
                  scoreRef.current += melonScore;
                  setScore(scoreRef.current);
                  showAbilityNotice(`MELON · +${melonScore} SCORE`, 900);
                }
                if (hasCharacterAbility("misc_harvester"))
                  harvesterCountsRef.current.melons += 1;
              }
            } else if (n.kind === "coin") {
              const pickup=overhaul?.pickup("coin");

              void audioEngine.playSfx("gem");
              const coinValue =
                (pickup?.coinMultiplier??1)*getAttackPointsForCoin(
                  activeMapId,
                  activeMapId === "meadow" &&
                    state.current.lane === meadowBonusLaneRef.current,
                ) *
                currentCoinMultiplierRef.current *
                (activeLegacyCharacter === "runner_comet"
                  ? getHeatfeastBenefits(heatfeastStateRef.current.consumed)
                      .attackCoinMultiplierWithStarSpear
                  : 1);
              const brokerBanksCoin =
                hasCharacterAbility("misc_broker") && isBotPractice;
              if (brokerBanksCoin) {
                brokerFundsRef.current = addToBrokerFund(
                  brokerFundsRef.current,
                  "coins",
                  coinValue,
                );
                setAbilityStateVersion((value) => value + 1);
                showAbilityNotice(
                  `BROKER COIN FUND · +${coinValue.toFixed(2)}`,
                  900,
                );
              } else if (isBotPractice) {
                versusPointsRef.current += coinValue;
                setVersusPoints(versusPointsRef.current);
              } else if (isOnlineVersus && versusMatchRef.current) {
                queueOnlineCoinAward(versusMatchRef.current, n.id);
              }
              if (hasCharacterAbility("misc_harvester"))
                harvesterCountsRef.current.coins += 1;
            } else if (
              n.kind === "current" &&
              currentInteraction?.kind === "push"
            ) {
              state.current.lane = currentInteraction.nextLane;
              setLane(currentInteraction.nextLane);
              if (isOnlineVersus && versusMatchRef.current)
                void supabase.rpc("update_1v1_position", {
                  p_match_id: versusMatchRef.current,
                  p_lane_index: currentInteraction.nextLane,
                });
              void audioEngine.playSfx("move");
              showAbilityNotice("CURRENT · FORCED LANE PUSH", 850);
              return [];
            } else if (n.kind === "snowflake") {
              recordMastery({type:"snowflake"});
              if (hardcoreDuel) {
                applyDirectMapDamage(1, "SNOWFLAKE HIT");
                return [];
              }
              if (activeLegacyCharacter === "trickster_phantom") {
                if (wave % 5 === 0) {
                  state.current.hearts = Math.min(
                    phantomHealthCapRef.current,
                    state.current.hearts + 1,
                  );
                  setHearts(state.current.hearts);
                  clearFreezeEffect();
                  showAbilityNotice("BLOODMOON SNOWFLAKE · +1 HP", 900);
                  return [];
                }
                if (!phantomLordRef.current && wave % 2 === 0) {
                  clearFreezeEffect();
                  void audioEngine.playSfx("shield");
                  showAbilityNotice("NIGHT VEIL · SNOWFLAKE BLOCKED", 850);
                  return [];
                }
              }
              if (
                hasCharacterAbility("runner_scout") &&
                scoutSnowflakeHealReadyRef.current
              ) {
                scoutSnowflakeHealReadyRef.current = false;
                state.current.hearts = Math.min(
                  maxHearts,
                  state.current.hearts + 0.5,
                );
                setHearts(state.current.hearts);
                showAbilityNotice("QUICKSTEP CATCH · +0.5 HP", 900);
              }
              if (hasCharacterAbility("misc_weaver")) {
                if (weaverJacketRef.current) {
                  if (weaverHealWaveRef.current !== wave) {
                    weaverHealWaveRef.current = wave;
                    weaverHealedAmountRef.current = 0;
                  }
                  const resolved = resolveWeaverSnowflake(
                    {
                      snowflakesSinceJacket: weaverSnowflakeCountRef.current,
                      healedThisWave: weaverHealedAmountRef.current,
                    },
                    true,
                  );
                  weaverSnowflakeCountRef.current =
                    resolved.state.snowflakesSinceJacket;
                  weaverHealedAmountRef.current = resolved.state.healedThisWave;
                  if (resolved.healing > 0) {
                    state.current.hearts = Math.min(
                      maxHearts,
                      state.current.hearts + resolved.healing,
                    );
                    setHearts(state.current.hearts);
                    showAbilityNotice(
                      `THAWING JACKET · +${resolved.healing} HP`,
                      900,
                    );
                  } else
                    showAbilityNotice("THAWING JACKET · FREEZE BLOCKED", 800);
                  setAbilityStateVersion((value) => value + 1);
                  return [];
                }
                weaverSnowflakeCountRef.current += 1;
                setAbilityStateVersion((value) => value + 1);
              }
              if (
                healingEnabled &&
                hasCharacterAbility("medic_remedy") &&
                !reviveFlyingRef.current &&
                (mastered ? damageTakenWaveRef.current !== wave : remedySnowflakeWaveRef.current !== wave)
              ) {
                remedySnowflakeWaveRef.current = wave;
                masteryHealSourceRef.current="snowflake";
                setHearts((value) => {
                  const healed = Math.min(maxHearts, value + (mastered?0.75:1));
                  state.current.hearts = healed;
                  return healed;
                });
                showAbilityNotice(`COLD REMEDY · +${mastered?0.75:1} HP`, 900);
              }
              if (hasCharacterAbility("tank_glacier")) {
                void audioEngine.playSfx("shield");
                clearFreezeEffect();
                showAbilityNotice("FROST ARMOR · FREEZE BLOCKED");
              } else {
                void audioEngine.playSfx("freeze");
                applyFreezeEffect(
                  Math.max(0,(overhaulRef.current?.modifiers().snowflakeSeconds??2.5)*1000-flairEffects.snowflakeDurationReduction*1000),
                );
                setFlash("freeze-hit");
                setTimeout(() => {
                  setFlash((value) => (value === "freeze-hit" ? "" : value));
                }, 700);
              }
            } else if (
              hasCharacterAbility("runner_vault") &&
              (n.kind === "spikes" || n.kind === "log") &&
              vaultAvailable(masteryRuntime,wave)
            ) {
              wardenBlockWaveRef.current = wave;
              recordMastery({type:"vault",hazard:n.kind});
              const effect=resolveMasteryVault(masteryRuntime,wave,mastered)!;
              if(effect.damage>0)applyCharacterSelfDamage(effect.damage,"VAULT · FLOP · POLE SNAPPED");
              void audioEngine.playSfx("shield");
              setFlash("shield");
              setTimeout(() => setFlash(""), 150);
              showAbilityNotice(
                effect.status==="quick-recovery"?"VAULT · QUICK RECOVERY · RE-VAULT IN 15 SECONDS":effect.status==="flop"?"VAULT · FLOP · SLOWER SPEED / LOWER SCORE":`VAULT · ${n.kind.toUpperCase()} BLOCKED · SPEED +80% / SCORE +90%`,
              );
              return [];
            } else if (
              hasCharacterAbility("trickster_wildcard") &&
              wildcardIgnoredHitsRef.current > 0
            ) {
              wildcardIgnoredHitsRef.current -= 1;
              setAbilityStateVersion((value) => value + 1);
              void audioEngine.playSfx("shield");
              setFlash("shield");
              setTimeout(() => setFlash(""), 150);
              showAbilityNotice(
                `JOKER · HIT IGNORED · ${wildcardIgnoredHitsRef.current} LEFT`,
                900,
              );
              return [];
            } else if (
              activeLegacyCharacter === "trickster_hex" &&
              hexStateRef.current.soulsRemaining > 0
            ) {
              const soul = resolveHexSoulHit(hexStateRef.current);
              hexStateRef.current = soul.state;
              setHexState(soul.state);
              void audioEngine.playSfx("shield");
              setFlash("shield");
              setTimeout(() => setFlash(""), 150);
              showAbilityNotice(
                `SOUL GUARD · HIT BLOCKED · ${soul.state.soulsRemaining} LEFT`,
                900,
              );
              return [];
            } else if (
              invincibleUntilRef.current > Date.now() ||
              (activeLegacyCharacter === "trickster_mirage" &&
                Boolean(
                  mirageInvasionRef.current &&
                  !mirageInvasionRef.current.finished,
                )) ||
              (activeLegacyCharacter === "trickster_gambit" &&
                gambitInvincibleThroughWaveRef.current >= wave)
            ) {
              if(dashShieldUntilRef.current>Date.now())recordMastery({type:"block",source:"dash"});
              else if(strideShieldUntilRef.current>Date.now())recordMastery({type:"block",source:mastered?"stride":"stride-third"});
              setFlash("shield");
              setTimeout(() => setFlash(""), 120);
              showAbilityNotice(`${activeAbility.name} · HIT BLOCKED`);
              return [];
            } else if (n.kind === "spikes" && n.deactivated) {
              void audioEngine.playSfx("shield");
              setFlash("shield");
              setTimeout(() => setFlash(""), 150);
              showAbilityNotice("DEACTIVATED SPIKES · 0 DAMAGE");
              return [];
            } else if (
              activeLegacyCharacter === "tank_citadel" &&
              citadelBlocksRemainingRef.current > 0
            ) {
              citadelBlocksRemainingRef.current -= 1;
              void audioEngine.playSfx("shield");
              setFlash("shield");
              setTimeout(() => setFlash(""), 150);
              showAbilityNotice(
                `CITADEL · OBSTACLE IGNORED · ${citadelBlocksRemainingRef.current} LEFT`,
              );
              return [];
            } else if (phantomIgnore) {
              void audioEngine.playSfx("shield");
              setFlash("shield");
              setTimeout(() => setFlash(""), 150);
              showAbilityNotice(
                `${wave % 2 === 0 ? "NIGHT VEIL" : "PHASE VEIL"} · ${n.kind.toUpperCase()} IGNORED`,
              );
              return [];
            } else if (
              activeLegacyCharacter === "trickster_phantom" &&
              phantomLordRef.current &&
              phantomLordNegationStreakRef.current < 3 &&
              Math.random() < 0.5
            ) {
              phantomLordNegationStreakRef.current += 1;
              void audioEngine.playSfx("shield");
              setFlash("shield");
              setTimeout(() => setFlash(""), 150);
              showAbilityNotice(
                `LORD VEIL · HIT NEGATED · ${phantomLordNegationStreakRef.current}/3 CHAIN`,
                950,
              );
              return [];
            } else {
              if (
                activeLegacyCharacter === "trickster_phantom" &&
                phantomLordRef.current
              )
                phantomLordNegationStreakRef.current = 0;
              clearRecoveryZone = true;
              damageLockedRef.current = true;
              if (activeLegacyCharacter === "tank_rampart")
                rampartCollisionCountRef.current += 1;
              if (activeLegacyCharacter === "runner_flare")
                flareDamageWaveRef.current = wave;
              const rawDamage =
                n.kind === "current"
                  ? (currentInteraction?.damage ??
                    CURRENT_RULES.directHitDamage)
                  : n.kind === "rock"
                    ? 2
                    : n.kind === "barrel"
                      ? 0.5
                      : 1;
              let abilityAdjustedDamage = rawDamage;
              const damagePassiveKeys = (
                [
                  "tank_bulwark",
                  "tank_guard",
                  "tank_brace",
                  "tank_ironclad",
                  "medic_mercy",
                  "tank_hammer",
                  "tank_warden",
                  "tank_bastion",
                  "tank_rampart",
                  "tank_sentinel",
                  "tank_colossus",
                ] as const
              ).filter((characterKey) => hasCharacterAbility(characterKey));
              const damageReasons: string[] = [];
              for (const characterKey of damagePassiveKeys) {
                if(characterKey==="tank_guard"&&mastered&&masteryRuntime.guard.mode)continue;
                const tankResult = calculateTankDamage({
                  character: characterKey as TankCharacterKey,
                  source: n.kind as HazardKind,
                  baseDamage: abilityAdjustedDamage,
                  currentHearts: roundedHealthForConditions(state.current.hearts),
                  bulwarkPlateAvailable: firstGuardWaveRef.current !== wave,
                  mercyPassiveActive: mercyChainActiveRef.current,
                  mercyContinuationRoll: Math.random(),
                  spikeDeactivated: Boolean(n.deactivated),
                  bastionSecondsInLane:
                    (20000 - bastionChargeRemainingRef.current) / 1000,
                  citadelBlocksRemaining: 0,
                  sentinelAnalyzedSource:
                    sentinelAnalyzedKindRef.current as HazardKind | null,
                  sentinelFirstAnalyzedHitAvailable:
                    sentinelAnalyzedBlockWaveRef.current !== wave,
                  titanMaulEquipped: activeLegacyCharacter === "tank_colossus",
                });
                abilityAdjustedDamage = tankResult.damage;
                if (tankResult.consumed.bulwarkPlate)
                  firstGuardWaveRef.current = wave;
                if (tankResult.consumed.mercyPassive)
                  mercyChainActiveRef.current =
                    tankResult.mercyPassiveActiveAfterHit;
                if (tankResult.consumed.sentinelFirstAnalyzedHit)
                  sentinelAnalyzedBlockWaveRef.current = wave;
                if (tankResult.consumed.bastionCharge) {
                  bastionArmorChargedRef.current = false;
                  bastionChargeRemainingRef.current = 20000;
                }
                damageReasons.push(...tankResult.reasons);
              }
              if (damageReasons.length > 0)
                showAbilityNotice(
                  damageReasons
                    .map((reason) => reason.replaceAll("-", " ").toUpperCase())
                    .join(" · "),
                  1000,
                );
              if (
                activeLegacyCharacter === "tank_anchor" &&
                anchorGuardUntilRef.current > Date.now()
              )
                abilityAdjustedDamage *= 0.25;
              if (activeLegacyCharacter === "trickster_jester") {
                const effect = jesterEffectRef.current;
                if (effect.kind === "first-zero" && !effect.firstUsed)
                  abilityAdjustedDamage = 0;
                else if (effect.kind === "half") abilityAdjustedDamage *= 0.5;
                else if (effect.kind === "barrel-zero" && n.kind === "barrel")
                  abilityAdjustedDamage = 0;
                else if (effect.kind === "first-double" && !effect.firstUsed)
                  abilityAdjustedDamage *= 2;
                else if (effect.kind === "more") abilityAdjustedDamage *= 1.5;
                else if (effect.kind === "barrel-double" && n.kind === "barrel")
                  abilityAdjustedDamage *= 2;
                effect.firstUsed = true;
              }
              if (
                n.seededUntilWave !== undefined &&
                n.seededUntilWave >= wave &&
                n.kind !== "barrel"
              ) {
                abilityAdjustedDamage = Math.max(
                  0,
                  abilityAdjustedDamage - 0.5,
                );
                showAbilityNotice("SEED WARD · 0.5 HP BLOCKED", 900);
              }
              if (activeLegacyCharacter === "misc_muse" && museReward)
                abilityAdjustedDamage *= 1 - museReward.damageReduction;
              if (hasCharacterAbility("trickster_wildcard") && wildcardEffect)
                abilityAdjustedDamage *= wildcardEffect.damageMultiplier;
              if (activeLegacyCharacter === "trickster_gambit") {
                abilityAdjustedDamage *= getActiveGambitEffects(
                  wave,
                  state.current.hearts,
                ).damageMultiplier;
              }
              if (activeLegacyCharacter === "trickster_hex")
                abilityAdjustedDamage *= getHexDamnationBenefits(
                  hexStateRef.current.damnation,
                ).damageMultiplier;
              const echoKnowingHit =
                activeLegacyCharacter === "trickster_echo" && !isOnlineVersus
                  ? resolveEchoKnowingHit(
                      echoKnowingStateRef.current,
                      abilityAdjustedDamage,
                      Date.now(),
                      isBotPractice,
                    )
                  : null;
              if (echoKnowingHit)
                abilityAdjustedDamage = echoKnowingHit.selfDamage;
              // Online HEATFEAST damage is applied once by the authoritative
              // state RPC from the raw heart delta. Practice remains local.
              if (activeLegacyCharacter === "runner_comet" && !isOnlineVersus)
                abilityAdjustedDamage *= getHeatfeastBenefits(
                  heatfeastStateRef.current.consumed,
                ).selfDamageMultiplier;
              if(mastered&&activeLegacyCharacter==="trickster_smoke"&&masteryRuntime.smokeBombs===0)abilityAdjustedDamage*=0.7;
              if(overhaulHit)abilityAdjustedDamage=overhaulHit.damage*(overhaul?.split&&overhaul.secondLane!==overhaul.lane ? .5 : 1);
              const damage = mapContactDamage(
                activeMapId,
                n.kind,
                abilityAdjustedDamage*flairEffects.damageMultiplier*(flairPostHitUntilRef.current>masteryRuntime.elapsed?flairEffects.postHitDamageMultiplier:1),
                state.current.lane,
                meadowBonusLaneRef.current,
              );
              if (damage === 0) {
                void audioEngine.playSfx("shield");
                setFlash("shield");
                setTimeout(() => {
                  setFlash((value) => (value === "shield" ? "" : value));
                  damageLockedRef.current = false;
                }, 150);
                return [];
              }
              preserveFreezeThroughHit();
              recordMastery({type:"damage",hazard:n.kind as import("./mastery-rules").MasteryHazard,before:state.current.hearts,damage,baseDamage:rawDamage});
              if(flairEffects.postHitSeconds>0){flairPostHitUntilRef.current=masteryRuntime.elapsed+flairEffects.postHitSeconds;if(flairEffects.postHitInvincible)grantInvincibility(flairEffects.postHitSeconds*1000);}
              if (activeLegacyCharacter === "runner_drift") {
                driftStackPercentRef.current = 0;
                driftLastMoveAtRef.current = 0;
                showAbilityNotice("SLIPSTREAM · CHAIN RESET", 800);
              }
              resetRunGemStreak();
              void audioEngine.playSfx("hit");
              damageTakenWaveRef.current = wave;
              if (hasCharacterAbility("medic_mender"))
                menderChargeRemainingRef.current = 20000;
              let nextHearts = state.current.hearts - damage;
              if (echoKnowingHit?.healing) {
                nextHearts = Math.min(
                  maxHearts,
                  nextHearts + echoKnowingHit.healing,
                );
                showAbilityNotice("MIRROR REALM · +0.5 HP", 800);
              }
              if (echoKnowingHit?.opponentDamage && isBotPractice)
                setVersusOpponentHearts((value) =>
                  Math.max(0, value - echoKnowingHit.opponentDamage),
                );
              if (activeLegacyCharacter === "trickster_echo") {
                echoProgressRef.current = {
                  ...echoProgressRef.current,
                  totalDamageTaken:
                    echoProgressRef.current.totalDamageTaken + damage,
                };
                setEchoProgress(echoProgressRef.current);
              }
              if (
                nextHearts <= 0 &&
                activeLegacyCharacter === "trickster_phantom" &&
                !phantomLordRef.current &&
                wave % 10 === 0
              ) {
                phantomLordRef.current = true;
                phantomLordNegationStreakRef.current = 0;
                phantomHealthCapRef.current = 6;
                setPhantomLord(true);
                setPhantomHealthCap(6);
                nextHearts = 6;
                showAbilityNotice(
                  "LORDSDOWN · PHANTOM ASCENDED · REVIVED AT 6 HP",
                  1800,
                );
              }
              if (hasCharacterAbility("tank_atlas")) {
                atlasLaneLimitRef.current = Math.max(
                  1000,
                  atlasLaneLimitRef.current - 500,
                );
                setAbilityStateVersion((value) => value + 1);
                showAbilityNotice(
                  `WORLD BEARER · SKY TIMER ${(atlasLaneLimitRef.current / 1000).toFixed(1)}s`,
                  1100,
                );
              }
              if (activeLegacyCharacter === "tank_sentinel")
                sentinelDamageByKindRef.current[n.kind] =
                  (sentinelDamageByKindRef.current[n.kind] ?? 0) + damage;
              if (
                nextHearts <= 0 &&
                activeLegacyCharacter === "trickster_gambit" &&
                gambitRevivesRef.current > 0
              ) {
                gambitRevivesRef.current -= 1;
                nextHearts = gambitMaxHeartsRef.current ?? maxHearts;
                showAbilityNotice(
                  `ROYAL REVIVE · ${gambitRevivesRef.current} LEFT`,
                  1500,
                );
              }
              if (
                nextHearts <= 0 &&
                activeLegacyCharacter === "trickster_echo" &&
                !isOnlineVersus
              ) {
                const death = resolveEchoKnowingDeath(
                  echoKnowingStateRef.current,
                  echoQuestStateRef.current.mirrorShards,
                  isBotPractice,
                );
                if (
                  death.remainingShards !==
                  echoQuestStateRef.current.mirrorShards
                ) {
                  const nextQuestState = {
                    ...echoQuestStateRef.current,
                    mirrorShards: death.remainingShards,
                  };
                  echoQuestStateRef.current = nextQuestState;
                  setEchoQuestState(nextQuestState);
                }
                if (death.revived) {
                  nextHearts = death.hearts;
                  showAbilityNotice(
                    `MIRROR SHARD BROKE · REVIVED · ${death.remainingShards} LEFT`,
                    1500,
                  );
                }
              }
              if (
                nextHearts <= 0 &&
                activeLegacyCharacter === "trickster_hex" &&
                hexStateRef.current.godMode
              ) {
                const revival = resolveHexGodDeath(hexStateRef.current);
                hexStateRef.current = revival.state;
                setHexState(revival.state);
                if (revival.revived) {
                  nextHearts = revival.hearts;
                  showAbilityNotice(
                    `VOID GOD · REVIVED · MAX HP ${revival.hearts}`,
                    1500,
                  );
                }
              }
              if (
                nextHearts <= 0 &&
                activeLegacyCharacter === "misc_nomad" &&
                !nomadSurvivalUsedRef.current &&
                Math.random() < 0.5
              ) {
                nomadSurvivalUsedRef.current = true;
                permanentObstacleSlowRef.current = Math.min(
                  permanentObstacleSlowRef.current,
                  0.8,
                );
                nextHearts = 0.5;
                showAbilityNotice(
                  "SURVIVAL INSTINCT · 0.5 HP · HAZARDS PERMANENTLY 20% SLOWER",
                  1500,
                );
              }
              if (
                nextHearts <= 0 &&
                hasCharacterAbility("medic_lifeline") &&
                !lifelineUsedRef.current
              ) {
                lifelineUsedRef.current = true;
                lifelineImmuneKindsRef.current.add(n.kind);
                nextHearts = maxHearts;
                showAbilityNotice(
                  `LIFELINE · FULL HP · ${n.kind.toUpperCase()} IMMUNITY`,
                  1600,
                );
              }
              if (
                nextHearts <= 0 &&
                hasCharacterAbility("medic_halo") &&
                haloPartsRef.current >= 3
              ) {
                haloPartsRef.current -= 3;
                nextHearts = 1;
                setAbilityStateVersion((value) => value + 1);
                showAbilityNotice("HALO RESTORED · REVIVED AT 1 HP", 1500);
              }
              if (
                nextHearts <= 0 &&
                hasCharacterAbility("medic_revive") &&
                !reviveUsedRef.current
              ) {
                reviveUsedRef.current = true;
                reviveFlyingRef.current = true;
                nextHearts = 0.5;
                setAbilityStateVersion((value) => value + 1);
                showAbilityNotice(
                  "PHOENIX REVIVE · 0.5 HP · FLIGHT ACTIVE",
                  1500,
                );
              }
              const triggerPacerPass =
                nextHearts <= 0 &&
                activeLegacyCharacter === "runner_pacer" &&
                !pacerRevivalUsedRef.current;
              if (triggerPacerPass) {
                pacerRevivalUsedRef.current = true;
                nextHearts = 0.5;
                setAbilityChoice({ kind: "pacer-character" });
                showAbilityNotice("PASS THE BATON · CHOOSE A NON-RUNNER", 1500);
              }
              const triggerPulseRescue =
                nextHearts <= 0 &&
                hasCharacterAbility("medic_pulse") &&
                !pulseUsedRef.current;
              if (triggerPulseRescue) {
                pulseUsedRef.current = true;
                nextHearts = 0.5;
                setPulseGame({
                  hits: 0,
                  prompt: "A",
                  endsAt: Date.now() + 10000,
                  remaining: 10000,
                });
                showAbilityNotice("LAST PULSE · FOLLOW THE KEYS", 1200);
              }
              if (
                relayChargesRef.current > 0 &&
                nextHearts < state.current.hearts
              ) {
                relayChargesRef.current -= 1;
                relayDischarge = true;
                setAbilityStateVersion((value) => value + 1);
                showAbilityNotice(
                  "OVERCHARGE RELAY · ALL LANES DISCHARGED",
                  1200,
                );
              }
              if (
                nextHearts > 0 &&
                roundedHealthForConditions(nextHearts) <= 1 &&
                hasCharacterAbility("medic_beacon") &&
                !beaconActiveRef.current
              ) {
                beaconActiveRef.current = true;
                setAbilityStateVersion((value) => value + 1);
                showAbilityNotice(
                  "BEACON LIT · SPIKES OFF · HAZARDS 50% SLOWER",
                  1500,
                );
              }
              if (nextHearts > 0 && activeLegacyCharacter === "tank_plow") {
                clearDamagedLane = true;
                showAbilityNotice("LANE PLOW · LANE CLEARED", 1000);
              }
              state.current.hearts = Math.max(0, nextHearts);
              setHearts(state.current.hearts);
              if(nextHearts<=0&&overhaul&&overhaul.death(n.kind)){
                state.current.hearts=0.5;setHearts(0.5);overhaulApplyEffectsRef.current();nextHearts=state.current.hearts;
              }
              if (nextHearts <= 0) {
                settleBrokerAtRunEnd();
                setRunning(false);
                setPauseMenuOpen(false);
                setOver(true);
                if (isBotPractice) {
                  setVersusResult("PRACTICE DEFEAT");
                  setVersusPhase("finished");
                  setVersusIntermissionReady(false);
                } else if (isOnlineVersus) {
                  setVersusSelfEliminated(true);
                  versusSelfEliminatedRef.current = true;
                  setVersusPhase("eliminated");
                  setVersusIntermissionReady(false);
                  setVersusResult("RUN COMPLETE · RIVAL STILL RUNNING");
                } else if (guest) {
                  setGems(0);
                  gemsRef.current = 0;
                } else if (!runIsTestModeRef.current) {
                  const best = Math.max(highScoreRef.current, scoreRef.current);
                  highScoreRef.current = best;
                  setHighScore(best);
                }
              }
              setPaused(true);
              setFlash(
                damage <= 0.5
                  ? "life-half"
                  : damage >= 2
                    ? "life-two"
                    : "life-lost",
              );
              setTimeout(() => {
                setFlash("");
                if (!triggerPacerPass && !triggerPulseRescue && !overhaulRef.current?.phase) setPaused(false);
                damageLockedRef.current = false;
              }, 480);
              return [];
            }
            return [];
          }
          if(n.y>=91){
            const missed=resolveMasteryMiss(masteryRuntimeRef.current,n.id,activeCharacter,mastered,Math.random());
            if(missed.damage>0){applyCharacterSelfDamage(missed.damage,missed.reason??"MISSED OBJECT");if(isHazard)recordMastery({type:"damage",hazard:n.kind as import("./mastery-rules").MasteryHazard,before:state.current.hearts+missed.damage,damage:missed.damage,baseDamage:missed.damage});}
          }
          if (n.y < 108) return [n];
          if (n.kind === "pumpkin") {
            recordRuinsPumpkin(n.spawnedWave ?? wave, false);
          }
          if (isHazard && hasCharacterAbility("trickster_pickpocket")) {
            pickpocketPassedCountRef.current += 1;
            if (pickpocketPassedCountRef.current % 7 === 0) {
              const pickpocketScore = 50 + 10 * wave;
              setScore((value) => value + pickpocketScore);
              showAbilityNotice(`CLOSE COUNT · +${pickpocketScore} SCORE`, 950);
            }
          }
          rogueGrazedItemIdsRef.current.delete(n.id);
          return [];
        });
        // Keep the runner in place and clear every nearby object after impact.
        const recoveryRetained =
          clearRecoveryZone && activeMapId !== "terminal"
            ? advanced.filter(
                (item) =>
                  item.kind === "pumpkin" || item.y <= 45 || item.y >= 105,
              )
            : advanced;
        const retained = clearDamagedLane
          ? recoveryRetained.filter(
              (item) =>
                item.lane !== state.current.lane ||
                item.kind === "gem" ||
                item.kind === "coin" ||
                item.kind === "melon" ||
                item.kind === "mushroom" || item.kind === "pumpkin",
            )
          : recoveryRetained;
        let relayRetained = retained;
        if (relayDischarge) {
          const closestByLane = new Map<number, Item>();
          retained.forEach((item) => {
            if (!isHazardKind(item.kind) || item.y >= 91) return;
            const closest = closestByLane.get(item.lane);
            if (!closest || item.y > closest.y)
              closestByLane.set(item.lane, item);
          });
          const discharged = [...closestByLane.values()];
          const dischargedIds = new Set(discharged.map((item) => item.id));
          relayRetained = retained.filter(
            (item) => !dischargedIds.has(item.id),
          );
          if (isBotPractice) {
            discharged.forEach((item) => {
              const attackKind: AttackId =
                item.kind === "spikes" ? "spike" : (item.kind as AttackId);
              playerAttacksAgainstBotRef.current.push(attackKind);
            });
          }
        }
        const retainedIds = new Set(relayRetained.map((item) => item.id));
        // Abilities and collision recovery may remove an object before it leaves
        // the road. These are still misses, unless its special contact resolved it.
        old.forEach(item=>{
          if(retainedIds.has(item.id))return;
          const missed=resolveMasteryMiss(masteryRuntimeRef.current,item.id,activeCharacter,mastered,Math.random());
          if(missed.damage>0)applyCharacterSelfDamage(missed.damage,missed.reason??"MISSED OBJECT");
        });
        pruneMasteryRuntime(masteryRuntimeRef.current,retainedIds);
        for(const id of masteryItemVelocityRef.current.keys())if(!retainedIds.has(id)){masteryItemVelocityRef.current.delete(id);masteryItemPositionRef.current.delete(id);}
        rogueGrazedItemIdsRef.current.forEach((itemId) => {
          if (!retainedIds.has(itemId))
            rogueGrazedItemIdsRef.current.delete(itemId);
        });
        return relayRetained;
      })(itemsSnapshotRef.current);
      itemsSnapshotRef.current=nextFrameItems;setItems(nextFrameItems);
      applyOverhaulEffects();
      const rawProgressGain = (activeElapsedMs / 12) * (1 + wave * 0.01);
      masteryFrameMsRef.current+=Math.min(5000,activeElapsedMs);
      while(masteryFrameMsRef.current>=500){recordMastery({type:"frame",seconds:.5,hp:state.current.hearts});masteryFrameMsRef.current-=500;}
      let waveProgressGain = activeElapsedMs / (1000*overhaulWaveSeconds(overhaul?.name||"Ace",isOnlineVersus)) * WAVE_PROGRESS_LENGTH;
      let characterScoreMultiplier = overhaulRef.current?.modifiers().score ?? 1;
      if(mastered&&activeCharacter==="runner_dash")characterScoreMultiplier*=1.2/1.06;
      characterScoreMultiplier*=flairEffects.scoreMultiplier;
      characterScoreMultiplier*=salveLowHealthMultipliers(state.current.hearts,mastered&&activeCharacter==="medic_salve").score;
      if(masteryRuntimeRef.current.vaultUntil>masteryRuntimeRef.current.elapsed)characterScoreMultiplier*=masteryRuntimeRef.current.vaultScore;

      if(frozenUntilRef.current>Date.now())characterScoreMultiplier*=flairEffects.frozenScoreMultiplier;
      if(flairPostHitUntilRef.current>masteryRuntimeRef.current.elapsed)characterScoreMultiplier*=flairEffects.postHitScoreMultiplier;
      if(activeCharacter==="medic_oracle")characterScoreMultiplier*=1+oracleCompleted*0.05;
      const totalScoreMultiplier =
        modeMultiplier *
        classScoreMultiplier *
        characterScoreMultiplier *
        mapScoreBonus(
          activeMapId,
          state.current.lane,
          meadowBonusLaneRef.current,
          itemsSnapshotRef.current
            .filter(
              (item) => item.kind === "spikes" && item.y >= -12 && item.y < 108,
            )
            .map((item) => item.lane),
        );
      currentCoinMultiplierRef.current = totalScoreMultiplier;
      scoreCarryRef.current +=
        rawProgressGain * getWaveSpeedMultiplier(wave) * totalScoreMultiplier;
      const scoreGain = Math.floor(scoreCarryRef.current);
      scoreCarryRef.current -= scoreGain;
      if (pacerRushActive)
        pacerRushRemainingRef.current = Math.max(
          0,
          pacerRushRemainingRef.current - dt,
        );
      if (courierBoostRemainingRef.current > 0)
        courierBoostRemainingRef.current = Math.max(
          0,
          courierBoostRemainingRef.current - dt,
        );
      if (dashBoostRemainingRef.current > 0)
        dashBoostRemainingRef.current = Math.max(
          0,
          dashBoostRemainingRef.current - dt,
        );
      if (dashCooldownRemainingRef.current > 0)
        dashCooldownRemainingRef.current = Math.max(
          0,
          dashCooldownRemainingRef.current - dt,
        );
      if (blitzBoostRemainingRef.current > 0)
        blitzBoostRemainingRef.current = Math.max(
          0,
          blitzBoostRemainingRef.current - dt,
        );
      if (blitzCooldownRemainingRef.current > 0)
        blitzCooldownRemainingRef.current = Math.max(
          0,
          blitzCooldownRemainingRef.current - dt,
        );
      if (driftBoostRemainingRef.current > 0)
        driftBoostRemainingRef.current = Math.max(
          0,
          driftBoostRemainingRef.current - dt,
        );
      if (sparkBoostRemainingRef.current > 0)
        sparkBoostRemainingRef.current = Math.max(
          0,
          sparkBoostRemainingRef.current - dt,
        );
      if (orbitCooldownRemainingRef.current > 0)
        orbitCooldownRemainingRef.current = Math.max(
          0,
          orbitCooldownRemainingRef.current - dt,
        );
      if (smokeSlowRemainingRef.current > 0)
        smokeSlowRemainingRef.current = Math.max(
          0,
          smokeSlowRemainingRef.current - dt,
        );
      if (clockworkSlowRemainingRef.current > 0)
        clockworkSlowRemainingRef.current = Math.max(
          0,
          clockworkSlowRemainingRef.current - dt,
        );
      if (clockworkCooldownRemainingRef.current > 0)
        clockworkCooldownRemainingRef.current = Math.max(
          0,
          clockworkCooldownRemainingRef.current - dt,
        );
      if (
        activeLegacyCharacter === "tank_bastion" &&
        !bastionArmorChargedRef.current
      ) {
        bastionChargeRemainingRef.current = Math.max(
          0,
          bastionChargeRemainingRef.current - dt,
        );
        if (bastionChargeRemainingRef.current === 0) {
          bastionArmorChargedRef.current = true;
          showAbilityNotice("HOLD GROUND · NEXT HIT FULLY NEGATED", 1100);
        }
      }
      if (
        healingEnabled &&
        hasCharacterAbility("medic_mender") &&
        !reviveFlyingRef.current &&
        menderHealedWaveRef.current !== wave
      ) {
        menderChargeRemainingRef.current = Math.max(
          0,
          menderChargeRemainingRef.current - dt,
        );
        if (
          menderChargeRemainingRef.current === 0 &&
          roundedHealthForConditions(state.current.hearts) < roundedHealthForConditions(maxHearts)
        ) {
          menderHealedWaveRef.current = wave;
          setHearts((value) => Math.min(maxHearts, value + 0.5));
          showAbilityNotice("STEADY MEND · +0.5 HP", 1000);
        }
      }
      if (scoreGain > 0) setScore((v) => v + scoreGain);
      if (isBotPractice && versusOpponentHearts > 0) {
        botScoreCarryRef.current += rawProgressGain * currentSpeedMultiplier;
        const botScoreGain = Math.floor(botScoreCarryRef.current);
        if (botScoreGain > 0) {
          botScoreCarryRef.current -= botScoreGain;
          botScoreRef.current += botScoreGain;
          setVersusOpponentScore(botScoreRef.current);
        }
      }
      // Give the Pumpkin its actual collection/pass opportunity first. Online
      // play also acknowledges that exact outcome before advancing server wave.
      if(overhaul?.online&&overhaulClockRef.current?.wave===wave){waveProgressGain=Math.max(0,(wave-1)*WAVE_PROGRESS_LENGTH+sharedWaveElapsed(overhaulClockRef.current)/40*WAVE_PROGRESS_LENGTH-waveProgressRef.current);}
      const gate = activeMapId === "ruins"
        ? ruinsWaveGate(Math.min(wave * WAVE_PROGRESS_LENGTH,waveProgressRef.current + waveProgressGain), wave,
            pumpkinOutcomesRef.current.has(wave) || pumpkinServerWaveRef.current >= wave,
            isOnlineVersus, pumpkinServerWaveRef.current, pumpkinPendingRef.current.has(wave))
        : { progress: Math.min(wave * WAVE_PROGRESS_LENGTH,waveProgressRef.current + waveProgressGain), waitForReceipt: false };
      if (gate.waitForReceipt) {
        pumpkinBoundaryWaitRef.current = wave;
        state.current.paused = true;
        setPaused(true);
        setVersusResult("WAITING FOR RIVAL");
      }
      waveProgressRef.current = gate.progress;
      setWaveProgress(gate.progress);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {document.removeEventListener("visibilitychange",resetFrameClock);cancelAnimationFrame(raf);};
  }, [
    setScore,
    activeLegacyCharacter,
    applyOverhaulEffects,
    receiveOverhaulDeliveries,
    saveOverhaulCheckpoint,
    running,
    paused,
    wavePause,
    wave,
    guest,
    mode,
    activeLaneCount,
    activeMapId,
    activeMapRules,
    healingEnabled,
    maxHearts,
    activeClass,
    activeCharacter,
    playScope,
    isBotPractice,
    versusOpponentHearts,
    isOnlineVersus,
    isVersusRun,
    modeMultiplier,
    modeRules.hazardLaneLimit,
    hardcoreDuel,
    classScoreMultiplier,
    hasCharacterAbility,
    getActiveGambitEffects,
    museReward,
    oracleCompleted,
    grantInvincibility,
    applyFreezeEffect,
    clearFreezeEffect,
    preserveFreezeThroughHit,
    settleBrokerAtRunEnd,
    showAbilityNotice,
    soundtrack,
    queueGemClaim,
    resetRunGemStreak,
    recordRuinsPumpkin,
    queueOnlineCoinAward,
    applyAuthoritativeVersusPoints,
    applyProgressionPayload,
    applyDirectMapDamage,
    applyCharacterSelfDamage,
    activeAbility.name,
    wildcardEffect,
    gambitRunReward,
    scribeHazard,
    mastered,
    recordMastery,
    flushMastery,
    versusMode,
    flairEffects.damageMultiplier,
    flairEffects.frozenScoreMultiplier,
    flairEffects.postHitDamageMultiplier,
    flairEffects.postHitInvincible,
    flairEffects.postHitScoreMultiplier,
    flairEffects.postHitSeconds,
    flairEffects.scoreMultiplier,
    flairEffects.snowflakeDurationReduction,
    flairEffects.dashGreenDenominator,
  ]);
  useEffect(() => {
    if (!running) return;
    const next = Math.floor(waveProgress / WAVE_PROGRESS_LENGTH) + 1;
    if (next !== wave) {
      const completedWave = next - 1;
      startMasteryWave(masteryRuntimeRef.current,next);
      setAttackPurchaseCounts({});
      let characterChoiceOpened = false;
      if (cometRemovalQueueRef.current.wave <= completedWave)
        cometRemovalQueueRef.current = { wave: 0, counts: {} };
      setWave(next);
      volcanoStationaryMsRef.current = 0;
      if (activeMapId === "pitch") {
        pitchKatanaRef.current = resetPitchKatanaAtWaveEnd(
          pitchKatanaRef.current,
          Date.now(),
        );
        setPitchKatanaVersion((value) => value + 1);
      }
      if (activeMapId === "factory" && !isOnlineVersus) {
        const nextConveyor = createFactoryConveyorState();
        factoryConveyorRef.current = nextConveyor;
        setFactoryConveyor(nextConveyor);
      }
      mercyChainActiveRef.current = true;
      phantomKindHitsRef.current = {};
      if (activeLegacyCharacter === "tank_citadel") {
        citadelFlawlessStreakRef.current =
          collisionWaveRef.current === completedWave
            ? 0
            : citadelFlawlessStreakRef.current + 1;
        citadelBlocksRemainingRef.current = getCitadelOpeningBlocks(
          citadelFlawlessStreakRef.current,
        );
      }
      if (activeLegacyCharacter === "tank_sentinel") {
        sentinelAnalyzedKindRef.current = selectSentinelAnalyzedSource(
          sentinelDamageByKindRef.current as Partial<
            Record<HazardKind, number>
          >,
        ) as Kind | null;
        sentinelAnalyzedBlockWaveRef.current = 0;
      }
      if (activeLegacyCharacter === "trickster_jester") {
        const rolled = generateJesterWaveEffect(
          `${versusMatchRef.current ?? "solo"}:${userIdRef.current ?? "guest"}`,
          next,
        );
        const mappedKind =
          rolled.kind === "first-hit-zero"
            ? "first-zero"
            : rolled.kind === "half-damage"
              ? "half"
              : rolled.kind === "barrel-immunity"
                ? "barrel-zero"
                : rolled.kind === "score-and-speed"
                  ? "neutral"
                  : rolled.kind === "first-hit-double"
                    ? "first-double"
                    : rolled.kind === "fifty-percent-more-damage"
                      ? "more"
                      : "barrel-double";
        jesterEffectRef.current = {
          kind: mappedKind,
          percent: rolled.kind === "score-and-speed" ? rolled.percent / 100 : 0,
          firstUsed: false,
        };
        showAbilityNotice(
          `JESTER ROLL · ${rolled.kind.replaceAll("-", " ").toUpperCase()}${rolled.kind === "score-and-speed" ? ` ${rolled.percent}%` : ""}`,
          1500,
        );
      }
      if (hasCharacterAbility("medic_mender")) {
        menderChargeRemainingRef.current = 20000;
        menderHealedWaveRef.current = 0;
      }
      if (
        hasCharacterAbility("medic_halo") &&
        collisionWaveRef.current !== completedWave
      ) {
        haloPartsRef.current = Math.min(3, haloPartsRef.current + 1);
        setAbilityStateVersion((value) => value + 1);
        showAbilityNotice(
          `HALO FORGED · ${haloPartsRef.current}/3 HIT-LESS WAVES`,
          1200,
        );
      }
      if (hasCharacterAbility("runner_relay") && completedWave % 2 === 0) {
        relayChargesRef.current = Math.min(
          Math.ceil(maxHearts),
          relayChargesRef.current + 1,
        );
        setAbilityStateVersion((value) => value + 1);
        showAbilityNotice(
          `OVERCHARGE RELAY · ${relayChargesRef.current} HEART${relayChargesRef.current === 1 ? "" : "S"} READY`,
          1200,
        );
      }
      if (
        mode === "normal" &&
        healingEnabled &&
        hasCharacterAbility("medic_reserve") &&
        roundedHealthForConditions(state.current.hearts) >= roundedHealthForConditions(maxHearts) &&
        !reserveHealStoredRef.current
      ) {
        reserveHealStoredRef.current = true;
        showAbilityNotice("RESERVE DOSE · 0.5 HP STORED", 1100);
      }
      const waveEndHearts = state.current.hearts;
      const runtime=overhaulRef.current;
      runtime?.synchronize(state.current.hearts,runtime.maxHp,state.current.lane,activeLaneCount);
      const boundary=runtime?.waveEnd();
      const salveExhaustedBeforeHeal=activeCharacter==="medic_salve" && (mastered?salveUsesRef.current>=3:(runtime?.counters.salveUses||0)>=2);
      let healAmount=boundary?.healing??1;
      if(mastered&&activeCharacter==="medic_salve"){
        const result=salveWaveHeal(state.current.hearts,salveUsesRef.current,true);healAmount=result.heal;
        if(result.used){salveUsesRef.current++;recordMastery({type:"salve-heal"});}
      }
      if(mode==="normal"&&healingEnabled&&runtime?.modifiers().canHeal!==false){
        const after=Math.min(maxHearts,state.current.hearts+getAllowedHealing(activeMapId,healAmount+flairEffects.waveHealExtra));
        runtime?.healed(after-state.current.hearts,true);state.current.hearts=after;setHearts(after);
      }
      if(runtime){
        runtime.hp=state.current.hearts;
        if(runtime.phase||runtime.online){characterChoiceOpened=!!runtime.phase;overhaulNextWaveRef.current=next;}
        else runtime.beginWave(next);
        overhaulApplyEffectsRef.current();
      }
      recordMastery({type:"wave",wave:completedWave,salveExhausted:salveExhaustedBeforeHeal});
      if (activeLegacyCharacter === "medic_oracle" && oracleProphecies.length > 0) {
        let passiveChoiceOpened = false;
        const fulfilled = oracleProphecies.filter((prophecy) =>
          prophecy === "no-hit"
            ? collisionWaveRef.current !== completedWave
            : prophecy === "completion"
              ? collisionWaveRef.current === completedWave && roundedHealthForConditions(waveEndHearts) > 1
              : roundedHealthForConditions(waveEndHearts) <= 1,
        );
        if (fulfilled.length !== oracleProphecies.length) {
          resetRunGemStreak();
          state.current.hearts = 0;
          setHearts(0);
          showAbilityNotice("PROPHECY FAILED", 1400);
          if (state.current.hearts <= 0) {
            setRunning(false);
            setPaused(false);
            setOver(true);
            if (isBotPractice) {
              setVersusResult("PRACTICE DEFEAT");
              setVersusPhase("finished");
            } else if (isOnlineVersus) {
              setVersusSelfEliminated(true);
              versusSelfEliminatedRef.current = true;
              setVersusPhase("eliminated");
              setVersusResult("PROPHECY FAILED · RIVAL STILL RUNNING");
            }
            return;
          }
        } else {
          const normalReward = fulfilled[0];
          const reducedRewards = oracleProphecies.filter(
            (prophecy) => prophecy !== normalReward,
          );
          setOracleCompleted((value) => value + 1);
          if(overhaulRef.current)overhaulRef.current.counters.prophecies=(overhaulRef.current.counters.prophecies||0)+1;
          if (normalReward === "no-hit") oracleInvincibleWaveRef.current = next;
          if (normalReward === "completion") {
            state.current.hearts = maxHearts;
            setHearts(maxHearts);
          }
          const healerPool = CLASS_CHARACTERS.medic
            .map((character) => character.key as CharacterKey)
            .filter(
              (character) =>
                character !== "medic_oracle" &&
                !oracleBorrowedAbilitiesRef.current.has(character),
            )
            .sort(() => Math.random() - 0.5);
          if (normalReward === "near-death" && healerPool.length > 0) {
            passiveChoiceOpened = true;
            setAbilityChoice({
              kind: "oracle-passive",
              options: healerPool.slice(0, 2),
            });
          }
          reducedRewards.forEach((prophecy) => {
            if (prophecy === "no-hit") oracleShieldWaveRef.current = next;
            if (prophecy === "completion") {
              state.current.hearts = Math.min(
                maxHearts,
                state.current.hearts + 2,
              );
              setHearts(state.current.hearts);
            }
            if (prophecy === "near-death" && healerPool.length > 0) {
              oracleBorrowedAbilitiesRef.current.add(healerPool[0]);
              setAbilityStateVersion((value) => value + 1);
            }
          });
          const earnedRewards = [
            ORACLE_PROPHECY_COPY[normalReward].reward,
            ...reducedRewards.map(
              (prophecy) => ORACLE_PROPHECY_COPY[prophecy].reducedReward,
            ),
            "PERMANENT SCORE +5%",
          ];
          showAbilityNotice(
            `PROPHECY COMPLETE · ${earnedRewards.join(" · ")}`,
            2200,
          );
        }
        setOracleProphecies([]);
        setPaused(true);
        if (!passiveChoiceOpened) setAbilityChoice({ kind: "oracle-prophecy" });
      }
      if (activeLegacyCharacter === "misc_scribe") {
        setAbilityChoice({
          kind: "scribe-hazard",
          options: [...AMBIENT_HAZARDS],
          nextWave: next,
        });
        setPaused(true);
      }
      if (activeLegacyCharacter === "trickster_echo") {
        const progress: EchoQuestProgress = {
          ...echoProgressRef.current,
          highestWaveReached: Math.max(
            echoProgressRef.current.highestWaveReached,
            next,
          ),
          wavesCompletedAfterUnlockingAllTricksters: echoProgressRef.current
            .allTrickstersUnlocked
            ? echoProgressRef.current
                .wavesCompletedAfterUnlockingAllTricksters + 1
            : 0,
        };
        echoProgressRef.current = progress;
        setEchoProgress(progress);
        const advancedQuest = advanceEchoQuest(
          echoQuestStateRef.current,
          progress,
        );
        if (advancedQuest.completed) {
          echoQuestStateRef.current = advancedQuest.state;
          setEchoQuestState(advancedQuest.state);
          showAbilityNotice(
            `THE MIRROR · ${ECHO_QUESTS[advancedQuest.completed].label} COMPLETE · +1 SHARD`,
            1900,
          );
          if (advancedQuest.passiveGrant) {
            const options = getEchoEligiblePassives(
              advancedQuest.completed,
              ECHO_PASSIVE_CANDIDATES,
            ).map((candidate) => candidate.key as CharacterKey);
            if (options.length >= 2) {
              characterChoiceOpened = true;
              setPaused(true);
              setAbilityChoice({
                kind: "echo-passives",
                quest: advancedQuest.completed,
                options,
                selected: [],
                nextWave: next,
              });
            }
          }
        }
      }
      if (activeLegacyCharacter === "misc_broker") {
        const moved = moveBrokerFundsForWave(brokerFundsRef.current, {
          gems: {
            directionRoll: Math.random(),
            percentageRoll: Math.random(),
          },
          coins: {
            directionRoll: Math.random(),
            percentageRoll: Math.random(),
          },
          melons: {
            directionRoll: Math.random(),
            percentageRoll: Math.random(),
          },
        });
        brokerFundsRef.current = moved.funds;
        setAbilityStateVersion((value) => value + 1);
        showAbilityNotice(
          `MARKET CLOSE · GEMS ${moved.movements.gems.direction.toUpperCase()} · COINS ${moved.movements.coins.direction.toUpperCase()} · MELONS ${moved.movements.melons.direction.toUpperCase()}`,
          1800,
        );
      }
      if (isBotPractice) {
        const queuedAttacks = playerAttacksAgainstBotRef.current;
        playerAttacksAgainstBotRef.current = [];
        const outcome = simulateBotWave(
          versusOpponentHearts,
          queuedAttacks,
          next - 1,
          practiceBotMaxHeartsRef.current,
          activeLegacyCharacter === "runner_comet"
            ? getHeatfeastBenefits(heatfeastStateRef.current.consumed)
                .opponentDamageMultiplier
            : 1,
          Math.random,
          botSmokeExposureRef.current,
        );
        botSmokeExposureRef.current=0;
        practiceBotNextWaveHeartsRef.current = outcome.heartsAfterHealing;
        setVersusOpponentHearts(outcome.heartsAfterDamage);
        if (outcome.heartsAfterDamage <= 0) {
          setVersusResult("PRACTICE VICTORY");
          setVersusPhase("finished");
          setVersusIntermissionReady(false);
          setPaused(false);
          setRunning(false);
          setOver(true);
          return;
        }
        const waveReward =
          activeMapRules.waveAttackReward.kind === "fixed"
            ? activeMapRules.waveAttackReward.points
            : activeMapRules.waveAttackReward.tiedPlayerPoints;
        const simulatedBotCoinPickups =
          Math.floor(Math.random() * 3) * getAttackPointsForCoin(activeMapId);
        botAttackPointsRef.current += waveReward + simulatedBotCoinPickups;
        versusPointsRef.current +=
          waveReward *
          currentCoinMultiplierRef.current *
          (activeLegacyCharacter === "runner_comet"
            ? getHeatfeastBenefits(heatfeastStateRef.current.consumed)
                .attackCoinMultiplierWithStarSpear
            : 1);
        if (activeLegacyCharacter === "runner_comet") {
          const taxFraction = getHeatfeastBenefits(
            heatfeastStateRef.current.consumed,
          ).opponentCoinTaxFraction;
          const tax = botAttackPointsRef.current * taxFraction;
          if (tax > 0) {
            botAttackPointsRef.current -= tax;
            versusPointsRef.current += tax;
            showAbilityNotice(
              `HEATFEAST TAX · +${tax.toFixed(2)} ATTACK COINS`,
              1100,
            );
          }
        }
        setVersusPoints(versusPointsRef.current);
        setVersusCountdown(VERSUS_INTERMISSION_SECONDS);
        setVersusPhase("intermission");
        setVersusIntermissionReady(true);
        setVersusResult(
          queuedAttacks.length === 0
            ? "THE BOT SURVIVED THE WAVE"
            : `BOT WAVE: ${outcome.landed} HIT · ${outcome.dodged} DODGED`,
        );
        setPaused(true);
      } else if (isOnlineVersus && versusMatchRef.current) {
        const completedAttackIds = Array.from(spawnedAttackIdsRef.current);
        if (completedAttackIds.length > 0)
          void acknowledgeSpawnedVersusAttacks(
            versusMatchRef.current,
            completedAttackIds,
          );
        setVersusCountdown(VERSUS_INTERMISSION_SECONDS);
        setVersusPhase("intermission");
        setVersusIntermissionReady(false);
        setVersusResult("WAITING FOR RIVAL");
        setPaused(true);
      } else if (activeLegacyCharacter !== "misc_scribe" && !characterChoiceOpened && !overhaulRef.current?.phase)
        announceWave(next);
    }
  }, [
    waveProgress,
    running,
    wave,
    announceWave,
    mode,
    activeMapId,
    activeMapRules,
    healingEnabled,
    maxHearts,
    activeClass,
    activeCharacter,
    hasCharacterAbility,
    oracleCompleted,
    oracleProphecies,
    playScope,
    isBotPractice,
    isOnlineVersus,
    versusOpponentHearts,
    showAbilityNotice,
    acknowledgeSpawnedVersusAttacks,
    resetRunGemStreak,
    recordRuinsPumpkin,
    mastered,
    recordMastery,
    flairEffects.waveHealExtra,
    flushMastery,
  ]);
  useEffect(() => {
    if (
      playScope !== "versus" ||
      versusPhase !== "intermission" ||
      !versusIntermissionReady ||
      versusCountdown <= 1 ||
      pendingVersusCoinPickupIdsRef.current.size === 0 ||
      versusCoinSyncBusyRef.current
    )
      return;
    const matchId = versusMatchRef.current;
    if (!matchId) return;
    versusCoinSyncBusyRef.current = true;
    void syncIntermissionCoinClaims(matchId).finally(() => {
      versusCoinSyncBusyRef.current = false;
    });
  }, [
    playScope,
    versusPhase,
    versusIntermissionReady,
    versusCountdown,
    syncIntermissionCoinClaims,
  ]);
  useEffect(() => {
    if (versusPhase !== "intermission") return;
    if (versusCountdown <= 0) {
      if (isBotPractice) {
        const botBudgetBefore = botAttackPointsRef.current;
        const attackLimit = Math.min(6, 1 + Math.ceil(wave / 3));
        const botPurchase = planBotAttackPurchases(activeMapId, botBudgetBefore, attackLimit);
        const botAttacks: VersusAttackKind[] = botPurchase.attacks;
        const botBudget = botPurchase.remainingBudget;
        botAttackPointsRef.current = botBudget;
        let attacksForPlayer = botAttacks;
        if (activeLegacyCharacter === "runner_comet") {
          const spentByBot = Math.max(0, botBudgetBefore - botBudget);
          if (spentByBot > 0) {
            const nextHeat = addHeatfeastSpending(
              heatfeastStateRef.current,
              spentByBot,
            );
            heatfeastStateRef.current = nextHeat;
            setHeatfeastState(nextHeat);
          }
          if (
            getHeatfeastBenefits(heatfeastStateRef.current.consumed)
              .splitOpponentSentObstacles &&
            botAttacks.length > 0
          ) {
            const split = splitCometIncomingObstacles(botAttacks.length);
            attacksForPlayer = botAttacks.slice(0, split.remainingForComet);
            playerAttacksAgainstBotRef.current.push(
              ...botAttacks.slice(split.remainingForComet),
            );
            showAbilityNotice(
              `HEATFEAST SPLIT · ${split.returnedToOpponent} SENT BACK TO BOT`,
              1200,
            );
          }
          setAbilityStateVersion((value) => value + 1);
        }
        if (attacksForPlayer.length > 0)
          enqueueDeferredAttackItems(
            appendSafeAttackWave(
              [],
              attacksForPlayer.map((attack) =>
                attack === "spike" ? "spikes" : attack,
              ),
              () => id.current++,
              state.current.lane,
              activeLaneCount,
              activeMapId,
            ),
          );
        if (activeMapId === "terminal") {
          terminalCourseRef.current = {
            wave,
            startsAt: Date.now(),
            items: createTerminalCourse("practice", wave),
          };
          terminalConsumedRef.current.clear();
          terminalSharedAttacksRef.current = attacksForPlayer.map(
            (kind, index) => ({
              id: -(wave * 100000 + 50000 + index),
              lane: index % 5,
              kind: (kind === "spike" ? "spikes" : kind) as CourseItem["kind"],
              at: 3000 + index * 950,
              speed: 0.0452 * getWaveSpeedMultiplier(wave),
            }),
          );
          deferredAttackGroupsRef.current = [];
          setDeferredAttackGroups([]);
        }
        if (activeMapId === "meadow") {
          meadowBonusLaneRef.current = Math.floor(Math.random() * 6);
          setMeadowBonusLane(meadowBonusLaneRef.current);
        }
        setVersusResult(
          botAttacks.length > 0
            ? `TRAINING BOT SENT ${botAttacks.length} HAZARD${botAttacks.length === 1 ? "" : "S"}`
            : "TRAINING BOT SAVED ITS ATTACK COINS",
        );
        if (practiceBotNextWaveHeartsRef.current !== null) {
          setVersusOpponentHearts(practiceBotNextWaveHeartsRef.current);
          practiceBotNextWaveHeartsRef.current = null;
        }
        setVersusPhase("playing");
        setVersusIntermissionReady(false);
        setPaused(false);
        announceWave(wave);
        return;
      }
      if (!isOnlineVersus || !versusIntermissionReady) return;
      if (versusAttackBusyRef.current) {
        setVersusCountdown(1);
        return;
      }
      const matchId = versusMatchRef.current;
      if (!matchId || versusTransitionBusyRef.current) return;
      versusTransitionBusyRef.current = true;
      versusHydrationIntentRef.current += 1;
      const resumeMatch = async () => {
        // The secure coin endpoint is deliberately never called after the
        // shared intermission expires. Any receipts that could not reach the
        // server during the ten-second window are discarded; the state update
        // below reconciles the optimistic HUD with the authoritative balance.
        pendingVersusCoinPickupIdsRef.current.clear();
        if (versusMatchRef.current !== matchId) return;
        await enqueueVersusStateSync(async () => {
          if (versusMatchRef.current !== matchId) return;
          const { data, error } = await supabase.rpc(
            activeMapId === "terminal"
              ? "update_1v1_terminal_state"
              : "update_1v1_state",
            {
              p_match_id: matchId,
              p_hearts: normalizeVersusHeartsForServer(state.current.hearts),
              p_wave: wave,
              p_score: scoreRef.current,
              p_status: "playing",
              ...(activeMapId === "terminal"
                ? { p_sword_damage_seen: terminalDamageSeenRef.current }
                : {}),
            },
          );
          if (versusMatchRef.current !== matchId) return;
          if (error) {
            if (error.code === "MATCH_TIMEOUT" &&
                await hydrateVersusStateRef.current?.(matchId, true)) return;
            if (versusMatchRef.current !== matchId) return;
            setVersusResult("MATCH SYNC INTERRUPTED · RETRYING");
            setVersusCountdown(1);
            setVersusIntermissionReady(true);
            return;
          }
          applyAuthoritativeVersusPoints(data?.self?.obstacle_points);
          if (activeMapId === "terminal")
            applyTerminalSnapshot(data as VersusStatePayload);
          if (
            activeMapId === "meadow" &&
            Number.isInteger(data?.wave_rules?.bonus_lane_index)
          ) {
            meadowBonusLaneRef.current = Number(
              data.wave_rules.bonus_lane_index,
            );
            setMeadowBonusLane(meadowBonusLaneRef.current);
          }
          const authoritativeConveyor =
            activeMapId === "factory"
              ? readFactoryConveyorFromWaveRules(
                  data?.wave_rules,
                  activeLaneCount,
                  wave,
                )
              : null;
          if (authoritativeConveyor) {
            factoryConveyorRef.current = authoritativeConveyor;
            setFactoryConveyor(authoritativeConveyor);
          }
          const serverStatus = String(data?.match?.status ?? "playing");
          if (serverStatus !== "playing") {
            const remaining = secondsUntil(
              data?.match?.intermission_ends_at,
              1,
            );
            setVersusCountdown(Math.max(1, remaining));
            setVersusIntermissionReady(serverStatus === "intermission");
            setVersusResult(
              serverStatus === "intermission"
                ? "INTERMISSION"
                : "WAITING FOR RIVAL",
            );
            setPaused(true);
            return;
          }
          const pending = new Map(
            incomingAttacksRef.current.map((attack) => [attack.id, attack]),
          );
          const serverPending = (data?.pending_attacks ?? []) as Array<{
            id?: string;
            obstacle_type?: string;
            lane_index?: number | null;
            lane_group?: number | null;
            lane_position?: number | null;
            escape_lane_index?: number | null;
          }>;
          serverPending.forEach((attack) => {
            const kind = normalizeVersusObstacle(attack.obstacle_type);
            if (
              attack.id &&
              (spawnedAttackIdsRef.current.has(attack.id) ||
                queuedAttackTokenIdsRef.current.has(attack.id))
            )
              return;
            if (attack.id && kind)
              pending.set(attack.id, {
                id: attack.id,
                kind,
                lane:
                  Number.isInteger(attack.lane_index) &&
                  attack.lane_index !== null
                    ? Number(attack.lane_index)
                    : undefined,
                laneGroup:
                  Number.isInteger(attack.lane_group) &&
                  attack.lane_group !== null
                    ? Number(attack.lane_group)
                    : undefined,
                lanePosition:
                  Number.isInteger(attack.lane_position) &&
                  attack.lane_position !== null
                    ? Number(attack.lane_position)
                    : undefined,
                escapeLane:
                  Number.isInteger(attack.escape_lane_index) &&
                  attack.escape_lane_index !== null
                    ? Number(attack.escape_lane_index)
                    : undefined,
              });
          });
          const attacks = Array.from(pending.values());
          incomingAttacksRef.current = [];
          if (attacks.length > 0) {
            const hasServerFormation = attacks.every(
              (attack) =>
                Number.isInteger(attack.lane) &&
                Number.isInteger(attack.laneGroup),
            );
            enqueueDeferredAttackItems(
              hasServerFormation
                ? appendServerAttackGroups(
                    [],
                    attacks,
                    () => id.current++,
                    activeLaneCount,
                    state.current.lane,
                    activeMapId,
                  )
                : appendSafeAttackWave(
                    [],
                    attacks.map((attack) => attack.kind),
                    () => id.current++,
                    state.current.lane,
                    activeLaneCount,
                    activeMapId,
                    attacks.map((attack) => attack.id),
                  ),
            );
          }
          setVersusResult("");
          setVersusPhase("playing");
          setVersusIntermissionReady(false);
          setPaused(false);
          announceWave(wave);
        });
      };
      void resumeMatch().finally(() => {
        if (versusMatchRef.current === matchId)
          versusTransitionBusyRef.current = false;
      });
      return;
    }
    if (isOnlineVersus && !versusIntermissionReady) return;
    const timer = setTimeout(() => setVersusCountdown((v) => v - 1), 1000);
    return () => clearTimeout(timer);
  }, [
    versusPhase,
    versusCountdown,
    announceWave,
    wave,
    activeLaneCount,
    activeMapId,
    activeCharacter,
    isBotPractice,
    isOnlineVersus,
    versusIntermissionReady,
    enqueueDeferredAttackItems,
    enqueueVersusStateSync,
    applyAuthoritativeVersusPoints,
    applyTerminalSnapshot,
    showAbilityNotice,
  ]);
  useEffect(() => {
    if (
      playScope !== "versus" ||
      versusPhase !== "intermission" ||
      versusIntermissionReady
    )
      return;
    const matchId = versusMatchRef.current;
    if (!matchId) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    // The Cloudflare path already polls through the shared snapshot queue.
    // Racing another timer invalidates slow responses before they can apply.
    if (realtimeMode === "cloudflare") return;
    const pollBarrier = async () => {
      await hydrateVersusStateRef.current?.(matchId, true);
      if (stopped || versusMatchRef.current !== matchId) return;
      timer = setTimeout(() => void pollBarrier(), 2000);
    };
    timer = setTimeout(() => void pollBarrier(), 2000);
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }, [playScope, versusPhase, versusIntermissionReady]);
  useEffect(() => {
    if (playScope !== "versus" || versusPhase !== "eliminated") return;
    const matchId = versusMatchRef.current;
    if (!matchId) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    if (realtimeMode === "cloudflare") return;
    const pollResult = async () => {
      await hydrateVersusStateRef.current?.(matchId, true);
      if (
        stopped ||
        versusMatchRef.current !== matchId ||
        versusFinishedRef.current
      )
        return;
      timer = setTimeout(() => void pollResult(), 2000);
    };
    timer = setTimeout(() => void pollResult(), 1200);
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }, [playScope, versusPhase]);
  useEffect(() => {
    if (
      playScope !== "versus" ||
      !versusMatchRef.current ||
      !versusRunHydratedRef.current ||
      (versusPhase !== "playing" &&
        versusPhase !== "intermission" &&
        versusPhase !== "eliminated")
    )
      return;
    const matchId = versusMatchRef.current;
    const locallyEliminated = hearts <= 0;
    if (versusFinishedRef.current) return;
    if(overhaulRef.current?.phase)return;
    const nextStatus = locallyEliminated
      ? "eliminated"
      : versusPhase === "intermission"
        ? "intermission"
        : "playing";
    const syncIntent = ++versusStateSyncIntentRef.current;
    const syncState = async () => {
      if (
        versusMatchRef.current !== matchId ||
        versusStateSyncIntentRef.current !== syncIntent
      )
        return;
      if(locallyEliminated){await gemClaimQueueRef.current.catch(()=>undefined);await endMasterySession();}
      if(versusMatchRef.current!==matchId||versusStateSyncIntentRef.current!==syncIntent)return;
      // Preserve command order. A rejected character command must not discard
      // the independent health, score, wave or elimination update behind it.
      await overhaulNetworkQueueRef.current.catch(() => false);
      await enqueueVersusStateSync(async () => {
        if (
          versusMatchRef.current !== matchId ||
          versusStateSyncIntentRef.current !== syncIntent
        )
          return;
        // A failed Pumpkin receipt must not be overtaken by a wave/death
        // heartbeat. Its successful retry schedules this ordinary update again.
        if (activeMapId === "ruins" && pumpkinPendingRef.current.size > 0) return;
        let data: VersusStatePayload | null = null;
        let syncError = "";
        try {
          const response = await supabase.rpc(
            activeMapId === "terminal"
              ? "update_1v1_terminal_state"
              : "update_1v1_state",
            {
              p_match_id: matchId,
              p_hearts: normalizeVersusHeartsForServer(hearts),
              p_wave: wave,
              p_score: scoreRef.current,
              p_status: nextStatus,
              ...(activeMapId === "terminal"
                ? { p_sword_damage_seen: terminalDamageSeenRef.current }
                : {}),
            },
          );
          data = response.data as VersusStatePayload | null;
          syncError = response.error?.message ?? "";
          if (response.error?.code === "MATCH_TIMEOUT" &&
              versusMatchRef.current === matchId && versusStateSyncIntentRef.current === syncIntent)
            await hydrateVersusStateRef.current?.(matchId, true);
        } catch {
          syncError = "connection interrupted";
        }
        if (
          versusMatchRef.current !== matchId ||
          versusStateSyncIntentRef.current !== syncIntent
        )
          return;
        if (syncError) {
          setVersusResult("MATCH SYNC INTERRUPTED · RETRYING");
          if (!versusSyncRetryTimerRef.current)
            versusSyncRetryTimerRef.current = setTimeout(() => {
              versusSyncRetryTimerRef.current = null;
              if (versusMatchRef.current === matchId)
                setVersusSyncRetry((value) => value + 1);
            }, 1000);
          return;
        }
        if (activeMapId === "terminal" && data) applyTerminalSnapshot(data);
        if (versusSyncRetryTimerRef.current) {
          clearTimeout(versusSyncRetryTimerRef.current);
          versusSyncRetryTimerRef.current = null;
        }
        // Keep the pickup preview while waiting for the rival. The dedicated
        // intermission effect claims the batch only after the shared ten-second
        // server intermission is active.
        if (pendingVersusCoinPickupIdsRef.current.size === 0)
          applyAuthoritativeVersusPoints(data?.self?.obstacle_points);
        const serverStatus = String(data?.match?.status ?? "");
        if (serverStatus === "finished" || serverStatus === "cancelled") {
          const finalScore = readMatchScore(data?.self?.final_score);
          if (finalScore !== undefined) setScore(finalScore);
          const rivalScore = readMatchScore(data?.opponent?.final_score ?? data?.opponent?.score);
          if (rivalScore !== undefined) setVersusOpponentScore(rivalScore);
          hydratedMatchStatusRef.current = serverStatus;
          versusFinishedRef.current = true;
          forgetActiveVersusSession();
          setVersusResult(
            serverStatus === "cancelled"
              ? "MATCH CANCELLED"
              : data?.match?.is_draw ||
                  String(
                    data?.outcome ?? data?.match?.outcome,
                  ).toLowerCase() === "draw"
                ? "DRAW"
                : data?.match?.winner_user_id === userIdRef.current ||
                    String(
                      data?.outcome ?? data?.match?.outcome,
                    ).toLowerCase() === "win"
                  ? "VICTORY"
                  : "DEFEAT",
          );
          setVersusPhase("finished");
          setVersusIntermissionReady(false);
          setRunning(false);
          setOver(true);
          return;
        }
        if (nextStatus === "eliminated") {
          setVersusSelfEliminated(true);
          versusSelfEliminatedRef.current = true;
          setVersusPhase("eliminated");
          setVersusIntermissionReady(false);
          setVersusResult("RUN COMPLETE · RIVAL STILL RUNNING");
          setRunning(false);
          setPaused(false);
          setOver(true);
          return;
        }
        if (serverStatus === "intermission") {
          const remaining = secondsUntil(
            data?.match?.intermission_ends_at,
            VERSUS_INTERMISSION_SECONDS,
          );
          setVersusCountdown(remaining);
          setVersusPhase("intermission");
          setVersusIntermissionReady(true);
          setPaused(true);
          setVersusResult("INTERMISSION");
          return;
        }
        if (nextStatus === "intermission") {
          setVersusCountdown(VERSUS_INTERMISSION_SECONDS);
          setVersusIntermissionReady(false);
          setVersusResult("WAITING FOR RIVAL");
          setPaused(true);
        }
      });
    };
    void syncState();
  }, [
    setScore,
    hearts,
    wave,
    over,
    playScope,
    versusPhase,
    versusSyncRetry,
    overhaulChallenge,
    activeMapId,
    applyTerminalSnapshot,
    enqueueVersusStateSync,
    applyAuthoritativeVersusPoints,
    endMasterySession,
  ]);
  useEffect(() => {
    if (playScope !== "versus" || versusPhase !== "playing" || !running || over)
      return;
    const syncScore = () => {
      const matchId = versusMatchRef.current;
      if (!matchId || versusScoreSyncPendingRef.current) return;
      versusScoreSyncPendingRef.current = true;
      void enqueueVersusStateSync(async () => {
        try {
          if (versusMatchRef.current !== matchId) return;
          const { error } = await supabase.rpc("sync_1v1_score", {
            p_match_id: matchId,
            p_score: scoreRef.current,
          });
          if (error && versusMatchRef.current === matchId) {
            if (versusSnapshotRefreshRef.current) versusSnapshotRefreshRef.current.request();
            else await hydrateVersusStateRef.current?.(matchId, true);
          }
        } finally {
          if (versusMatchRef.current === matchId) versusScoreSyncPendingRef.current = false;
        }
      });
    };
    syncScore();
    const timer = window.setInterval(syncScore, 1000);
    return () => window.clearInterval(timer);
  }, [over, playScope, running, versusPhase, enqueueVersusStateSync]);
  useEffect(() => {
    let active = true;
    const applySession = async (
      incomingSession: Awaited<
        ReturnType<typeof supabase.auth.getSession>
      >["data"]["session"],
      generation: number,
    ) => {
      const expectedUserId = incomingSession?.user.id ?? null;
      let session;
      try {
        session = await ensureNeonCompatibleSession(incomingSession);
      } catch {
        if (authSessionGenerationRef.current !== generation) return;
        userIdRef.current = expectedUserId;
        setUserEmail(incomingSession?.user.email ?? null);
        setPlayerAccessError(
          "Could not verify your database session. Try again.",
        );
        setPlayerAccessChecking(false);
        setAuthReady(true);
        return;
      }
      if (authSessionGenerationRef.current !== generation) return;
      if (authSessionUserIdRef.current !== expectedUserId) return;
      if ((session?.user.id ?? null) !== expectedUserId) return;
      if (!setDataSession(session, expectedUserId)) return;
      const user = session?.user ?? null;
      const nextUserId = user?.id ?? null;
      if (userIdRef.current !== nextUserId) {
        progressionOwnerUserIdRef.current = null;
        setPlayerProgression(createEmptyPlayerProgression());
      }
      userIdRef.current = nextUserId;
      if (user) {
        setPlayerAccess(null);
        setPlayerAccessError("");
        setPlayerAccessChecking(true);
      }
      setUserEmail(user?.email ?? null);
      if (user) {
        setGuest(false);
        setAuthPanelOpen(false);
        const sessionUserId = user.id;
        let sessionVerificationError = await verifyCurrentNeonSession();
        for(let attempt=0;attempt<2&&sessionVerificationError;attempt++){
          await new Promise(resolve=>setTimeout(resolve,400*(attempt+1)));
          if(userIdRef.current!==sessionUserId||authSessionGenerationRef.current!==generation)return;
          sessionVerificationError=await verifyCurrentNeonSession();
        }
        if (
          userIdRef.current !== sessionUserId ||
          authSessionGenerationRef.current !== generation
        )
          return;
        if (sessionVerificationError) {
          console.error(
            "Could not prepare this account in the game database:",
            sessionVerificationError.message,
          );
          setPlayerAccessError(
            "Your game data is temporarily unavailable. Please try again.",
          );
          setPlayerAccessChecking(false);
          setAuthReady(true);
          return;
        }
        await refreshPlayerAccess(false, sessionUserId);
        if (authSessionGenerationRef.current !== generation) return;
        const readAccount = () => Promise.resolve().then(() => Promise.all([
          supabase
            .from("player_stats")
            .select("total_gems,high_score,stardust")
            .eq("user_id", user.id)
            .maybeSingle(),
          supabase
            .from("player_profiles")
            .select("username,username_changed_at")
            .eq("user_id", user.id)
            .maybeSingle(),
          supabase.rpc("is_admin"),
          supabase.rpc("get_admin_role"),
          supabase
            .from("player_unlocks")
            .select("item_key,item_type,rarity")
            .eq("user_id", user.id),
          supabase
            .from("player_loadouts")
            .select("*")
            .eq("user_id", user.id)
            .maybeSingle(),
          supabase.rpc("get_player_progression"),
          isPixelPulseAvailable ? supabase.rpc("get_my_pixel_identity") : Promise.resolve({ data: null }),
        ])).catch(() => null);
        let accountReads = await readAccount();
        for(let attempt=0;attempt<2 && (!accountReads || accountReads.some(result=>"error" in result && result.error));attempt++){
          await new Promise(resolve=>setTimeout(resolve,400*(attempt+1)));
          if(userIdRef.current!==sessionUserId||authSessionGenerationRef.current!==generation)return;
          accountReads=await readAccount();
        }
        if (
          userIdRef.current !== sessionUserId ||
          authSessionGenerationRef.current !== generation
        )
          return;
        if (!accountReads || accountReads.some(result => "error" in result && result.error)) {
          setPlayerAccessError("Account connection is taking longer than expected. Retry connection.");
          setPlayerAccessChecking(false); setAuthReady(true); return;
        }
        const [{ data: firstStats }, { data: profile }, { data: admin }, { data: role },
          { data: owned }, { data: loadout }, { data: progression }, { data: pixelIdentity }] = accountReads;
        // A brand-new account's progression RPC may provision stats after the
        // parallel SELECT. Re-read once; absence/error is never displayed as zero.
        const stats = firstStats ?? (await Promise.resolve(supabase.from("player_stats")
          .select("total_gems,high_score,stardust").eq("user_id", user.id).maybeSingle())
          .catch(() => ({ data: null }))).data;
        if (userIdRef.current !== sessionUserId || authSessionGenerationRef.current !== generation) return;
        if (!stats || !Array.isArray(owned) || !progression || typeof progression !== "object") {
          setPlayerAccessError("Account connection is taking longer than expected. Retry connection.");
          setPlayerAccessChecking(false); setAuthReady(true); return;
        }
        if (stats) {
          gemsRef.current = stats.total_gems;
          highScoreRef.current = stats.high_score;
          setGems(stats.total_gems);
          setStardust(Number(stats.stardust) || 0);
          setHighScore(stats.high_score);
        }
        if (profile) {
          setUsername(profile.username);
          setUsernameInput(profile.username);
          setUsernameRequired(false);
        } else setUsernameRequired(true);
        setPixelLinked(
          Boolean(
            pixelIdentity?.linked ||
            user.app_metadata?.provider === "pixel-pulse",
          ),
        );
        setIsAdmin(Boolean(admin));
        setAdminRole(role);
        const restoredTestMode = false;
        setAdminTestModeEnabled(restoredTestMode);

        const ownedItems = (owned ?? []) as Unlock[];
        const safeLoadout = normalizeOwnedLoadout(
          ownedItems,
          loadout,
          restoredTestMode,
        );
        setUnlocks(ownedItems);
        setSelectedCharacter(safeLoadout.characterKey);

        setPlayerCosmetic(safeLoadout.playerCosmetic);
        setObstacleCosmetic(safeLoadout.obstacleCosmetic);
        setEnvironmentCosmetic(safeLoadout.environmentCosmetic);
        applyProgressionPayload(progression, sessionUserId);
      } else {
        setPixelLinked(false);
        setPlayerAccess(null);
        setPlayerAccessError("");
        setPlayerAccessChecking(false);
        setUsername("");
        setUsernameRequired(false);
        setIsAdmin(false);
        setAdminRole(null);
        setAdminTestModeEnabled(false);
        runIsTestModeRef.current = false;
        setRunIsTestMode(false);
        setUnlocks([]);
        setSelectedCharacter("runner_ace");

        setInventoryCharacter({
          classKey: "runner",
          characterKey: "runner_ace",
        });
        setPlayerCosmetic("");
        setObstacleCosmetic("");
        setEnvironmentCosmetic("");
        progressionOwnerUserIdRef.current = null;
        setPlayerProgression(createEmptyPlayerProgression());
      }
      setAuthReady(true);
    };
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      // The adapter can finish its async INITIAL_SESSION after unsubscribe.
      // An old subscription must never revoke a newer subscription's token.
      if (!active) return;
      if (event === "PASSWORD_RECOVERY") {
        setSettingsOpen(true);
        setPasswordStatus("Verified.");
      }
      if (event === "TOKEN_REFRESHED") {
        const refreshedUserId = session?.user.id ?? null;
        const refreshGeneration = authSessionGenerationRef.current;
        if (
          refreshedUserId &&
          authSessionUserIdRef.current === refreshedUserId &&
          userIdRef.current === refreshedUserId
        ) {
          void ensureNeonCompatibleSession(session)
            .then((databaseSession) => {
              if (
                authSessionGenerationRef.current === refreshGeneration &&
                authSessionUserIdRef.current === refreshedUserId &&
                userIdRef.current === refreshedUserId
              )
                setDataSession(databaseSession, refreshedUserId);
            })
            .catch(() => {
              if (authSessionGenerationRef.current === refreshGeneration)
                setDataSession(null, null);
            });
        }
        return;
      }
      const generation = authSessionGenerationRef.current + 1;
      authSessionGenerationRef.current = generation;
      const nextAuthUserId = session?.user.id ?? null;
      authSessionUserIdRef.current = nextAuthUserId;
      if (userIdRef.current !== nextAuthUserId) {
        userIdRef.current = null;
        setStardust(0);
        setRunXpTotal(null);
        setLeaders([]);
        setLeadersError("");
        setLeadersLoading(false);
      }
      setAuthReady(false);
      // Revoke browser data access synchronously. The next account's token is
      // installed only after its refresh finishes and this generation is
      // still current.
      setDataSession(null, null);
      window.setTimeout(() => void applySession(session, generation), 0);
    });
    return () => {
      active = false;
      authSessionGenerationRef.current += 1;
      authSessionUserIdRef.current = null;
      setDataSession(null, null);
      data.subscription.unsubscribe();
    };
  }, [applyProgressionPayload, authSessionRefresh, refreshPlayerAccess]);
  useEffect(() => {
    const userId = userIdRef.current;
    if (
      !authReady ||
      !userId ||
      !userEmail ||
      guest ||
      usernameRequired ||
      playerAccessChecking ||
      !playerAccess ||
      playerAccess.account_banned ||
      playerAccess.device_banned ||
      versusMatchRef.current ||
      versusSearchingRef.current ||
      versusReconnectUserRef.current === userId
    )
      return;

    const storedSession = readActiveVersusSession();
    if (!storedSession) return;
    versusReconnectUserRef.current = userId;
    versusReconnectPendingRef.current = true;
    const reconnectIntent = ++versusReconnectIntentRef.current;

    // Claim the screen before the first network round trip. Together with the
    // synchronous reset/practice guards, this prevents a late restore from
    // replacing a newly started Endless run or leaving a menu over the match.
    setSettingsOpen(false);
    setAdminOpen(false);
    setShopOpen(false);
    setInventoryOpen(false);
    setLeaderboardOpen(false);
    setMainView("versus");
    setPlayScope("single");
    setVersusPhase("ready");
    setVersusResult("RESTORING YOUR ACTIVE 1V1");
    setRunning(false);
    setPaused(false);

    let stopped = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    const finishRestoreAttempt = () => {
      if (versusReconnectIntentRef.current === reconnectIntent)
        versusReconnectPendingRef.current = false;
    };
    const restoreActiveMatch = async (attempt = 0) => {
      const { data, error } = await supabase.rpc("get_1v1_state", {
        p_match_id: storedSession.matchId,
      });
      if (
        stopped ||
        userIdRef.current !== userId ||
        versusMatchRef.current ||
        versusSearchingRef.current ||
        versusReconnectIntentRef.current !== reconnectIntent
      )
        return;
      if (error || !data) {
        const message = error?.message.toLowerCase() ?? "";
        if (
          message.includes("match not found") ||
          message.includes("not a participant") ||
          error?.code === "PGRST116"
        ) {
          forgetActiveVersusSession();
          finishRestoreAttempt();
          setVersusPhase("idle");
          setVersusResult("THAT 1V1 IS NO LONGER ACTIVE");
          return;
        }
        if (attempt >= 3) {
          finishRestoreAttempt();
          setVersusPhase("idle");
          setVersusResult(
            "1V1 RECONNECT INTERRUPTED · PRESS FIND MATCH TO RETRY",
          );
          return;
        }
        retryTimer = setTimeout(
          () => void restoreActiveMatch(attempt + 1),
          750 * 2 ** attempt,
        );
        return;
      }

      const snapshot = data as VersusStatePayload;
      const status = snapshot.match?.status;
      if (!isResumableVersusMatchStatus(status)) {
        forgetActiveVersusSession();
        finishRestoreAttempt();
        setVersusPhase("idle");
        setVersusResult("YOUR PREVIOUS 1V1 HAS ENDED");
        return;
      }
      const currentStoredSession = readActiveVersusSession();
      if (
        currentStoredSession?.matchId !== storedSession.matchId ||
        versusReconnectIntentRef.current !== reconnectIntent ||
        versusSearchingRef.current
      )
        return;
      rememberActiveVersusSession(storedSession.matchId, status);
      await beginVersusMatchRef.current?.(
        storedSession.matchId,
        snapshot.opponent?.username || "RIVAL",
        status,
        snapshot.match?.map_key,
      );
      finishRestoreAttempt();
    };
    void restoreActiveMatch();
    return () => {
      stopped = true;
      if (retryTimer) clearTimeout(retryTimer);
      if (
        !versusMatchRef.current &&
        versusReconnectUserRef.current === userId
      ) {
        versusReconnectUserRef.current = null;
        if (versusReconnectIntentRef.current === reconnectIntent)
          versusReconnectIntentRef.current += 1;
        versusReconnectPendingRef.current = false;
      }
    };
  }, [
    authReady,
    guest,
    playerAccess,
    playerAccessChecking,
    userEmail,
    usernameRequired,
  ]);
  useEffect(() => {
    if (!authReady || userEmail || guest || authPanelOpen || recoveryToken) return;
    let current = true;
    void refreshGuestDeviceAccess(() => current).then((allowed) => {
      if (!current || userIdRef.current) return;
      if (allowed === true) enterGuestLobby();
      if (allowed === null) {
        setAuthMessage("Could not verify this browser profile. Try again.");
        setAuthPanelOpen(true);
      }
    });
    return () => { current = false; };
  }, [authReady, userEmail, guest, authPanelOpen, recoveryToken, refreshGuestDeviceAccess, enterGuestLobby]);
  useEffect(() => {
    if (!userEmail && !guest) return;
    const verify = () => {
      if (userEmail) void refreshPlayerAccess();
      else void refreshGuestDeviceAccess();
    };
    const interval = window.setInterval(verify, 30_000);
    const onFocus = () => {
      verify();
      if (userEmail) void refreshProgression();
    };
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [guest, refreshGuestDeviceAccess, refreshPlayerAccess, refreshProgression, userEmail]);
  const submitAuth = async (e: FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthMessage("");
    if (authMode === "signup") {
      if (password !== confirmPassword) {
        setAuthMessage("Passwords do not match.");
        setAuthBusy(false);
        return;
      }
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: { displayName: email.split("@", 1)[0] || "Runner" },
        },
      });
      setAuthMessage(
        error ? error.message : "Account created. Loading your runner profile…",
      );
      if (!error) setAuthSessionRefresh((value) => value + 1);
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) setAuthMessage(error.message);
      else {
        setAuthMessage("Signed in. Loading your runner profile…");
        setAuthSessionRefresh((value) => value + 1);
      }
    }
    setAuthBusy(false);
  };
  const sendPasswordReset = async (
    targetEmail: string,
    setStatus: (message: string) => void,
  ) => {
    const normalizedEmail = targetEmail.trim().toLowerCase();
    if (!normalizedEmail) {
      setStatus("Enter your email address first.");
      return;
    }
    setPasswordResetBusy(true);
    setStatus("Sending…");
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        normalizedEmail,
        { redirectTo: `${window.location.origin}/` },
      );
      setStatus(
        error
          ? `Could not send the recovery email: ${error.message}`
          : "Check your email.",
      );
    } catch {
      setStatus(
        "Could not contact the account service.",
      );
    } finally {
      setPasswordResetBusy(false);
    }
  };
  const signInWithGoogle = async () => {
    setAuthBusy(true);
    setAuthMessage("Opening Google sign-in…");
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/` },
      });
      if (error) {
        setAuthMessage(`Google sign-in could not start: ${error.message}`);
        setAuthBusy(false);
      }
    } catch {
      setAuthMessage(
        "Google sign-in could not start. Check your connection and try again.",
      );
      setAuthBusy(false);
    }
  };
  const signOut = async () => {
    trialStartIntentRef.current++;setTrialRequest(null);setActiveTrial(null);setTrialBusy(false);
    const signingOutUserId = userIdRef.current;
    authSessionGenerationRef.current += 1;
    authSessionUserIdRef.current = null;
    const storedVersusSession = readActiveVersusSession();
    cancelPendingProgressionStart();
    progressionStartIntentRef.current += 1;
    progressionRunIdRef.current = null;
    progressionAwardedRunIdRef.current = null;
    const shouldLeaveVersus = shouldNotifyServerBeforeVersusExit(
      Boolean(signingOutUserId),
      {
        activeMatchId: versusMatchRef.current,
        searching: versusSearchingRef.current,
        storedSession: storedVersusSession,
        reconnecting: versusReconnectPendingRef.current,
      },
    );
    const leaveVersusPromise = revokeDataSessionForSignOut({
      expectedUserId: signingOutUserId,
      notifyVersus: shouldLeaveVersus,
    });
    const authSignOutPromise =
      signingOutUserId || userEmail
        ? supabase.auth.signOut()
        : Promise.resolve();
    versusReconnectIntentRef.current += 1;
    versusReconnectPendingRef.current = false;
    userIdRef.current = null;
    progressionOwnerUserIdRef.current = null;
    setPlayerProgression(createEmptyPlayerProgression());
    setStardust(0);
    setRunXpTotal(null);
    setLeaders([]);
    setLeadersError("");
    setLeadersLoading(false);
    invalidateVersusSearch();
    resetVersusClientSync();
    closeVersusChannel();
    versusMatchRef.current = null;
    versusReconnectUserRef.current = null;
    incomingAttacksRef.current = [];
    spawnedAttackIdsRef.current.clear();
    queuedAttackTokenIdsRef.current.clear();
    deferredAttackGroupsRef.current = [];
    setDeferredAttackGroups([]);
    versusAttackBusyRef.current = false;
    setMainView("endless");
    setPlayScope("single");
    setVersusPhase("idle");
    setVersusPoints(0);
    versusPointsRef.current = 0;
    setVersusResult("");
    setVersusAttackBusy(false);
    setVersusIntermissionReady(false);
    setVersusLeaving(false);
    setVersusLeaders([]);
    setVersusLeadersError("");
    setRunning(false);
    setPaused(false);
    setPauseMenuOpen(false);
    setWavePause(false);
    setInvincible(false);
    clearFreezeEffect();
    setAbilityNotice("");
    invincibleUntilRef.current = 0;
    if (invincibilityTimerRef.current) {
      clearTimeout(invincibilityTimerRef.current);
      invincibilityTimerRef.current = null;
    }
    if (abilityNoticeTimerRef.current) {
      clearTimeout(abilityNoticeTimerRef.current);
      abilityNoticeTimerRef.current = null;
    }
    if (waveAnnouncementTimerRef.current) {
      clearTimeout(waveAnnouncementTimerRef.current);
      waveAnnouncementTimerRef.current = null;
    }
    resetCharacterAbilityState();
    botAttackPointsRef.current = 0;
    botScoreRef.current = 0;
    botScoreCarryRef.current = 0;
    practiceBotNextWaveHeartsRef.current = null;
    playerAttacksAgainstBotRef.current = [];
    turnLockedRef.current = false;
    if (delayedMoveTimerRef.current) {
      clearTimeout(delayedMoveTimerRef.current);
      delayedMoveTimerRef.current = null;
    }
    damageLockedRef.current = false;
    itemsSnapshotRef.current = [];
    setItems([]);
    setOver(false);
    setScore(0);
    waveProgressRef.current = 0;
    setWaveProgress(0);
    setSettingsOpen(false);
    setAdminOpen(false);
    setShopOpen(false);
    setInventoryOpen(false);
    setLeaderboardOpen(false);
    setGuest(false);
    setPlayerAccess(null);
    setPlayerAccessError("");
    setPlayerAccessChecking(false);
    setMyBanAppeal(null);
    setAppealNote("");
    setAppealStatus("");
    setAdminAppeals([]);
    setAdminAppealStatus("");
    setAdminAppealNotes({});
    setUnlocks([]);
    setSelectedCharacter("runner_ace");

    setInventoryCharacter({
      classKey: "runner",
      characterKey: "runner_ace",
    });
    audioEngine.stop();
    if (shouldLeaveVersus) {
      if (await leaveVersusPromise) forgetActiveVersusSession();
      // Otherwise keep the marker so the same account can recover if sign-out
      // races a temporary data-service outage.
    } else forgetActiveVersusSession();
    if (signingOutUserId || userEmail) {
      setUserEmail(null);
      await authSignOutPromise;
    }
  };
  const playGuest = async () => {
    setAuthMessage("Checking this browser profile…");
    const allowed = await refreshGuestDeviceAccess();
    if (allowed !== true) {
      if (allowed === null)
        setAuthMessage("Could not verify this browser profile. Try again.");
      return;
    }
    setAuthMessage("");
    setAuthPanelOpen(false);
    if (guest || userIdRef.current) return;
    void audioEngine.start(soundtrack);
    void audioEngine.playSfx("click");
    enterGuestLobby();
  };
  const submitReport = async (e: FormEvent) => {
    e.preventDefault();
    if (!userIdRef.current) return;
    setReportBusy(true);
    setReportStatus("");
    const { error } = await supabase.from("player_reports").insert({
      user_id: userIdRef.current,
      report_type: reportType,
      message: reportMessage.trim(),
    });
    if (error) setReportStatus(error.message);
    else {
      setReportStatus(
        "Report sent. Thank you for helping improve Skyway Sprint!",
      );
      setReportMessage("");
    }
    setReportBusy(false);
  };
  const loadMyBanAppeal = useCallback(async () => {
    if (!userIdRef.current) {
      setMyBanAppeal(null);
      return;
    }
    const { data, error } = await supabase.rpc("get_my_ban_appeal");
    if (error) {
      setAppealStatus(error.message);
      return;
    }
    setAppealStatus("");
    setMyBanAppeal((data ?? null) as MyBanAppeal | null);
  }, []);
  useEffect(() => {
    if (!userEmail || !(playerAccess?.active_bans?.length ?? 0)) {
      setMyBanAppeal(null);
      setAppealNote("");
      setAppealStatus("");
      return;
    }
    void loadMyBanAppeal();
  }, [loadMyBanAppeal, playerAccess?.active_bans, userEmail]);
  const submitBanAppeal = async (event: FormEvent) => {
    event.preventDefault();
    if (!userIdRef.current) return;
    setAppealBusy(true);
    setAppealStatus("");
    const { error } = await supabase.rpc("submit_ban_appeal", {
      p_note: appealNote.trim(),
    });
    if (error) setAppealStatus(error.message);
    else {
      setAppealNote("");
      await loadMyBanAppeal();
      setAppealStatus("Appeal submitted. An admin will review your note.");
    }
    setAppealBusy(false);
  };
  const saveUsername = async (e: FormEvent) => {
    e.preventDefault();
    setUsernameStatus("");
    const { data, error } = await supabase.rpc("set_player_username", {
      new_username: usernameInput,
    });
    if (error) setUsernameStatus(error.message);
    else {
      const savedUsername =
        data && typeof data === "object" && "username" in data
          ? String(data.username)
          : usernameInput.trim();
      setUsername(savedUsername);
      setUsernameInput(savedUsername);
      setUsernameRequired(false);
      setEditUsername(false);
      setUsernameStatus("Username saved. You can change it again in 30 days.");
    }
  };
  const changePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordStatus("");
    const { error } = await changeManagedPassword(currentPassword, newPassword);
    if (error) setPasswordStatus(error.message);
    else {
      setCurrentPassword("");
      setNewPassword("");
      setEditPassword(false);
      setPasswordStatus("Password updated successfully.");
    }
  };
  const completePasswordReset = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setAuthMessage("Passwords do not match.");
      return;
    }
    setAuthBusy(true);
    setAuthMessage("");
    const { error } = await completeManagedPasswordReset(
      recoveryToken,
      newPassword,
    );
    if (error) setAuthMessage(error.message);
    else {
      if (userEmail || userIdRef.current) await signOut();
      else setGuest(false);
      setRecoveryToken("");
      setNewPassword("");
      setConfirmPassword("");
      window.history.replaceState({}, "", window.location.pathname);
      setAuthPanelOpen(true);
      setAuthMessage("Password reset.");
    }
    setAuthBusy(false);
  };
  const loadReports = async () => {
    cancelPendingProgressionStart();
    const { data, error } = await supabase.rpc("get_admin_reports");
    if (error) {
      setReports([]);
      setCopyStatus(error.message);
    } else {
      setReports((data ?? []) as PlayerReport[]);
      setCopyStatus("");
    }
    setAdminTab("reports");
    setPauseMenuOpen(false);
    setPaused(true);
    setAdminOpen(true);
  };
  const loadAppeals = async (
    status: "pending" | "approved" | "denied" | "all" = appealFilter,
  ) => {
    setAdminAppealStatus("");
    const { data, error } = await supabase.rpc("get_admin_ban_appeals", {
      p_status: status,
    });
    if (error) {
      setAdminAppeals([]);
      setAdminAppealStatus(error.message);
    } else setAdminAppeals((data ?? []) as BanAppeal[]);
    setAppealFilter(status);
    setAdminTab("appeals");
    setPauseMenuOpen(false);
    setPaused(true);
  };
  const resolveBanAppeal = async (
    appealId: number,
    action: "approve" | "deny",
  ) => {
    setAdminAppealBusyId(appealId);
    setAdminAppealStatus("");
    const { data, error } = await supabase.rpc("resolve_ban_appeal", {
      p_appeal_id: appealId,
      p_action: action,
      p_admin_note: adminAppealNotes[appealId]?.trim() || null,
    });
    if (error) setAdminAppealStatus(error.message);
    else {
      const result = data as { revoked_count?: number } | null;
      setAdminAppealStatus(
        action === "approve"
          ? `Appeal approved. ${result?.revoked_count ?? 0} active ban${result?.revoked_count === 1 ? "" : "s"} removed.`
          : "Appeal denied. The ban remains active.",
      );
      setAdminAppealNotes((current) => {
        const next = { ...current };
        delete next[appealId];
        return next;
      });
      const { data: refreshed, error: refreshError } = await supabase.rpc(
        "get_admin_ban_appeals",
        { p_status: appealFilter },
      );
      if (refreshError) setAdminAppealStatus(refreshError.message);
      else setAdminAppeals((refreshed ?? []) as BanAppeal[]);
    }
    setAdminAppealBusyId(null);
  };
  const loadAdmins = async () => {
    const { data, error } = await supabase.rpc("list_admins");
    if (error) setAdminStatus(error.message);
    else setAdmins((data ?? []) as AdminUser[]);
    setAdminTab("admins");
  };
  const manageAdmin = async (
    target: string,
    action: "add" | "promote" | "demote" | "remove",
  ) => {
    setAdminStatus("");
    const { error } = await supabase.rpc("manage_admin", {
      target,
      admin_action: action,
    });
    if (error) {
      setAdminStatus(error.message);
      return;
    }
    setAdminTarget("");
    setAdminStatus(
      action === "remove"
        ? "Co-admin removed."
        : action === "promote"
          ? "Admin promoted to main admin."
          : action === "demote"
            ? "Admin changed to co-admin."
            : "Co-admin added.",
    );
    await loadAdmins();
  };
  const resolveReport = async (id: number) => {
    const { error } = await supabase.rpc("resolve_player_report", {
      report_id: id,
    });
    if (error) {
      setCopyStatus(error.message);
      return;
    }
    setReports((v) => v.filter((r) => r.id !== id));
  };
  const copyOpenReports = async () => {
    const open = reports.filter((r) => r.status !== "resolved");
    if (open.length === 0) {
      setCopyStatus("No open reports to copy.");
      return;
    }
    const text = open
      .map(
        (r, index) =>
          `REPORT ${index + 1}\nType: ${r.report_type}\nDate: ${new Date(r.created_at).toLocaleString()}\nPlayer: ${r.username ? `${r.username} (${r.user_id})` : r.user_id}\nStatus: ${r.status}\n\n${r.message}`,
      )
      .join("\n\n--------------------\n\n");
    await navigator.clipboard.writeText(text);
    setCopyStatus(
      `${open.length} open report${open.length === 1 ? "" : "s"} copied.`,
    );
    setTimeout(() => setCopyStatus(""), 2200);
  };
  const loadCollection = async () => {
    if (guest) return;
    const sessionUserId = userIdRef.current;
    if (!sessionUserId) return;
    const [ownedResult, loadoutResult, catalogResult, walletResult] =
      await Promise.all([
        supabase
          .from("player_unlocks")
          .select("item_key,item_type,rarity")
          .eq("user_id", sessionUserId),
        supabase
          .from("player_loadouts")
          .select("*")
          .eq("user_id", sessionUserId)
          .maybeSingle(),
        supabase
          .from("extraction_catalog")
          .select("item_key,item_type,rarity,display_name,extractable")
          .eq("active", true),
        supabase
          .from("player_stats")
          .select("total_gems,stardust")
          .eq("user_id", sessionUserId)
          .maybeSingle(),
        refreshMasteries(),
      ]);
    if (userIdRef.current !== sessionUserId) return;
    const collectionError =
      ownedResult.error ??
      loadoutResult.error ??
      catalogResult.error ??
      walletResult.error;
    if (collectionError) {
      setInventoryStatus(
        `Could not load inventory: ${collectionError.message}`,
      );
      return;
    }
    const owned = ownedResult.data;
    const loadout = loadoutResult.data;
    const catalog = catalogResult.data;
    if (walletResult.data) {
      setStardust(Number(walletResult.data.stardust) || 0);
      gemsRef.current = Number(walletResult.data.total_gems) || 0;
      setGems(gemsRef.current);
    }
    const ownedItems = (owned ?? []) as Unlock[];
    const availableCatalog = (catalog ?? []) as CatalogItem[];
    const lockedCatalog = availableCatalog.filter(
      (item) =>
        item.extractable !== false &&
        directUnlockCost(item.rarity, item.item_type) !== null &&
        (item.item_type !== "character" || canBrowseCharacter(item.item_key)) &&
        !ownedItems.some(
          (ownedItem) =>
            ownedItem.item_key === item.item_key &&
            ownedItem.item_type === item.item_type,
        ),
    );
    const safeLoadout = normalizeOwnedLoadout(
      ownedItems,
      loadout,
      adminTestModeActive || runIsTestMode,
    );
    setUnlocks(ownedItems);
    setCatalogItems(availableCatalog);
    setDirectPurchaseKey((current) =>
      lockedCatalog.some((item) => item.item_key === current)
        ? current
        : (lockedCatalog[0]?.item_key ?? ""),
    );
    setSelectedCharacter(safeLoadout.characterKey);

    setPlayerCosmetic(safeLoadout.playerCosmetic);
    setObstacleCosmetic(safeLoadout.obstacleCosmetic);
    setEnvironmentCosmetic(safeLoadout.environmentCosmetic);
  };

  const extract = async (option: ExtractionOption) => {
    if (extractBusyRef.current) return;
    const shopUserId = userIdRef.current;
    if (guest || !shopUserId) {
      setShopStatus("Sign in to extract permanent items.");
      return;
    }
    const box = EXTRACTION_BOXES[option];
    if (!canOpenBox(option, playerProgression.level)) {
      setShopStatus(`${box.name} requires level ${box.minLevel}.`);
      return;
    }
    const maxQuantity = affordableBoxQuantity(option, gemsRef.current);
    const quantity = Math.floor(extractQuantities[option]);
    if (!Number.isFinite(quantity) || quantity < 1 || quantity > maxQuantity) {
      setShopStatus(
        maxQuantity < 1
          ? `You need ♦ ${box.cost} to open this box.`
          : `Choose a QTY from 1 to ${maxQuantity}.`,
      );
      return;
    }
    const startedAt = Date.now();
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    extractBusyRef.current = true;
    setExtractBusy(true);
    setExtractingOption(option);
    setExtractAnimation("shaking");
    setExtractResults([]);
    setShopStatus(
      `Opening ${quantity} ${box.name}${quantity === 1 ? "" : "ES"} · ${quantity * box.pullCount} pulls…`,
    );
    try {
      const { data, error } = await supabase.rpc("extract_items", {
        pull_count: quantity,
        box_type: option,
      });
      if (userIdRef.current !== shopUserId) return;
      if (error) {
        setShopStatus(error.message);
        return;
      }
      const shakeTimeRemaining = reduceMotion
        ? 0
        : Math.max(0, 700 - (Date.now() - startedAt));
      if (shakeTimeRemaining > 0) {
        await new Promise<void>((resolve) =>
          window.setTimeout(resolve, shakeTimeRemaining),
        );
      }
      setExtractAnimation("opening");
      if (!reduceMotion) {
        await new Promise<void>((resolve) => window.setTimeout(resolve, 550));
      }
      const results = (data?.results ?? []) as ExtractionResult[];
      if (userIdRef.current !== shopUserId) return;
      setExtractAnimation("idle");
      setExtractingOption(null);
      setExtractResults(results);
      const nextGems = Number(data?.gems ?? gemsRef.current);
      gemsRef.current = nextGems;
      setGems(nextGems);
      setExtractQuantities((current) => ({
        normal: Math.max(
          1,
          Math.min(current.normal, affordableBoxQuantity("normal", nextGems)),
        ),
        rare: Math.max(
          1,
          Math.min(current.rare, affordableBoxQuantity("rare", nextGems)),
        ),
        legendary: Math.max(
          1,
          Math.min(
            current.legendary,
            affordableBoxQuantity("legendary", nextGems),
          ),
        ),
      }));
      const newCount = results.filter((item) => item.is_new).length;
      const duplicateCount = results.length - newCount;
      setShopStatus(
        `${results.length} ITEM${results.length === 1 ? "" : "S"} REVEALED — ${newCount} NEW · ${duplicateCount} DUPLICATE${duplicateCount === 1 ? "" : "S"} · +${Number(data?.stardust_awarded) || 0} STARDUST`,
      );
      setStardust(Number(data?.stardust) || 0);
      await loadCollection();
    } catch {
      setShopStatus(
        "The box request could not be confirmed. Check your balance before trying again.",
      );
    } finally {
      extractBusyRef.current = false;
      setExtractBusy(false);
      setExtractingOption(null);
      setExtractAnimation("idle");
    }
  };
  const equipInventoryCharacter = async (characterKey: string) => {
    if (characterEquipBusy) return;
    if (running) {
      setInventoryStatus("Character changes are only available before a run.");
      return;
    }
    if (mode === "hardcore" && characterKey !== "runner_ace") {
      setInventoryStatus(
        hardcoreDuel
          ? "Hardcore Duel uses Ace."
          : "Impossible uses Ace. Choose Normal or Hardcore to equip another character.",
      );
      return;
    }
    if (!canBrowseCharacter(characterKey)) {
      setInventoryStatus("The full character roster unlocks at 6h of playtime.");
      return;
    }
    const owned = isCharacterOwned(unlocks, characterKey);
    const available = isCharacterAvailable(owned, testCharacterAccessContext);
    if (!available) {
      setInventoryStatus(
        "That character is locked. Extract it in the Shop first.",
      );
      return;
    }
    if (guest) {
      setRunCharacterOverride(null);
      setSelectedCharacter(characterKey);
      setInventoryStatus("Starter equipped for this guest session.");
      return;
    }
    const equipUserId = userIdRef.current;
    if (!equipUserId) return;
    setCharacterEquipBusy(true);
    setInventoryStatus("Equipping character…");
    try {
      // The character endpoint sets both character and class atomically.
      // Two separate requests could leave a different class starter selected.
      const { error } = await supabase.rpc("set_loadout", {
        p_slot: "character",
        p_item: characterKey,
      });
      if (userIdRef.current !== equipUserId) return;
      if (error) {
        setInventoryStatus(error.message);
        return;
      }
      setRunCharacterOverride(null);
      setSelectedCharacter(characterKey);
      await refreshMasteries();
      if(userIdRef.current!==equipUserId)return;
      setInventoryStatus(
        `${getCharacterDefinition(characterKey).name} equipped.`,
      );
    } catch {
      if (userIdRef.current === equipUserId)
        setInventoryStatus("Could not save your character. Please try again.");
    } finally {
      setCharacterEquipBusy(false);
    }
  };
  const equipCosmetic = async (item: Unlock) => {
    if (guest) {
      setInventoryStatus("Sign in to equip permanent cosmetics.");
      return;
    }
    const { error } = await supabase.rpc("set_loadout", {
      p_slot: item.item_type,
      p_item: item.item_key,
    });
    if (!error) {
      if (item.item_type === "player") setPlayerCosmetic(item.item_key);
      if (item.item_type === "obstacle") setObstacleCosmetic(item.item_key);
      if (item.item_type === "environment")
        setEnvironmentCosmetic(item.item_key);
    }
    setInventoryStatus(
      error
        ? error.message
        : `${item.item_key.replaceAll("_", " ").toUpperCase()} equipped.`,
    );
  };
  const equipDefaultCosmetic = async (
    slot: "player" | "obstacle" | "environment",
  ) => {
    const applyDefault = () => {
      if (slot === "player") setPlayerCosmetic("");
      if (slot === "obstacle") setObstacleCosmetic("");
      if (slot === "environment") setEnvironmentCosmetic("");
    };
    if (guest) {
      applyDefault();
      setInventoryStatus(`DEFAULT ${slot.toUpperCase()} LOOK EQUIPPED.`);
      return;
    }
    const { error } = await supabase.rpc("set_loadout", {
      p_slot: slot,
      p_item: "",
    });
    if (!error) applyDefault();
    setInventoryStatus(
      error ? error.message : `DEFAULT ${slot.toUpperCase()} LOOK EQUIPPED.`,
    );
  };
  const purchaseCatalogItem = async () => {
    const shopUserId = userIdRef.current;
    if (guest || !shopUserId) {
      setInventoryStatus("Sign in to unlock a permanent item.");
      return;
    }
    if (directPurchaseBusy) return;
    const item = catalogItems.find(
      (catalogItem) =>
        catalogItem.item_key === directPurchaseKey &&
        catalogItem.extractable !== false &&
        !unlocks.some(
          (ownedItem) =>
            ownedItem.item_key === catalogItem.item_key &&
            ownedItem.item_type === catalogItem.item_type,
        ),
    );
    if (!item) {
      setInventoryStatus("Choose a locked item first.");
      return;
    }
    const cost = directUnlockCost(item.rarity, item.item_type);
    if (cost === null) {
      setInventoryStatus("Default items are included and cannot be purchased.");
      return;
    }
    if (stardust < cost) {
      setInventoryStatus(`You need ${cost} Stardust to unlock this item.`);
      return;
    }
    setDirectPurchaseBusy(true);
    setInventoryStatus(`Unlocking ${item.display_name ?? item.item_key}…`);
    try {
      const { data, error } = await supabase.rpc("purchase_catalog_item", {
        p_item_key: item.item_key,
      });
      if (userIdRef.current !== shopUserId) return;
      if (error) {
        setInventoryStatus(error.message);
        return;
      }
      const nextGems = Number(data?.total_gems ?? data?.gems);
      setStardust(Number(data?.stardust) || 0);
      if (Number.isFinite(nextGems)) {
        gemsRef.current = Math.max(0, nextGems);
        setGems(gemsRef.current);
      }
      await loadCollection();
      if (userIdRef.current !== shopUserId) return;
      const chargedCost = Math.max(0, Number(data?.cost) || 0);
      setInventoryStatus(
        data?.already_owned
          ? `${(item.display_name ?? item.item_key).toUpperCase()} WAS ALREADY OWNED · NO STARDUST SPENT.`
          : `${(item.display_name ?? item.item_key).toUpperCase()} UNLOCKED FOR ${chargedCost} STARDUST.`,
      );
    } catch {
      if (userIdRef.current !== shopUserId) return;
      setInventoryStatus(
        "The direct unlock could not be confirmed. Check your balance before trying again.",
      );
    } finally {
      setDirectPurchaseBusy(false);
    }
  };
  const loadLeaderboard = async () => {
    cancelPendingProgressionStart();
    setLeaderboardOpen(true);
    setLeaders([]);
    setLeadersError("");
    if (guest || !userIdRef.current) {
      setLeadersError("Sign in to view the leaderboard.");
      return;
    }
    const requestUserId = userIdRef.current;
    setLeadersLoading(true);
    try {
      const { data, error } = await supabase.rpc("get_leaderboard");
      if (requestUserId !== userIdRef.current) return;
      if (error) setLeadersError("Could not load the leaderboard. Please try again.");
      else setLeaders((data ?? []) as Leader[]);
    } catch {
      if (requestUserId === userIdRef.current)
        setLeadersError("Could not connect to the leaderboard. Please try again.");
    } finally {
      if (requestUserId === userIdRef.current) setLeadersLoading(false);
    }
  };
  const loadVersusLeaderboard = async () => {
    if (guest) {
      setVersusLeaders([]);
      setVersusLeadersError("");
      setVersusLeadersLoading(false);
      return;
    }
    setVersusLeadersLoading(true);
    setVersusLeadersError("");
    const requestUserId = userIdRef.current;
    try {
      const { data, error } = await supabase.rpc("get_1v1_leaderboard", {
        p_limit: 50,
        p_offset: 0,
      });
      if (requestUserId !== userIdRef.current) return;
    if (error) {
      setVersusLeaders([]);
      setVersusLeadersError(
        error.message.includes("get_1v1_leaderboard") &&
          error.message.toLowerCase().includes("schema cache")
          ? "Ranked leaderboard is temporarily unavailable. Please try again."
          : "Could not load the ranked leaderboard. Please try again.",
      );
    } else setVersusLeaders((data ?? []) as VersusLeader[]);
    } catch {
      if (requestUserId === userIdRef.current)
        setVersusLeadersError("Could not connect to the ranked leaderboard. Please try again.");
    } finally {
      if (requestUserId === userIdRef.current) setVersusLeadersLoading(false);
    }
  };
  const ownedPlayerCosmetics = unlocks.filter(
    (item) => item.item_type === "player",
  );
  const ownedObstacleCosmetics = unlocks.filter(
    (item) => item.item_type === "obstacle",
  );
  const ownedEnvironments = unlocks.filter(
    (item) => item.item_type === "environment",
  );
  const lockedCatalogItems = catalogItems
    .filter(
      (item) =>
        item.extractable !== false &&
        directUnlockCost(item.rarity, item.item_type) !== null &&
        (item.item_type !== "character" || canBrowseCharacter(item.item_key)) &&
        !unlocks.some(
          (ownedItem) =>
            ownedItem.item_key === item.item_key &&
            ownedItem.item_type === item.item_type,
        ),
    )
    .sort(
      (left, right) =>
        RARITY_ORDER[left.rarity] - RARITY_ORDER[right.rarity] ||
        (left.display_name ?? left.item_key).localeCompare(
          right.display_name ?? right.item_key,
        ),
    );
  const directPurchaseItem =
    lockedCatalogItems.find((item) => item.item_key === directPurchaseKey) ??
    lockedCatalogItems[0] ??
    null;
  const directPurchaseCost = directPurchaseItem
    ? directUnlockCost(directPurchaseItem.rarity, directPurchaseItem.item_type)
    : null;
  const directPurchaseCharacter =
    directPurchaseItem?.item_type === "character" &&
    Object.prototype.hasOwnProperty.call(
      CHARACTER_ABILITIES,
      directPurchaseItem.item_key,
    )
      ? getCharacterDefinition(directPurchaseItem.item_key)
      : null;
  const directPurchaseDescription = directPurchaseItem
    ? directPurchaseCharacter
      ? `${CHARACTER_ABILITIES[directPurchaseCharacter.key as CharacterKey].name}: ${CHARACTER_ABILITIES[directPurchaseCharacter.key as CharacterKey].description}`
      : directPurchaseItem.item_type === "player"
        ? "Changes your runner's appearance. Its listed cosmetic bonus applies while equipped."
        : directPurchaseItem.item_type === "obstacle"
          ? "Changes obstacle appearance. Its listed cosmetic bonus applies while equipped."
          : "Changes the arena environment. Its listed cosmetic bonus applies while equipped."
    : "";
  const focusedCharacter = CLASS_CHARACTERS[inventoryCharacter.classKey].find(
    (character) => character.key === inventoryCharacter.characterKey && canBrowseCharacter(character.key),
  );
  const focusedCharacterOwned = Boolean(
    focusedCharacter && isCharacterOwned(unlocks, focusedCharacter.key),
  );
  const focusedCharacterAvailable = Boolean(
    focusedCharacter && canUseCharacter(focusedCharacter.key),
  );
  const focusedCharacterAbility = focusedCharacter
    ? CHARACTER_ABILITIES[focusedCharacter.key as CharacterKey]
    : null;
  const canReceivePacerBaton = (characterKey: CharacterKey) => {
    const characterClass = getCharacterClassKey(characterKey);
    if (characterClass === "runner" || !canUseCharacter(characterKey))
      return false;
    if (mode === "hardcore") return false;
    if (effectiveCharacterTestMode) return true;
    return !isVersusRun || isCharacterClassAllowed(activeMapId, characterClass);
  };
  const pacerCharacterOptions = CHARACTER_ROSTER.filter((character) =>
    canReceivePacerBaton(character.key as CharacterKey),
  );
  const brewTonic = (strength: 1 | 2 | 3) => {
    const cost = strength * 5;
    if (tonicPotion > 0 || tonicIngredients < cost) return;
    setTonicIngredients((value) => value - cost);
    setTonicPotion(strength);
    showAbilityNotice(`${strength} HP POTION BREWED · PRESS E`, 1100);
    void audioEngine.playSfx("click");
  };
  const chooseLifelineLane = (destination: number) => {
    if (
      abilityChoice?.kind !== "lifeline-lane" ||
      destination === state.current.lane
    )
      return;
    lifelineHookUsesRef.current += 1;
    completeMove(destination, Math.sign(destination - state.current.lane));
    setAbilityStateVersion((value) => value + 1);
    setAbilityChoice(null);
    setPaused(false);
    showAbilityNotice(
      `RESCUE HOOK · ${3 - lifelineHookUsesRef.current} USES LEFT`,
      1000,
    );
  };
  const choosePacerCharacter = (characterKey: CharacterKey) => {
    if (
      abilityChoice?.kind !== "pacer-character" ||
      !canReceivePacerBaton(characterKey)
    )
      return;
    setRunCharacterOverride(characterKey);
    setAbilityChoice(null);
    setPaused(false);
    setRunning(true);
    showAbilityNotice(
      `BATON PASSED · ${getCharacterDefinition(characterKey).name.toUpperCase()}`,
      1500,
    );
  };
  const chooseOraclePassive = (characterKey: CharacterKey) => {
    if (
      abilityChoice?.kind !== "oracle-passive" ||
      !abilityChoice.options.includes(characterKey)
    )
      return;
    oracleBorrowedAbilitiesRef.current.add(characterKey);
    setAbilityStateVersion((value) => value + 1);
    setAbilityChoice({ kind: "oracle-prophecy" });
    showAbilityNotice(
      `ORACLE LEARNED · ${CHARACTER_ABILITIES[characterKey].name}`,
      1400,
    );
  };
  const oracleChoiceSets: OracleProphecy[][] =
    oracleCompleted >= 20
      ? [["no-hit", "completion", "near-death"]]
      : oracleCompleted >= 5
        ? [
            ["no-hit", "completion"],
            ["no-hit", "near-death"],
            ["completion", "near-death"],
          ]
        : [["no-hit"], ["completion"], ["near-death"]];
  const chooseOracleProphecy = (prophecies: OracleProphecy[]) => {
    if (abilityChoice?.kind !== "oracle-prophecy") return;
    setOracleProphecies(prophecies);
    setAbilityChoice(null);
    setPaused(isVersusRun && versusPhase === "intermission");
    showAbilityNotice(
      `PROPHECY SET · ${prophecies.map((value) => value.replace("-", " ").toUpperCase()).join(" + ")}`,
      1400,
    );
  };
  const toggleMimicPassive = (characterKey: CharacterKey) => {
    if (
      abilityChoice?.kind !== "mimic-passives" ||
      !abilityChoice.options.includes(characterKey)
    )
      return;
    const alreadySelected = abilityChoice.selected.includes(characterKey);
    const selected = alreadySelected
      ? abilityChoice.selected.filter((key) => key !== characterKey)
      : abilityChoice.selected.length < 2
        ? [...abilityChoice.selected, characterKey]
        : abilityChoice.selected;
    setAbilityChoice({ ...abilityChoice, selected });
  };
  const confirmMimicPassives = () => {
    if (
      abilityChoice?.kind !== "mimic-passives" ||
      abilityChoice.selected.length !== 2
    )
      return;
    setMimicSelectedAbilities(abilityChoice.selected);
    setAbilityChoice(null);
    setPaused(isVersusRun && versusPhase === "intermission");
    showAbilityNotice(
      `COPYCAT · ${abilityChoice.selected
        .map((key) => CHARACTER_ABILITIES[key].name)
        .join(" + ")}`,
      1800,
    );
  };
  const toggleEchoPassive = (characterKey: CharacterKey) => {
    if (
      abilityChoice?.kind !== "echo-passives" ||
      !abilityChoice.options.includes(characterKey)
    )
      return;
    const alreadySelected = abilityChoice.selected.includes(characterKey);
    const selected = alreadySelected
      ? abilityChoice.selected.filter((key) => key !== characterKey)
      : abilityChoice.selected.length < 2
        ? [...abilityChoice.selected, characterKey]
        : abilityChoice.selected;
    setAbilityChoice({ ...abilityChoice, selected });
  };
  const confirmEchoPassives = () => {
    if (
      abilityChoice?.kind !== "echo-passives" ||
      abilityChoice.selected.length !== 2
    )
      return;
    const learned = abilityChoice.selected;
    setEchoSelectedAbilities((current) =>
      Array.from(new Set([...current, ...learned])),
    );
    const resumeWave = abilityChoice.nextWave;
    setAbilityChoice(null);
    setPaused(isVersusRun && versusPhase === "intermission");
    showAbilityNotice(
      `MIRROR SHARD · ${learned
        .map((key) => CHARACTER_ABILITIES[key].name)
        .join(" + ")} LEARNED`,
      1900,
    );
    if (!isVersusRun) announceWave(resumeWave);
  };
  const chooseScribeHazard = (hazard: Kind) => {
    if (
      abilityChoice?.kind !== "scribe-hazard" ||
      !abilityChoice.options.includes(hazard)
    )
      return;
    const nextWave = abilityChoice.nextWave;
    setScribeHazard(hazard);
    setAbilityChoice(null);
    showAbilityNotice(
      `SCRIBE · ${hazard.toUpperCase()} CAPPED AT ${getScribeHazardCap(nextWave)} THIS WAVE`,
      1600,
    );
    if (playScope === "single") {
      setPaused(false);
      announceWave(nextWave, true, undefined, undefined, undefined, hazard);
    } else {
      setPaused(versusPhase === "intermission");
    }
  };
  const toggleGambitCard = (cardId: string) => {
    setGambitSelectedCards((selected) =>
      selected.includes(cardId)
        ? selected.filter((id) => id !== cardId)
        : [...selected, cardId],
    );
  };
  const confirmGambitDiscard = async () => {
    const pendingWave = gambitPendingDrawWaveRef.current;
    const required =
      pendingWave > 0 ? Math.max(1, gambitDiscardRequiredRef.current) : 1;
    if (gambitSelectedCards.length < required) {
      showAbilityNotice(
        pendingWave > 0
          ? `COUNTING CARDS · SELECT AT LEAST ${required} CARDS`
          : "COUNTING CARDS · SELECT A CARD TO DISCARD",
        900,
      );
      return;
    }
    if (isOnlineVersus && versusMatchRef.current) {
      if (onlineGambitBusyRef.current) return;
      const matchId = versusMatchRef.current;
      onlineGambitBusyRef.current = true;
      try {
        const discarded = await supabase.rpc("discard_1v1_gambit_cards", {
          p_match_id: matchId,
          p_card_ids: gambitSelectedCards,
        });
        if (versusMatchRef.current !== matchId) return;
        if (discarded.error) {
          setVersusResult(discarded.error.message);
          return;
        }
        applyOnlineGambitPayload((discarded.data ?? {}) as OnlineGambitPayload);
        if (pendingWave > 0) {
          const drawn = await supabase.rpc("draw_1v1_gambit_wave", {
            p_match_id: matchId,
            p_wave: pendingWave,
          });
          if (versusMatchRef.current !== matchId) return;
          if (drawn.error) {
            setVersusResult(drawn.error.message);
            return;
          }
          applyOnlineGambitPayload(
            (drawn.data ?? {}) as OnlineGambitPayload,
            true,
          );
          gambitPendingDrawWaveRef.current = 0;
          gambitDiscardRequiredRef.current = 0;
        }
        setGambitSelectedCards([]);
        setGambitPanelOpen(false);
        setPaused(versusPhase === "intermission");
      } catch {
        if (versusMatchRef.current === matchId)
          setVersusResult("COUNTING CARDS DATABASE SETUP IS MISSING");
      } finally {
        onlineGambitBusyRef.current = false;
      }
      return;
    }
    let nextState = discardGambitCards(
      gambitStateRef.current,
      gambitSelectedCards,
    );
    if (pendingWave > 0) {
      const draw = drawGambitWave(nextState);
      if (!draw.ok) {
        showAbilityNotice(
          `COUNTING CARDS · DISCARD ${draw.discardRequired} MORE`,
          900,
        );
        return;
      }
      nextState = draw.state;
      const hand = evaluateGambitHand(nextState.hand);
      if (hand) applyGambitHandReward(hand, pendingWave);
      gambitPendingDrawWaveRef.current = 0;
      gambitDiscardRequiredRef.current = 0;
    }
    gambitStateRef.current = nextState;
    setGambitState(nextState);
    setGambitSelectedCards([]);
    setGambitPanelOpen(false);
    setPaused(isVersusRun && versusPhase === "intermission");
  };
  const closeGambitPanel = () => {
    if (gambitPendingDrawWaveRef.current > 0) {
      showAbilityNotice(
        `DISCARD ${Math.max(1, gambitDiscardRequiredRef.current)} CARDS BEFORE THIS WAVE CONTINUES`,
        900,
      );
      return;
    }
    setGambitPanelOpen(false);
    setGambitSelectedCards([]);
    setPaused(isVersusRun && versusPhase === "intermission");
  };
  const interactWithSpike = (itemId: number) => {
    const runtime=overhaulRef.current;
    if(runtime?.name==="Um"&&state.current.running&&!state.current.paused){
      const next=itemsSnapshotRef.current.map(item=>item.id===itemId&&["barrel","log"].includes(item.kind)&&!item.special?{...item,special:(item.kind==="barrel"?"ash-barrel":"ash-log") as "ash-barrel"|"ash-log"}:item);
      itemsSnapshotRef.current=next;setItems(next);return;
    }
    if (activeLegacyCharacter === "tank_warden") {
      setItems((current) =>
        current.map((item) =>
          item.id === itemId && item.kind === "spikes"
            ? { ...item, deactivated: true }
            : item,
        ),
      );
      showAbilityNotice("WARDEN · SPIKES DEACTIVATED", 850);
      return;
    }
    if (
      activeLegacyCharacter === "misc_tinker" &&
      !tinkerClickedSpikeIdsRef.current.has(itemId)
    ) {
      tinkerClickedSpikeIdsRef.current.add(itemId);
      tinkerInspirationRef.current += 1;
      setAbilityStateVersion((value) => value + 1);
      showAbilityNotice(`INSPIRATION · ${tinkerInspirationRef.current}/2`, 850);
    }
  };
  const abilityAction = (() => {
    if(mastered&&activeLegacyCharacter==="medic_bloom")return{label:"GROW GEM",status:masteryRuntimeRef.current.bloomAbilityUsed?"USED THIS WAVE":"FARTHEST LANE · ONCE PER WAVE",ready:!masteryRuntimeRef.current.bloomAbilityUsed};
    if(mastered&&activeLegacyCharacter==="runner_vault")return{label:"TIME VAULT",status:vaultAvailable(masteryRuntimeRef.current,wave)?"PRESS E WITHIN 0.25s BEFORE CONTACT":`${Math.max(0,(masteryRuntimeRef.current.vaultNextAt??0)-masteryRuntimeRef.current.elapsed).toFixed(1)}s RECOVERY`,ready:vaultAvailable(masteryRuntimeRef.current,wave)};
    if(mastered&&activeLegacyCharacter==="tank_guard")return{label:masteryRuntimeRef.current.guard.mode?"EXIT GUARD MODE":"ENTER GUARD MODE",status:masteryRuntimeRef.current.guard.mode?"TANK BLUE · NO PASSIVE REDUCTION":"35% LESS DAMAGE · TYPE MEMORY",ready:true};
    if (
      activeLegacyCharacter === "runner_zenith" &&
      wave >= 15 &&
      !timeStopUsedRef.current
    )
      return {
        label: "TIME STOP",
        status: "READY · ONCE PER RUN",
        ready: true,
      };
    if (activeLegacyCharacter === "runner_blitz")
      return {
        label: "VOLT CLEAVE",
        status:
          blitzCooldownRemainingRef.current > 0
            ? `${Math.ceil(blitzCooldownRemainingRef.current / 1000)}s COOLDOWN`
            : "READY · CLEARS FIRST NON-ROCK",
        ready: blitzCooldownRemainingRef.current <= 0,
      };
    if (hasCharacterAbility("runner_dash"))
      return {
        label: "JET DASH",
        status:
          dashCooldownRemainingRef.current > 0
            ? `${Math.ceil(dashCooldownRemainingRef.current / 1000)}s COOLDOWN`
            : "READY · BURST + SHIELD",
        ready: dashCooldownRemainingRef.current <= 0,
      };
    if (activeLegacyCharacter === "trickster_gambit")
      return {
        label: "COUNTING CARDS",
        status: `${gambitState.hand.length}/10 CARDS · OPEN HAND`,
        ready: true,
      };
    if (activeLegacyCharacter === "misc_mimic")
      return {
        label: "COPY PASSIVES",
        status:
          mimicSelectedAbilities.length === 2
            ? "READY · CHANGE YOUR TWO PASSIVES"
            : "READY · CHOOSE TWO PASSIVES",
        ready: true,
      };
    if (activeLegacyCharacter === "trickster_echo") {
      const currentQuest = echoQuestState.currentQuest;
      return {
        label: echoKnowingState.awakened ? "MIRROR REALM" : "THE MIRROR",
        status: currentQuest
          ? `${ECHO_QUESTS[currentQuest].label} · ${ECHO_QUESTS[currentQuest].requirementLabel}`
          : echoKnowingState.chargingSinceMs !== null
            ? `HOLD E · ${Math.floor(echoChargePercent)}% AWAKENED`
            : echoKnowingState.awakened
              ? echoKnowingState.realmUntilMs > Date.now()
                ? `${Math.max(0, (echoKnowingState.realmUntilMs - Date.now()) / 1000).toFixed(1)}s ACTIVE · HITS HEAL 0.5 HP`
                : "READY · OPEN FOR 10 SECONDS"
              : `${echoQuestState.mirrorShards} SHARDS · HOLD E FOR 10 SECONDS`,
        ready: true,
      };
    }
    if (activeLegacyCharacter === "trickster_hex") {
      const benefits = getHexDamnationBenefits(hexState.damnation);
      return {
        label: hexState.godMode
          ? "VOID THRONE"
          : wave % 2 === 0 && hexState.voidUsedWave !== wave
            ? "ENTER THE VOID"
            : "SOULS OF THE DEAD",
        status: hexState.godMode
          ? hexState.throneUsedWave === wave
            ? "USED THIS WAVE"
            : "RETREAT 3s · RETURN INVINCIBLE 10s"
          : wave % 2 === 0 && hexState.voidUsedWave !== wave
            ? "READY · WAVE CLOCK PAUSES FOR 15s"
            : benefits.soulsUnlocked && hexState.soulsRemaining === 0
              ? "READY · COSTS 15 DAMNATION · BLOCKS 3 HITS"
              : `${hexState.damnation} DAMNATION · VOID OPENS ON EVEN WAVES`,
        ready: hexState.godMode
          ? hexState.throneUsedWave !== wave
          : (wave % 2 === 0 && hexState.voidUsedWave !== wave) ||
            (benefits.soulsUnlocked && hexState.soulsRemaining === 0),
      };
    }
    if (activeLegacyCharacter === "runner_comet")
      return {
        label:
          isVersusRun &&
          versusPhase === "intermission" &&
          versusIntermissionReady
            ? "COMET DEFENSE"
            : "HEATFEAST",
        status:
          isVersusRun &&
          versusPhase === "intermission" &&
          versusIntermissionReady
            ? "REMOVE NATURAL HAZARDS FROM NEXT WAVE"
            : `${Math.floor(heatfeastState.stored)} STORED · ${Math.floor(heatfeastState.consumed)} CONSUMED · R TO CONSUME`,
        ready: true,
      };
    if (activeLegacyCharacter === "misc_muse")
      return {
        label: museChallengeUsedRef.current ? "MUSE MIX" : "RHYTHM BREAK",
        status: !museChallengeUsedRef.current
          ? `READY · ${MUSE_RHYTHM_DURATION_MS / 1000} SECOND / ${MUSE_RHYTHM_MAX_HITS} HIT CHALLENGE`
          : !museReward?.unlocksMuseMix
            ? "CHALLENGE COMPLETE"
            : museMixUntilRef.current > Date.now()
              ? `${Math.ceil((museMixUntilRef.current - Date.now()) / 1000)}s ACTIVE`
              : museMixCooldownUntilRef.current > Date.now()
                ? `${Math.ceil((museMixCooldownUntilRef.current - Date.now()) / 1000)}s COOLDOWN`
                : "READY · 30 SECOND MUSE MIX",
        ready:
          !museChallengeUsedRef.current ||
          Boolean(
            museReward?.unlocksMuseMix &&
            museMixUntilRef.current <= Date.now() &&
            museMixCooldownUntilRef.current <= Date.now(),
          ),
      };
    if (activeLegacyCharacter === "tank_hammer")
      return {
        label: "HAMMER",
        status:
          hammerCooldownUntilRef.current > Date.now()
            ? `${Math.ceil((hammerCooldownUntilRef.current - Date.now()) / 1000)}s COOLDOWN`
            : "READY · CLEARS CURRENT + NEIGHBOR LANES",
        ready: hammerCooldownUntilRef.current <= Date.now(),
      };
    if (activeLegacyCharacter === "tank_anchor")
      return {
        label: "GROUND HOOK",
        status:
          anchorGuardUntilRef.current > Date.now()
            ? "ACTIVE · LANE LOCKED · DAMAGE -75%"
            : "READY · 5 SECOND GUARD",
        ready: anchorGuardUntilRef.current <= Date.now(),
      };
    if (activeLegacyCharacter === "tank_sentinel")
      return {
        label: "STEEL SPEAR",
        status:
          sentinelActionWaveRef.current === wave
            ? "USED THIS WAVE"
            : "BARRELS -75% SPEED · 15s",
        ready: sentinelActionWaveRef.current !== wave,
      };
    if (activeLegacyCharacter === "trickster_smoke")
      return {
        label: "SMOKE BOMB",
        status:
          masteryRuntimeRef.current.smokeCooldownUntil>masteryRuntimeRef.current.elapsed
            ? `${Math.ceil(masteryRuntimeRef.current.smokeCooldownUntil-masteryRuntimeRef.current.elapsed)}s COOLDOWN`
            : mastered?`${masteryRuntimeRef.current.smokeBombs}/3 BOMBS · ${isVersusRun?"TAP TELEPORT / HOLD TO THROW":"TELEPORT TO SAFETY"}`:isVersusRun?"TAP TELEPORT · HOLD 3s MILD THROW":"TELEPORT TO A SAFE LANE",
        ready: masteryRuntimeRef.current.smokeCooldownUntil<=masteryRuntimeRef.current.elapsed&&(!mastered||masteryRuntimeRef.current.smokeBombs>0),
      };
    if (activeLegacyCharacter === "trickster_rogue")
      return {
        label: "SHADOW METER",
        status: `${rogueGrazeMeterRef.current} GRAZES · 2 / 5 / 10`,
        ready: rogueGrazeMeterRef.current >= 2,
      };
    if (activeLegacyCharacter === "trickster_flicker")
      return {
        label: "FLICKER",
        status:
          flickerUsedWaveRef.current === wave
            ? "USED THIS WAVE"
            : "TRANSFORM EACH LANE'S CLOSEST HAZARD",
        ready: flickerUsedWaveRef.current !== wave,
      };
    if (activeLegacyCharacter === "runner_flare")
      return {
        label: "SIGNAL FLARE",
        status:
          flareCooldownUntilRef.current > Date.now()
            ? `${Math.ceil((flareCooldownUntilRef.current - Date.now()) / 1000)}s COOLDOWN`
            : "BURN THIS LANE FOR 15s",
        ready: flareCooldownUntilRef.current <= Date.now(),
      };
    if (activeLegacyCharacter === "trickster_phantom" && phantomLord)
      return {
        label: "EVISCERATE",
        status: "ERASE ALL PROJECTILES ON SCREEN",
        ready: true,
      };
    if (activeLegacyCharacter === "medic_vial")
      return {
        label: "SWITCH ALLEGIANCE",
        status: isVersusRun
          ? vialUsedRef.current
            ? "USED THIS 1V1"
            : "REVERSE EFFECTS FOR 30s · ONCE THIS 1V1"
          : vialCooldownUntilRef.current > Date.now()
            ? `${Math.ceil((vialCooldownUntilRef.current - Date.now()) / 1000)}s COOLDOWN`
            : "REVERSE EFFECTS FOR 30s · 120s COOLDOWN",
        ready: isVersusRun
          ? !vialUsedRef.current
          : vialCooldownUntilRef.current <= Date.now(),
      };
    if (activeLegacyCharacter === "trickster_mirage")
      return {
        label: "MIRAGE INVASION",
        status:
          mirageInvasion && !mirageInvasion.finished
            ? `${Math.max(0, (mirageInvasion.endsAtMs - Date.now()) / 1000).toFixed(1)}s · MATCH RIVAL LANE ${versusOpponentLane + 1}`
            : !isVersusRun
              ? "1V1 ONLY"
              : mirageUsedWaveRef.current === wave
                ? "USED THIS WAVE"
                : "5s INVASION · MATCH LANES TO DEAL 1 HP EVERY 0.5s",
        ready:
          isVersusRun && !mirageInvasion && mirageUsedWaveRef.current !== wave,
      };
    if (activeLegacyCharacter === "runner_scout")
      return {
        label: "QUICKSTEP INPUT",
        status:
          scoutInputWindowUntilRef.current > Date.now()
            ? "PRESS AGAIN NOW"
            : scoutCooldownUntilRef.current > Date.now()
              ? `${Math.ceil((scoutCooldownUntilRef.current - Date.now()) / 1000)}s COOLDOWN`
              : "READY · ARM SNOWFLAKE HEAL",
        ready:
          scoutInputWindowUntilRef.current > Date.now() ||
          scoutCooldownUntilRef.current <= Date.now(),
      };
    if (activeLegacyCharacter === "tank_drag")
      return {
        label: "CHAIN ANCHOR",
        status:
          dragChainRef.current?.wave === wave
            ? "RETURN TO SAVED LANE"
            : dragUsedWaveRef.current === wave
              ? "USED THIS WAVE"
              : "SET RETURN POINT · ONCE THIS WAVE",
        ready:
          dragChainRef.current?.wave === wave ||
          dragUsedWaveRef.current !== wave,
      };
    if (activeLegacyCharacter === "misc_broker")
      return {
        label: "CLAIM COIN FUND",
        status: isOnlineVersus
          ? "ONLINE COINS SETTLE DIRECTLY · SERVER VERIFIED"
          : brokerFundsRef.current.coins > 0
            ? `${brokerFundsRef.current.coins.toFixed(2)} ATTACK COINS READY`
            : "COIN FUND EMPTY",
        ready: !isOnlineVersus && brokerFundsRef.current.coins > 0,
      };
    if (activeLegacyCharacter === "misc_tinker")
      return {
        label: "HANDMADE SPIKE",
        status: `${tinkerInspirationRef.current}/2 INSPIRATION`,
        ready: tinkerInspirationRef.current >= 2,
      };
    if (activeLegacyCharacter === "runner_ranger")
      return {
        label: "PICKUP ZIP",
        status:
          rangerCooldownUntilRef.current > Date.now()
            ? `${Math.ceil((rangerCooldownUntilRef.current - Date.now()) / 1000)}s COOLDOWN`
            : "ZIP TO THE NEAREST PICKUP",
        ready: rangerCooldownUntilRef.current <= Date.now(),
      };
    if (activeLegacyCharacter === "misc_lantern")
      return {
        label: "FLASH OF LIGHT",
        status:
          lanternCooldownUntilRef.current > Date.now()
            ? `${Math.ceil((lanternCooldownUntilRef.current - Date.now()) / 1000)}s COOLDOWN`
            : "FREEZE ALL HAZARDS · 2s",
        ready: lanternCooldownUntilRef.current <= Date.now(),
      };
    if (activeLegacyCharacter === "misc_weaver")
      return {
        label: "WEAVE JACKET",
        status: weaverJacketRef.current
          ? "JACKET ACTIVE"
          : `${weaverSnowflakeCountRef.current}/5 SNOWFLAKES`,
        ready: !weaverJacketRef.current && weaverSnowflakeCountRef.current >= 5,
      };
    if (activeLegacyCharacter === "misc_catalyst")
      return {
        label: "FLUX PULL",
        status: "COLLECT EVERY PICKUP ON SCREEN",
        ready: true,
      };
    if (activeLegacyCharacter === "misc_harvester") {
      const highest = Math.max(...Object.values(harvesterCountsRef.current));
      return {
        label: "HARVEST",
        status: `${highest}/10 CHARGE${harvesterCooldownUntilRef.current > Date.now() ? " · COOLDOWN" : ""}`,
        ready: highest >= 10 && harvesterCooldownUntilRef.current <= Date.now(),
      };
    }
    if (hasCharacterAbility("medic_lifeline"))
      return {
        label: "RESCUE HOOK",
        status: `${Math.max(0, 3 - lifelineHookUsesRef.current)} USES LEFT`,
        ready: lifelineHookUsesRef.current < 3,
      };
    if (hasCharacterAbility("medic_reserve"))
      return {
        label: "RESERVE DOSE",
        status: reserveHealStoredRef.current
          ? "READY · +0.5 HP"
          : "NO DOSE STORED",
        ready: reserveHealStoredRef.current,
      };
    if (hasCharacterAbility("medic_tonic"))
      return {
        label: "DRINK POTION",
        status:
          tonicPotion > 0 ? `READY · +${tonicPotion} HP` : "BREW FROM THE MENU",
        ready: tonicPotion > 0,
      };
    if (hasCharacterAbility("medic_sprout"))
      return {
        label: "SEED WARD",
        status:
          sproutSeedWaveRef.current === wave
            ? "PLANTED THIS WAVE"
            : "READY · CHOOSES NEAREST",
        ready: sproutSeedWaveRef.current !== wave,
      };
    return null;
  })();
  const activeGambitEffects = getActiveGambitEffects(
    isVersusRun && versusPhase === "intermission"
      ? Math.max(1, wave - 1)
      : wave,
    hearts,
  );
  const atlasTimerRemaining = Math.max(
    0,
    atlasLaneLimitRef.current - atlasLaneElapsedRef.current,
  );
  const newExtractResults = extractResults
    .filter((item) => item.is_new)
    .sort(
      (left, right) =>
        RARITY_ORDER[left.rarity] - RARITY_ORDER[right.rarity] ||
        (left.pull_number ?? 0) - (right.pull_number ?? 0),
    );
  useEffect(() => {
    if (
      !shopOpen ||
      (extractAnimation === "idle" && extractResults.length === 0)
    )
      return;
    const frame = window.requestAnimationFrame(() => {
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      extractFeedbackRef.current?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "nearest",
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [extractAnimation, extractResults.length, shopOpen]);
  if (!authReady)
    return (
      <main className="auth-shell">
        <div className="auth-card loading">Loading Skyway Sprint…</div>
      </main>
    );
  if (!recoveryToken && userEmail && playerAccessChecking)
    return (
      <main className="auth-shell">
        <div className="auth-card loading">Verifying account and device…</div>
      </main>
    );
  if (!recoveryToken && (userEmail || guest) && playerAccessError)
    return (
      <main className="auth-shell">
        <section className="auth-card ban-card access-error-card">
          <div className="auth-logo">?</div>
          <p>ACCESS CHECK</p>
          <h1>COULD NOT VERIFY</h1>
          <span className="account-error" role="alert">
            {playerAccessError}
          </span>
          <div className="access-error-actions">
            <button
              onClick={() => {
                if (userEmail) {
                  // Rebuild cookie session -> JWT -> server check -> device
                  // access. Repeating the last RPC cannot repair a missing JWT.
                  setAuthReady(false);
                  setAuthSessionRefresh((value) => value + 1);
                } else void refreshGuestDeviceAccess();
              }}
            >
              TRY AGAIN
            </button>
            <button onClick={() => void signOut()}>SIGN OUT</button>
          </div>
        </section>
      </main>
    );
  if (!recoveryToken && userEmail && !playerAccess)
    return (
      <main className="auth-shell">
        <div className="auth-card loading">Verifying account and device…</div>
      </main>
    );
  if (
    !recoveryToken &&
    playerAccess &&
    (playerAccess.account_banned || playerAccess.device_banned)
  ) {
    const blockingBans = (playerAccess.active_bans ?? []).filter(
      (ban) => ban.scope === "account" || ban.scope === "device",
    );
    return (
      <main className="auth-shell">
        <section className="auth-card ban-card">
          <div className="auth-logo">!</div>
          <p>ACCESS RESTRICTED</p>
          <h1>PLAYER BANNED</h1>
          <span>
            {playerAccess.account_banned
              ? "This account is banned from Skyway Sprint."
              : "This browser device is banned from Skyway Sprint."}
          </span>
          {blockingBans.map((ban) => (
            <article key={ban.id}>
              <b>{ban.scope.toUpperCase()} BAN</b>
              <small>
                {ban.expires_at
                  ? `ENDS ${new Date(ban.expires_at).toLocaleString()}`
                  : "PERMANENT"}
              </small>
              {ban.reason && <p>{ban.reason}</p>}
            </article>
          ))}
          {userEmail && (
            <section className="ban-appeal-panel">
              <h2>APPEAL THIS BAN</h2>
              {myBanAppeal?.appeal?.status === "pending" ? (
                <div className="appeal-pending" role="status">
                  <b>APPEAL PENDING</b>
                  <span>
                    Sent{" "}
                    {new Date(myBanAppeal.appeal.created_at).toLocaleString()}
                  </span>
                  <p>{myBanAppeal.appeal.player_note}</p>
                </div>
              ) : myBanAppeal && !myBanAppeal.can_appeal ? (
                <div className="appeal-denied" role="status">
                  <b>
                    APPEAL {myBanAppeal.appeal?.status?.toUpperCase() ?? "SENT"}
                  </b>
                  {myBanAppeal.appeal?.admin_note && (
                    <p>{myBanAppeal.appeal.admin_note}</p>
                  )}
                </div>
              ) : (
                <form onSubmit={submitBanAppeal}>
                  <label>
                    YOUR NOTE
                    <textarea
                      value={appealNote}
                      onChange={(event) => setAppealNote(event.target.value)}
                      minLength={10}
                      maxLength={1500}
                      placeholder="Explain why this ban should be reviewed…"
                      required
                    />
                  </label>
                  <small>{appealNote.length}/1500</small>
                  <button disabled={appealBusy}>
                    {appealBusy ? "SENDING…" : "SUBMIT APPEAL"}
                  </button>
                </form>
              )}
              {appealStatus && (
                <div className="report-status" role="status">
                  {appealStatus}
                </div>
              )}
            </section>
          )}
          <button
            onClick={() => {
              if (userEmail) void signOut();
              else {
                setAuthPanelOpen(true);
                setPlayerAccess(null);
                setPlayerAccessError("");
                setAuthMessage("");
              }
            }}
          >
            {userEmail ? "SIGN OUT" : "BACK TO SIGN IN"}
          </button>
        </section>
      </main>
    );
  }
  if (!recoveryToken && !userEmail && !guest && !authPanelOpen)
    return (
      <main className="auth-shell">
        <section className="auth-card loading">
          <p>Checking this browser profile…</p>
          <button onClick={() => setAuthPanelOpen(true)}>SIGN IN</button>
        </section>
      </main>
    );
  if (recoveryToken || (!userEmail && authPanelOpen))
    return (
      <main className="auth-shell">
        <section className="auth-card">
          <div className="auth-logo">S</div>
          <p>FIVE LANES. NO BRAKES.</p>
          <h1>
            {recoveryToken
              ? "RESET PASSWORD"
              : authMode === "signin"
                ? "WELCOME BACK"
                : "JOIN THE RUN"}
          </h1>
          {recoveryToken ? (
            <form onSubmit={completePasswordReset} autoComplete="on">
              <label>
                New Password
                <input
                  id="recovery-password"
                  name="recovery-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  minLength={8}
                  required
                  autoComplete="new-password"
                />
              </label>
              <label>
                Confirm New Password
                <input
                  id="recovery-confirm-password"
                  name="recovery-confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Enter the same password again"
                  minLength={8}
                  required
                  autoComplete="new-password"
                />
              </label>
              {authMessage && (
                <div className="auth-message" data-tone={accountNoticeTone(authMessage)} role={accountNoticeTone(authMessage) === "error" ? "alert" : "status"}>
                  {authMessage}
                </div>
              )}
              <button disabled={authBusy}>
                {authBusy ? "PLEASE WAIT…" : "SAVE NEW PASSWORD →"}
              </button>
            </form>
          ) : (
            <>
              {(isPixelPulseAvailable || isPixelPulseReturnAvailable) && (
                <>
                  <button
                    className="pixel-auth-button"
                    type="button"
                    disabled={authBusy}
                    onClick={() => {
                      setAuthBusy(true);
                      setAuthMessage("Opening Pixel Pulse…");
                      void continueWithPixelPulse().catch((error) => {
                        setAuthBusy(false);
                        setAuthMessage(error.message);
                      });
                    }}
                  >
                    CONTINUE WITH PIXEL PULSE
                  </button>
                  {isPixelPulseAvailable && (
                    <a className="pixel-link-note" href="/connect/pixel-pulse?mode=link">
                      Already have both accounts? Link account (highly recommended)
                    </a>
                  )}
                  <small className="pixel-link-note">
                    {isPixelPulseAvailable
                      ? "Already linked? Your Pixel Pulse sign-in is remembered. Your first connection asks for your current Pixel Pulse password on Pixel Pulse."
                      : "For accounts already linked to Pixel Pulse. New connections are not enabled yet; use Skyway sign-in below."}
                  </small>
                  {authMessage && <div className="auth-message" data-tone={accountNoticeTone(authMessage)} role={accountNoticeTone(authMessage) === "error" ? "alert" : "status"}>{authMessage}</div>}
                </>
              )}
              <details
                className={`native-auth-options${isPixelPulseAvailable ? " native-auth-options-optional" : ""}`}
                open={isPixelPulseAvailable ? undefined : true}
              >
                <summary>EXISTING SKYWAY SIGN-IN &amp; RECOVERY</summary>
              <form onSubmit={submitAuth} autoComplete="on">
                <label>
                  Email
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="runner@example.com"
                    required
                    autoComplete="email"
                  />
                </label>
                <label>
                  Password
                  <input
                    id="login-password"
                    name="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    minLength={8}
                    required
                    autoComplete={
                      authMode === "signin"
                        ? "current-password"
                        : "new-password"
                    }
                  />
                </label>
                {authMode === "signup" && (
                  <label>
                    Confirm Password
                    <input
                      id="confirm-password"
                      name="confirm-password"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Enter the same password again"
                      minLength={8}
                      required
                      autoComplete="new-password"
                    />
                  </label>
                )}
                {authMessage && !isPixelPulseAvailable && !isPixelPulseReturnAvailable && (
                  <div className="auth-message" data-tone={accountNoticeTone(authMessage)} role={accountNoticeTone(authMessage) === "error" ? "alert" : "status"}>
                    {authMessage}
                  </div>
                )}
                <button disabled={authBusy}>
                  {authBusy
                    ? "PLEASE WAIT…"
                    : authMode === "signin"
                      ? "SIGN IN →"
                      : "CREATE ACCOUNT →"}
                </button>
              </form>
              {authMode === "signin" && (
                <button
                  type="button"
                  className="forgot-button"
                  disabled={passwordResetBusy}
                  onClick={() => sendPasswordReset(email, setAuthMessage)}
                >
                  {passwordResetBusy
                    ? "Sending…"
                    : "Forgot password?"}
                </button>
              )}
              {authMode === "signin" && (
                <>
                  <div className="guest-divider auth-provider-divider">
                    <span>OR</span>
                  </div>
                  <button
                    type="button"
                    className="google-auth-button"
                    disabled={authBusy || passwordResetBusy}
                    onClick={() => void signInWithGoogle()}
                  >
                    CONTINUE WITH GOOGLE
                  </button>
                </>
              )}
              <button
                className="auth-switch"
                onClick={() => {
                  setAuthMode((v) => (v === "signin" ? "signup" : "signin"));
                  setAuthMessage("");
                }}
              >
                {authMode === "signin"
                  ? "New runner? Create an account"
                  : "Already registered? Sign in"}
              </button>
              </details>
            </>
          )}
          {!recoveryToken && (
            <>
              <div className="guest-divider">
                <span>OR</span>
              </div>
              <button className="guest-button" disabled={authBusy} onClick={playGuest}>
                {guest ? "BACK TO LOBBY" : "PLAY AS GUEST"}
              </button>
              {!guest && <small className="guest-note">Guest gems disappear after every run.</small>}
            </>
          )}
        </section>
      </main>
    );
  const renderedKatanaState = pitchKatanaRef.current;
  const katanaCooldownSeconds = Math.max(
    0,
    (renderedKatanaState.cooldownUntilMs - (weaponClock || Date.now())) / 1000,
  );
  const katanaActive = renderedKatanaState.activeUntilMs > Date.now();
  const waitingForVersusResult =
    isOnlineVersus && versusSelfEliminated && versusPhase !== "finished";
  return (
    <main
      className={`game-shell mode-${mode} ${flash}${adminTestModeActive || runIsTestMode ? " admin-test-mode" : ""}`}
    >
      {phoenixClip&&running?<div className="phoenix-song-panel"><OverhaulSongPlayer clip={PHOENIX_CLIP} volume={musicVolume} onComplete={()=>{setPhoenixClip(false);if(state.current.running)void audioEngine.start(soundtrack);}}/><button onClick={()=>{setPhoenixClip(false);if(state.current.running)void audioEngine.start(soundtrack);}}>RETURN TO GAME MUSIC</button></div>:null}
      {overhaulChallenge?<OverhaulChallengePanel key={`${overhaulChallenge.runtime.originalKey}:${overhaulChallenge.id}`} kind={overhaulChallenge.kind} blocked={!!overhaulChallenge.runtime.interference} data={overhaulChallenge.data} choices={overhaulChallenge.runtime.choiceCharacters(overhaulChallenge.kind)} online={overhaulChallenge.runtime.online} onResolve={(kind,value)=>resolveOverhaulChallenge(overhaulChallenge.runtime,kind,value,overhaulChallenge.id)}/>:null}
      <div className={`game-layout view-${mainView}`}>
        <section className={`mode-actions${!socialAvailable ? " endless-only" : ""}`} aria-label="Game modes">
          <button
            id="mode-endless-button"
            className={`mode-endless${mainView === "endless" ? " active" : ""}`}
            aria-pressed={mainView === "endless"}
            aria-controls="main-game-panel"
            aria-label={
              isBotPractice
                ? "Switch to Endless and end bot practice"
                : isOnlineVersus
                  ? "Switch to Endless and leave the current 1v1 match"
                  : "Switch to Endless"
            }
            disabled={versusLeaving}
            onClick={() => void switchMainView("endless")}
          >
            <span>∞</span>
            <span>
              <b>ENDLESS</b>
              <small>
                {isBotPractice
                  ? "END PRACTICE"
                  : isOnlineVersus
                    ? "LEAVE MATCH · FORFEIT"
                    : "SOLO · CHASE YOUR BEST"}
              </small>
            </span>
          </button>
          {socialAvailable && <button
            id="mode-versus-button"
            className={`mode-versus${mainView === "versus" ? " active" : ""}`}
            aria-pressed={mainView === "versus"}
            aria-controls="main-game-panel"
            disabled={versusLeaving}
            onClick={() => void switchMainView("versus")}
          >
            <span>⚔</span>
            <span>
              <b>1V1</b>
              <small>REALTIME · OUTLAST A RIVAL</small>
            </span>
          </button>}
          {advancedAvailable && <button
            className={`mode-photon${mainView === "photon" ? " active" : ""}`}
            aria-pressed={mainView === "photon"}
            disabled={versusLeaving}
            onClick={() => void switchMainView("photon")}
          >
            <span>✦</span>
            <span>
              <b>PHOTON FURY</b>
              <small>LASERDROME · REFLECT & SURVIVE</small>
            </span>
          </button>}
          {advancedAvailable && <button
            className={mainView === "modes" ? "active" : ""}
            aria-pressed={mainView === "modes"}
            disabled={versusLeaving}
            onClick={() => void switchMainView("modes")}
          >
            <span>⚄</span>
            <span>
              <b>GAME MODES</b>
              <small>DAILY ROTATION</small>
            </span>
          </button>}
          {socialAvailable && <button className={mainView === "quests" ? "active" : ""} aria-pressed={mainView === "quests"} disabled={versusLeaving} onClick={()=>void switchMainView("quests")}><span>✓</span><span><b>QUESTS</b><small>CHARACTER MASTERY & TRIALS</small></span></button>}
        </section>
        {(mainView === "endless" || mainView === "progress") && (
          <nav className="game-actions lobby-actions" aria-label="Player menus">
            <button
              id="unlocks-tab"
              className="action-progress"
              type="button"
              aria-pressed={mainView === "progress"}
              aria-controls={mainView === "progress" ? "unlocks-panel" : undefined}
              disabled={running || isVersusRun || !!activeTrial || versusLeaving}
              onClick={() => void switchMainView("progress")}
            >
              <span aria-hidden="true">↗</span>
              <b>UNLOCKS</b>
            </button>
            <button
              className="action-leaderboard"
              disabled={isVersusRun}
              onClick={() => {
                void loadLeaderboard();
                setPauseMenuOpen(false);
                setPaused(true);
              }}
            >
              <span className="trophy-icon">🏆</span>
              <b>LEADERBOARD</b>
            </button>
            <button
              className="action-shop"
              disabled={isVersusRun}
              onClick={() => {
                cancelPendingProgressionStart();
                setShopOpen(true);
                setPauseMenuOpen(false);
                setPaused(true);
                setShopStatus("");
                setExtractResults([]);
                void loadCollection();
              }}
            >
              <span className="cart-icon">
                <i />
                <i />
                <i />
              </span>
              <b>SHOP</b>
            </button>
            <button
              className="action-inventory"
              disabled={isVersusRun}
              onClick={() => {
                cancelPendingProgressionStart();
                setInventoryOpen(true);
                setPauseMenuOpen(false);
                setPaused(true);
                setInventoryStatus("");
                setInventoryCharacter({
                  classKey: (activeClass in CLASS_CHARACTERS
                    ? activeClass
                    : "runner") as keyof typeof CLASS_CHARACTERS,
                  characterKey: activeCharacter,
                });
                void loadCollection();
              }}
            >
              <span className="inventory-icon" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <b>INVENTORY</b>
            </button>
            <button
              className="action-updates"
              onClick={() => {
                cancelPendingProgressionStart();
                setUpdateLogOpen(true);
                setPauseMenuOpen(false);
                setPaused(true);
              }}
            >
              <span aria-hidden="true">▤</span>
              <b>UPDATES</b>
            </button>
            {!isVersusRun && (
              <button
                className="action-settings"
                disabled={guest && running}
                onClick={() => {
                  if (guest) {
                    setAuthPanelOpen(true);
                    return;
                  }
                  cancelPendingProgressionStart();
                  setSettingsOpen(true);
                  setPauseMenuOpen(false);
                  setPaused(true);
                }}
              >
                <span aria-hidden="true">⚙</span>
                <b>{guest ? "SIGN IN" : "SETTINGS"}</b>
              </button>
            )}
            {isAdmin && !guest && !isVersusRun && (
              <button className="action-admin" onClick={loadReports}>
                <span>★</span>
                <b>ADMIN</b>
              </button>
            )}
          </nav>
        )}
        {mainView === "progress" ? (
          <ProgressPanel
            savedSeconds={gameplaySeconds}
            level={playerProgression.level}
            xp={playerProgression.xp}
            requiredXp={playerProgression.xp_required}
            guest={guest}
            onSignIn={() => setAuthPanelOpen(true)}
          />
        ) : activeTrial ? <MasteryTrialGame character={activeTrial} replay={masteries.trialReplay} onEvent={recordMastery} onFinish={masteries.finish} serverFailed={masteries.trialFailed} onExit={()=>void endMasterySession().then(ok=>{if(ok){setActiveTrial(null);setMainView("quests");}})} /> : mainView === "quests" ? <QuestHub state={masteries.account} owned={ownedCharacterKeys} busy={masteries.busy||running||isVersusRun||!!activeTrial} syncStatus={masteries.syncStatus} error={masteries.error} onPurchase={key=>void masteries.purchase(key)} onTrial={key=>setTrialRequest(key)} onToggle={(key,on)=>void masteries.toggle(key,"mastery",on)} onRetry={()=>void masteries.flush()}/> : mainView === "photon" ? (
          <PhotonFury
            stardust={stardust}
            key={userIdRef.current ?? "guest"}
            userId={guest ? null : userIdRef.current}
            level={playerProgression.level}
            gems={gems}
            accessUnlocked={advancedAvailable}
            testMode={adminTestModeActive}
            soundtrack={soundtrack}
            onStardust={setStardust}
            onUnlocked={(ownerId) => void refreshProgression(ownerId)}
            onGems={(value) => {
              gemsRef.current = value;
              setGems(value);
            }}
          />
        ) : (
          <section
            id="main-game-panel"
            className={`game-card${(mainView === "versus" || mainView === "modes") && playScope === "single" ? " versus-hub-card" : ""}`}
            aria-label={
              (mainView === "versus" || mainView === "modes") &&
              playScope === "single"
                ? "Skyway Sprint 1v1 hub"
                : "Skyway Sprint runner game"
            }
            aria-labelledby={
              (mainView === "versus" || mainView === "modes") &&
              playScope === "single"
                ? "versus-hub-title"
                : undefined
            }
          >
            {matchSetup && playScope === "versus" ? (
              <MatchSetupPanel
                mode={versusMode}
                setup={matchSetup}
                onMap={key=>void submitMatchChoice("cartographer",key)}
                now={weaponClock || Date.now()}
                map={{
                  key: versusMap,
                  ...MAP_GUIDES[versusMap],
                  rules: [
                    ...MAP_GUIDES[versusMap].rules,
                    ...(versusMap === "ruins"
                      ? [
                          `This match bans: ${ruinsBannedCharacters.map((k) => CHARACTER_ROSTER.find((c) => c.key === k)?.name ?? k).join(", ")}.`,
                        ]
                      : []),
                  ],
                }}
                arenas={MAP_IDS.map((key) => ({ key, ...MAP_GUIDES[key] }))}
                characters={CHARACTER_ROSTER.filter(
                  (c) =>
                    canBrowseCharacter(c.key) &&
                    isCharacterOwned(unlocks, c.key) &&
                    isCharacterClassAllowed(
                      versusMap,
                      getCharacterClassKey(c.key),
                    ) &&
                    isDuelCharacterAllowed(versusMode,{...c,classKey:getCharacterClassKey(c.key)}) &&
                    !ruinsBannedCharacters.includes(c.key),
                ).map((c) => ({
                  key: c.key,
                  name: c.name,
                  rarity: c.rarity,
                  classKey: getCharacterClassKey(c.key),
                  description: CHARACTER_ABILITIES[c.key].description,
                }))}
                selfName={username || "YOU"}
                rivalName={versusOpponent}
                selfCharacter={getCharacterDefinition(versusCharacter).name}
                rivalCharacter={
                  getCharacterDefinition(
                    versusOpponentCharacter ?? "runner_ace",
                  ).name
                }
                selected={versusCharacter}
                busy={characterPickBusy || versusLeaving}
                status={versusResult}
                onBan={(key) => void submitMatchChoice("ban", key)}
                onPick={(key) => void submitMatchChoice("character", key)}
                onLeave={backToMenu}
              />
            ) : (mainView === "versus" || mainView === "modes") &&
              playScope === "single" ? (
              <DuelHub
                special={mainView === "modes"}
                mode={versusMode}
                activeMode={rotatingMode}
                nextRotation={rotationAt}
                guest={guest}
                rankedUnlocked={rankedAvailable}
                casualUnlocked={socialAvailable}
                rotatingUnlocked={advancedAvailable}
                showUnlimited={advancedAvailable}
                unlimitedUnlocked={advancedAvailable && playerProgression.unlimited_unlocked}
                requirements={unlimitedRequirements(CHARACTER_ROSTER.map(c=>({...c,classKey:getCharacterClassKey(c.key)})),ownedCharacterKeys,playerProgression.level,playerProgression.ranked_unlocked,!!playerProgression.photon_unlocked)}
                busy={versusLeaving || rankedUnlockBusy}
                searching={versusPhase === "searching"}
                status={versusResult}
                arenas={MAP_IDS.map((key) => ({ key, ...MAP_GUIDES[key] }))}
                attacks={VERSUS_ATTACKS}
                leaders={versusLeaders}
                leadersError={versusLeadersError}
                leadersLoading={versusLeadersLoading}
                onMode={(value) => {
                  setVersusMode(value);
                  setVersusResult("");
                  if (value === "ranked") void loadVersusLeaderboard();
                }}
                onFind={() => void findVersusMatch()}
                onCancel={() => void cancelVersus()}
                onRefresh={() => void loadVersusLeaderboard()}
                onUpdates={() => setUpdateLogOpen(true)}
              />
            ) : (
              <>
                <header className="topbar">
                  <div className="brand">
                    <span>S</span>
                    <div>
                      <b>SKYWAY</b>
                      <small>SPRINT</small>
                    </div>
                  </div>
                  <div className="stats">
                    <div>
                      <small>SCORE</small>
                      <strong>{score.toString().padStart(6, "0")}</strong>
                    </div>
                    <div className="high-score-inline">
                      <small>HIGH SCORE</small>
                      <strong>
                        {guest ? "—" : highScore.toLocaleString()}
                      </strong>
                    </div>
                    <div className={`gem-total ${gemBump ? "bump" : ""}`}>
                      <small>{guest ? "RUN GEMS" : "GEMS"}</small>
                      <strong className="gold">● {gems}</strong>
                      {gemBump && <em>+1</em>}
                    </div>
                    <div>
                      <small>WAVE</small>
                      <strong>{wave}</strong>
                    </div>
                  </div>
                  <div className="account">
                    <span>
                      {guest ? "GUEST RUNNER" : username || userEmail}
                    </span>
                    {isOnlineVersus && (
                      <button
                        className="versus-leave-button"
                        disabled={versusLeaving}
                        onClick={backToMenu}
                      >
                        {versusLeaving ? "LEAVING…" : "LEAVE 1V1 · FORFEIT"}
                      </button>
                    )}
                  </div>
                </header>
                <div
                  className={`playfield map-${activeMapId}${environmentCosmetic ? ` environment-${environmentCosmetic}` : ""}${phantomNightActive ? " phantom-night" : ""}${phantomBloodmoonActive ? " phantom-bloodmoon" : ""}${phantomLordsdownActive ? " phantom-lordsdown" : ""}${phantomLord ? " phantom-lord" : ""}`}
                >
                  <div className="sky" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </div>
                  <div className="horizon" aria-hidden="true">
                    {Array.from({ length: 8 }, (_, index) => (
                      <span key={index} />
                    ))}
                  </div>
                  {isVersusRun && (
                    <div className="versus-hud">
                      <div>
                        <small>YOU</small>
                        <b>
                          {getDisplayedHearts(hearts)} HP ·{" "}
                          {score.toLocaleString()}
                        </b>
                      </div>
                      <strong>⚔</strong>
                      <div>
                        <small>{versusOpponent}</small>
                        <b>
                          {getDisplayedHearts(versusOpponentHearts)} HP ·{" "}
                          {versusOpponentScore.toLocaleString()}
                        </b>
                      </div>
                      {activeMapId !== "terminal" && (
                        <em
                          aria-label={`${getDisplayedAttackPoints(versusPoints)} attack coins`}
                        >
                          ◉ {getDisplayedAttackPoints(versusPoints)}
                        </em>
                      )}
                      {activeMapId === "ruins" && (
                        <em
                          className="pumpkin-counter"
                          aria-label={`${pumpkinsMissed} consecutive pumpkins missed`}
                        >
                          🎃 MISSED {pumpkinsMissed}/3
                        </em>
                      )}
                    </div>
                  )}
                  {isVersusRun && (
                    <details
                      className="gameplay-guide-drawer"
                      open={versusGuideOpen}
                      onToggle={(event) =>
                        setVersusGuideOpen(event.currentTarget.open)
                      }
                    >
                      <summary>
                        <span>
                          <small>ARENA GUIDE</small>
                          <b>{activeMapGuide.name.toUpperCase()}</b>
                        </span>
                        <strong>{activeLaneCount} LANES</strong>
                        {activeMapId === "grove" && (
                          <em>
                            🍄 {versusSelfMushrooms} — {versusOpponentMushrooms}{" "}
                            🍄
                          </em>
                        )}
                      </summary>
                      <div className="gameplay-guide-body">
                        <p className="gameplay-guide-intro">
                          {activeMapGuide.description}
                        </p>
                        <section className="gameplay-guide-section">
                          <b>MAP RULES</b>
                          <ul>
                            {activeMapGuide.rules.map((rule) => (
                              <li key={rule}>{rule.charAt(0).toUpperCase() + rule.slice(1)}</li>
                            ))}
                          </ul>
                        </section>
                        <section className="gameplay-guide-section gameplay-runner-ability">
                          <b>
                            YOUR RUNNER ·{" "}
                            {activeCharacterDefinition.name.toUpperCase()}
                          </b>
                          <p>
                            <strong>{activeAbility.name}</strong> ·{" "}
                            {activeAbility.description}
                          </p>
                        </section>
                      </div>
                    </details>
                  )}
                  {isVersusRun &&
                    versusResult &&
                    !over &&
                    (versusPhase !== "intermission" ||
                      !versusIntermissionReady) && (
                      <div
                        className="versus-live-message"
                        role="status"
                        aria-live="polite"
                      >
                        {versusResult}
                      </div>
                    )}
                  {waveMessage && (
                    <div className="wave-announcement">
                      <small>GET READY</small>
                      <strong>{waveMessage}</strong>
                    </div>
                  )}
                  <div
                    className="active-ability-chip"
                    title={`${activeAbility.description} Running score is the score earned continuously while surviving and moving forward.`}
                    aria-label={`Passive ability: ${activeAbility.name}. ${activeAbility.description}`}
                  >
                    <small>PASSIVE</small>
                    <b>{activeAbility.name}</b>
                    <span>{activeAbility.description}</span>
                    <small className="running-score-help">
                      DISTANCE / RUNNING SCORE = SCORE EARNED CONTINUOUSLY WHILE
                      YOU SURVIVE
                    </small>
                  </div>
                  {running && abilityAction && (
                    <button
                      type="button"
                      className={`ability-action-button ${abilityAction.ready ? "ready" : "cooldown"}`}
                      disabled={
                        !abilityAction.ready ||
                        wavePause ||
                        (paused &&
                          !(
                            activeCharacter === "runner_comet" &&
                            isVersusRun &&
                            versusPhase === "intermission" &&
                            versusIntermissionReady
                          ) &&
                          !(
                            activeCharacter === "trickster_echo" &&
                            echoKnowingState.chargingSinceMs !== null
                          ))
                      }
                      onPointerDown={() => {
                        if(activeCharacter==="trickster_smoke"&&isVersusRun){beginSmokeHold();return;}
                        if (
                          activeCharacter === "trickster_echo" &&
                          !echoKnowingState.awakened &&
                          echoQuestState.currentQuest === null
                        )
                          triggerCharacterAction();
                      }}
                      onPointerUp={()=>{cancelEchoKnowingHold();releaseSmokeHold();}}
                      onPointerCancel={()=>{cancelEchoKnowingHold();smokeChargeRef.current=null;}}
                      onPointerLeave={()=>{cancelEchoKnowingHold();smokeChargeRef.current=null;}}
                      onClick={
                        activeCharacter === "trickster_echo" &&
                        !echoKnowingState.awakened &&
                        echoQuestState.currentQuest === null
                          ||activeCharacter==="trickster_smoke"&&isVersusRun? undefined
                          : triggerCharacterAction
                      }
                      data-ability-version={abilityStateVersion}
                    >
                      <kbd className="ability-action-key">E</kbd>
                      <span className="ability-action-copy">
                        <small>ACTIVE ABILITY</small>
                        <b>{abilityAction.label}</b>
                        <em>{abilityAction.status}</em>
                      </span>
                    </button>
                  )}
                  {running&&overhaulRef.current&&activeLegacyCharacter==="__overhaul__"?<OverhaulHud rival={overhaulRival} runtime={overhaulRef.current} paused={paused||wavePause} onKey={key=>{overhaulRef.current?.activate(key,itemsSnapshotRef.current);applyOverhaulEffects();setAbilityStateVersion(v=>v+1);}} onHook={lane=>{overhaulRef.current?.chooseHook(lane);applyOverhaulEffects();}}/>:null}
                  {running&&mastered&&activeCharacter==="runner_stride"&&<button type="button" className="ability-action-button" style={{right:8,bottom:90}} disabled={paused||wavePause||strideFocusCooldownRef.current>masteryRuntimeRef.current.elapsed} onClick={triggerStrideFocus}><kbd>F</kbd><span><b>FOCUSED STRIDE</b><em>{strideFocusUntilRef.current>masteryRuntimeRef.current.elapsed?`${(strideFocusUntilRef.current-masteryRuntimeRef.current.elapsed).toFixed(1)}s · 0.3s SHIELDS`:strideFocusCooldownRef.current>masteryRuntimeRef.current.elapsed?`${(strideFocusCooldownRef.current-masteryRuntimeRef.current.elapsed).toFixed(1)}s COOLDOWN`:"15s SHIELD BOOST"}</em></span></button>}
                  {running && activeLegacyCharacter!=="__overhaul__" &&
                    (hasCharacterAbility("medic_tonic") ||
                      waveForecast.length > 0 ||
                      activeCharacter === "runner_velocity" ||
                      activeCharacter === "misc_broker" ||
                      activeCharacter === "misc_prospector" ||
                      activeCharacter === "misc_scribe" ||
                      activeCharacter === "misc_mimic" ||
                      activeCharacter === "misc_muse" ||
                      activeCharacter === "trickster_wildcard" ||
                      activeCharacter === "trickster_gambit" ||
                      activeCharacter === "trickster_echo" ||
                      activeCharacter === "trickster_hex" ||
                      activeCharacter === "trickster_mirage" ||
                      activeCharacter === "runner_comet" ||
                      hasCharacterAbility("medic_halo") ||
                      hasCharacterAbility("runner_relay") ||
                      hasCharacterAbility("medic_seraph")) && (
                      <aside
                        className={`ability-side-panel ${abilitySidePanelCollapsed ? "minimized" : ""}`}
                        data-ability-version={abilityStateVersion}
                      >
                        <header>
                          <div>
                            <small>LIVE KIT</small>
                            <b>ABILITY STATUS</b>
                          </div>
                          <button
                            type="button"
                            className="ability-panel-close"
                            aria-expanded={!abilitySidePanelCollapsed}
                            aria-controls="ability-side-panel-body"
                            aria-label={
                              abilitySidePanelCollapsed
                                ? "Expand ability status"
                                : "Minimize ability status"
                            }
                            onClick={() =>
                              setAbilitySidePanelCollapsed((value) => !value)
                            }
                          >
                            {abilitySidePanelCollapsed ? "+" : "−"}
                          </button>
                        </header>
                        {!abilitySidePanelCollapsed && (
                          <div
                            id="ability-side-panel-body"
                            className="ability-panel-body"
                          >
                            {hasCharacterAbility("medic_tonic") && (
                              <>
                                <p className="ability-panel-note">
                                  {tonicIngredients} INGREDIENTS ·{" "}
                                  {tonicPotion > 0
                                    ? `${tonicPotion} HP POTION READY`
                                    : "NO POTION BREWED"}
                                </p>
                                <div className="ability-option-grid">
                                  {([1, 2, 3] as const).map((strength) => (
                                    <button
                                      key={strength}
                                      className="ability-option"
                                      disabled={
                                        tonicPotion > 0 ||
                                        tonicIngredients < strength * 5
                                      }
                                      onClick={() => brewTonic(strength)}
                                    >
                                      <span>{strength}</span>
                                      <span>
                                        <b>+{strength} HP</b>
                                        <small>
                                          {strength * 5} INGREDIENTS
                                        </small>
                                      </span>
                                    </button>
                                  ))}
                                </div>
                              </>
                            )}
                            {activeCharacter === "runner_velocity" && (
                              <div
                                className={`ability-meter velocity-meter ${velocityDisplayPercent >= 100 ? "max" : velocityDisplayPercent >= 50 ? "charged" : velocityDisplayPercent > 0 ? "charging" : ""}`}
                              >
                                <div className="ability-meter-label">
                                  <b>VELOCITY</b>
                                  <span>{velocityDisplayPercent}%</span>
                                </div>
                                <span className="ability-meter-track">
                                  <i
                                    className="ability-meter-fill"
                                    style={{
                                      width: `${velocityDisplayPercent}%`,
                                    }}
                                  />
                                </span>
                              </div>
                            )}
                            {hasCharacterAbility("medic_halo") && (
                              <div className="ability-meter">
                                <div className="ability-meter-label">
                                  <b>HALO REVIVE</b>
                                  <span>{haloPartsRef.current}/3</span>
                                </div>
                                <div className="ability-pips">
                                  {[1, 2, 3].map((part) => (
                                    <i
                                      key={part}
                                      className={
                                        haloPartsRef.current >= part
                                          ? "filled"
                                          : ""
                                      }
                                    />
                                  ))}
                                </div>
                              </div>
                            )}
                            {hasCharacterAbility("runner_relay") && (
                              <p className="ability-panel-note">
                                OVERCHARGED HEARTS · {relayChargesRef.current}
                              </p>
                            )}
                            {hasCharacterAbility("medic_seraph") && (
                              <p className="ability-panel-note">
                                TELEPORT CHANCE ·{" "}
                                {seraphTeleportChanceRef.current}%
                              </p>
                            )}
                            {activeCharacter === "misc_broker" && (
                              <div
                                className="broker-funds"
                                data-ability-version={abilityStateVersion}
                              >
                                <p className="ability-panel-note">
                                  BROKER FUNDS · MOVE 1–50% AT EACH WAVE END
                                </p>
                                <div className="ability-preview-grid">
                                  <div className="ability-preview-card">
                                    <small>GEM FUND</small>
                                    <b>
                                      {brokerFundsRef.current.gems.toFixed(2)}
                                    </b>
                                  </div>
                                  <div className="ability-preview-card">
                                    <small>COIN FUND</small>
                                    <b>
                                      {brokerFundsRef.current.coins.toFixed(2)}
                                    </b>
                                  </div>
                                  <div className="ability-preview-card">
                                    <small>MELON SCORE FUND</small>
                                    <b>
                                      {Math.floor(
                                        brokerFundsRef.current.melons,
                                      ).toLocaleString()}
                                    </b>
                                  </div>
                                </div>
                              </div>
                            )}
                            {activeCharacter === "misc_prospector" && (
                              <p className="ability-panel-note">
                                {prospectorWarnings.length > 0
                                  ? `GEM SURVEY · ${prospectorWarnings.map((warning) => `LANE ${warning.lane + 1} IN ${Math.max(0, (warning.spawnAt - Date.now()) / 1000).toFixed(1)}s`).join(" · ")}`
                                  : "GEM SURVEY · SCANNING FOR THE NEXT GEM"}
                              </p>
                            )}
                            {activeCharacter === "misc_scribe" && (
                              <p className="ability-panel-note">
                                SCRIBE CAP ·{" "}
                                {scribeHazard
                                  ? `${scribeHazard.toUpperCase()} MAX ${getScribeHazardCap(wave)}`
                                  : "CHOOSE AFTER THIS WAVE"}
                              </p>
                            )}
                            {activeCharacter === "misc_mimic" && (
                              <p className="ability-panel-note">
                                COPIED PASSIVES ·{" "}
                                {mimicSelectedAbilities.length > 0
                                  ? mimicSelectedAbilities
                                      .map(
                                        (key) => CHARACTER_ABILITIES[key].name,
                                      )
                                      .join(" + ")
                                  : "CHOOSE TWO AT RUN START"}
                              </p>
                            )}
                            {activeCharacter === "misc_muse" && (
                              <p className="ability-panel-note">
                                MUSE ·{" "}
                                {museReward
                                  ? `${museReward.tier.toUpperCase()} · SCORE +${Math.round(museReward.scoreBonus * 100)}% · HAZARDS -${Math.round(museReward.hazardSlow * 100)}% · DAMAGE -${Math.round(museReward.damageReduction * 100)}%`
                                  : "RHYTHM BREAK READY"}
                              </p>
                            )}
                            {activeCharacter === "trickster_wildcard" && (
                              <div data-ability-version={abilityStateVersion}>
                                <p className="ability-panel-note">
                                  LUCKY DRAW ·{" "}
                                  {wildcardEffect?.label ??
                                    "DRAWING AT WAVE START"}
                                </p>
                                <div className="ability-preview-grid">
                                  <div className="ability-preview-card">
                                    <span>
                                      {wildcardCard?.suit === "hearts"
                                        ? "♥"
                                        : wildcardCard?.suit === "diamonds"
                                          ? "♦"
                                          : wildcardCard?.suit === "clubs"
                                            ? "♣"
                                            : wildcardCard?.suit === "spades"
                                              ? "♠"
                                              : "★"}
                                    </span>
                                    <b>{wildcardCard?.rank ?? "?"}</b>
                                    <small>CURRENT CARD</small>
                                  </div>
                                  <div className="ability-preview-card">
                                    <b>
                                      {wildcardStateRef.current
                                        ? Math.max(
                                            0,
                                            54 -
                                              (wildcardStateRef.current
                                                .nextIndex %
                                                54),
                                          )
                                        : 54}
                                    </b>
                                    <small>CARDS UNTIL SHUFFLE</small>
                                  </div>
                                  <div className="ability-preview-card">
                                    <b>{wildcardIgnoredHitsRef.current}</b>
                                    <small>IGNORED HITS LEFT</small>
                                  </div>
                                </div>
                              </div>
                            )}
                            {activeCharacter === "trickster_gambit" && (
                              <div data-ability-version={abilityStateVersion}>
                                <p className="ability-panel-note">
                                  COUNTING CARDS · {gambitState.hand.length}/10
                                  HELD
                                </p>
                                <p className="ability-panel-note">
                                  {gambitRunReward?.label ??
                                    "FIVE CARDS ARE DRAWN AT EACH WAVE START"}
                                </p>
                                <div
                                  className="gambit-mini-hand"
                                  aria-label={`Gambit hand: ${gambitState.hand.map((card) => `${card.rank} of ${card.suit}`).join(", ") || "empty"}`}
                                >
                                  {gambitState.hand.map(
                                    (card: StandardCard) => (
                                      <span
                                        key={card.id}
                                        className={`gambit-mini-card ${card.suit}`}
                                      >
                                        <b>{card.rank}</b>
                                        <i aria-hidden="true">
                                          {card.suit === "hearts"
                                            ? "♥"
                                            : card.suit === "diamonds"
                                              ? "♦"
                                              : card.suit === "clubs"
                                                ? "♣"
                                                : "♠"}
                                        </i>
                                      </span>
                                    ),
                                  )}
                                </div>
                                <p className="gambit-mini-hand-label">
                                  BEST HAND ·{" "}
                                  {(
                                    evaluateGambitHand(gambitState.hand) ??
                                    "none"
                                  )
                                    .replaceAll("-", " ")
                                    .toUpperCase()}
                                </p>
                                <div className="ability-preview-grid">
                                  <div className="ability-preview-card">
                                    <small>SCORE</small>
                                    <b>
                                      ×
                                      {activeGambitEffects.scoreMultiplier.toFixed(
                                        2,
                                      )}
                                    </b>
                                  </div>
                                  <div className="ability-preview-card">
                                    <small>DAMAGE TAKEN</small>
                                    <b>
                                      {activeGambitEffects.invincible
                                        ? "INVINCIBLE"
                                        : `×${activeGambitEffects.damageMultiplier.toFixed(2)}`}
                                    </b>
                                  </div>
                                  <div className="ability-preview-card">
                                    <small>1V1 SENDS</small>
                                    <b>
                                      ×
                                      {activeGambitEffects.sentObstacleMultiplier.toFixed(
                                        0,
                                      )}
                                    </b>
                                  </div>
                                </div>
                              </div>
                            )}
                            {activeCharacter === "trickster_echo" && (
                              <div data-ability-version={abilityStateVersion}>
                                <p className="ability-panel-note">
                                  THE MIRROR ·{" "}
                                  {echoQuestState.currentQuest
                                    ? ECHO_QUESTS[echoQuestState.currentQuest]
                                        .label
                                    : "ALL QUESTS COMPLETE"}{" "}
                                  · {echoQuestState.mirrorShards} SHARD
                                  {echoQuestState.mirrorShards === 1 ? "" : "S"}
                                </p>
                                {echoQuestState.currentQuest && (
                                  <div className="ability-preview-grid">
                                    <div className="ability-preview-card">
                                      <small>QUEST</small>
                                      <b>
                                        {
                                          ECHO_QUESTS[
                                            echoQuestState.currentQuest
                                          ].requirementLabel
                                        }
                                      </b>
                                    </div>
                                    <div className="ability-preview-card">
                                      <small>LIVE PROGRESS</small>
                                      <b>
                                        {echoQuestState.currentQuest ===
                                        "dreamer-i"
                                          ? `${Math.min(5, echoProgress.highestWaveReached)}/5 WAVES`
                                          : echoQuestState.currentQuest ===
                                              "uplift"
                                            ? `${Math.min(5, echoProgress.totalHeartsHealed).toFixed(1)}/5 HP HEALED`
                                            : echoQuestState.currentQuest ===
                                                "hope"
                                              ? `${Math.min(10, echoProgress.totalDamageTaken).toFixed(1)}/10 DAMAGE`
                                              : echoQuestState.currentQuest ===
                                                  "understanding"
                                                ? echoProgress.allTrickstersUnlocked
                                                  ? `${Math.min(5, echoProgress.wavesCompletedAfterUnlockingAllTricksters)}/5 WAVES`
                                                  : "UNLOCK ALL TRICKSTERS"
                                                : echoQuestState.currentQuest ===
                                                    "the-knowing"
                                                  ? echoProgress.allCharactersUnlocked
                                                    ? "COMPLETE"
                                                    : "UNLOCK ALL CHARACTERS"
                                                  : "READY · ADVANCES NEXT WAVE"}
                                      </b>
                                    </div>
                                  </div>
                                )}
                                <p className="ability-panel-note">
                                  BORROWED PASSIVES ·{" "}
                                  {echoSelectedAbilities.length > 0
                                    ? echoSelectedAbilities
                                        .map(
                                          (key) =>
                                            CHARACTER_ABILITIES[key].name,
                                        )
                                        .join(" + ")
                                    : "NONE YET"}
                                </p>
                                {echoQuestState.currentQuest === null && (
                                  <div className="ability-preview-grid">
                                    <div className="ability-preview-card">
                                      <small>THE KNOWING</small>
                                      <b>
                                        {echoKnowingState.awakened
                                          ? "AWAKENED"
                                          : echoKnowingState.chargingSinceMs !==
                                              null
                                            ? `${Math.floor(echoChargePercent)}%`
                                            : "HOLD E 10s"}
                                      </b>
                                    </div>
                                    <div className="ability-preview-card">
                                      <small>MAX HP</small>
                                      <b>
                                        {echoKnowingState.awakened &&
                                        !isOnlineVersus
                                          ? "8"
                                          : "—"}
                                      </b>
                                    </div>
                                    <div className="ability-preview-card">
                                      <small>DAMAGE TAKEN</small>
                                      <b>
                                        {echoKnowingState.awakened &&
                                        !isOnlineVersus
                                          ? "×0.20"
                                          : "—"}
                                      </b>
                                    </div>
                                    <div className="ability-preview-card">
                                      <small>SCORE</small>
                                      <b>
                                        ×
                                        {echoKnowingBenefits.scoreMultiplier.toFixed(
                                          2,
                                        )}
                                      </b>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                            {activeCharacter === "trickster_hex" && (
                              <div data-ability-version={abilityStateVersion}>
                                <p className="ability-panel-note">
                                  VOID REALM · {hexState.damnation} DAMNATION ·{" "}
                                  {hexState.soulsRemaining} SOUL
                                  {hexState.soulsRemaining === 1 ? "" : "S"}
                                </p>
                                <div className="ability-preview-grid">
                                  <div className="ability-preview-card">
                                    <small>SCORE</small>
                                    <b>
                                      ×
                                      {getHexDamnationBenefits(
                                        hexState.damnation,
                                      ).scoreMultiplier.toFixed(2)}
                                    </b>
                                  </div>
                                  <div className="ability-preview-card">
                                    <small>DAMAGE TAKEN</small>
                                    <b>
                                      ×
                                      {getHexDamnationBenefits(
                                        hexState.damnation,
                                      ).damageMultiplier.toFixed(3)}
                                    </b>
                                  </div>
                                  <div className="ability-preview-card">
                                    <small>NEXT UNLOCK</small>
                                    <b>
                                      {hexState.damnation < 10
                                        ? "10 · SCORE"
                                        : hexState.damnation < 30
                                          ? "30 · CURRENT"
                                          : hexState.damnation < 60
                                            ? "60 · SOULS"
                                            : hexState.damnation < 100
                                              ? "100 · HADES"
                                              : hexState.godMode
                                                ? "VOID GOD"
                                                : "ENTER VOID FOR HADES"}
                                    </b>
                                  </div>
                                  <div className="ability-preview-card">
                                    <small>VOID CUT</small>
                                    <b>
                                      {!getHexDamnationBenefits(
                                        hexState.damnation,
                                      ).currentUnlocked
                                        ? "LOCKED · 30"
                                        : hexVoidCutStateRef.current
                                              .cooldownUntilMs > Date.now()
                                          ? `${Math.ceil((hexVoidCutStateRef.current.cooldownUntilMs - Date.now()) / 1000)}s COOLDOWN`
                                          : `${hexVoidCutStateRef.current.movesSinceCut}/3 MOVES`}
                                    </b>
                                  </div>
                                  <div className="ability-preview-card">
                                    <small>VOID CHAKRAM</small>
                                    <b>
                                      {hexChakramCooldownUntilRef.current >
                                      Date.now()
                                        ? `${Math.ceil((hexChakramCooldownUntilRef.current - Date.now()) / 1000)}s COOLDOWN`
                                        : "READY · R"}
                                    </b>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  className="ability-confirm"
                                  disabled={
                                    !hasCharacterAbility("trickster_hex") ||
                                    paused ||
                                    wavePause ||
                                    hexChakramCooldownUntilRef.current >
                                      Date.now()
                                  }
                                  onClick={throwHexChakram}
                                >
                                  {hexChakramCooldownUntilRef.current >
                                  Date.now()
                                    ? `VOID CHAKRAM · ${Math.ceil((hexChakramCooldownUntilRef.current - Date.now()) / 1000)}s`
                                    : "THROW VOID CHAKRAM (R)"}
                                </button>
                              </div>
                            )}
                            {activeCharacter === "runner_comet" && (
                              <div data-ability-version={abilityStateVersion}>
                                <p className="ability-panel-note">
                                  HEATFEAST · PRESS R TO CONSUME UP TO 100 PER
                                  WAVE
                                </p>
                                <div className="ability-preview-grid">
                                  <div className="ability-preview-card">
                                    <small>STORED</small>
                                    <b>{Math.floor(heatfeastState.stored)}</b>
                                  </div>
                                  <div className="ability-preview-card">
                                    <small>CONSUMED</small>
                                    <b>{Math.floor(heatfeastState.consumed)}</b>
                                  </div>
                                  <div className="ability-preview-card">
                                    <small>THIS WAVE</small>
                                    <b>
                                      {Math.floor(
                                        heatfeastState.trackedWave === wave
                                          ? heatfeastState.consumedThisWave
                                          : 0,
                                      )}
                                      /100
                                    </b>
                                  </div>
                                </div>
                                <p className="ability-panel-note">
                                  UNLOCKS · 50 COIN BOOST · 100 ARMOR · 250 TAX
                                  · 500 REMOVAL DISCOUNT · 750 SEND DISCOUNT ·
                                  1000 SPLIT ATTACKS
                                </p>
                                <button
                                  type="button"
                                  className="ability-confirm"
                                  disabled={
                                    heatfeastState.stored <= 0 ||
                                    (heatfeastState.trackedWave === wave &&
                                      heatfeastState.consumedThisWave >= 100)
                                  }
                                  onClick={consumeCometHeatfeast}
                                >
                                  CONSUME HEATFEAST (R)
                                </button>
                              </div>
                            )}
                            {activeCharacter === "trickster_mirage" && (
                              <div data-ability-version={abilityStateVersion}>
                                <p className="ability-panel-note">
                                  MIRAGE INVASION · YOUR LANE {lane + 1} · RIVAL
                                  LANE {versusOpponentLane + 1}
                                </p>
                                {mirageInvasion && !mirageInvasion.finished && (
                                  <p className="ability-panel-note">
                                    ACTIVE ·{" "}
                                    {Math.max(
                                      0,
                                      (mirageInvasion.endsAtMs - Date.now()) /
                                        1000,
                                    ).toFixed(1)}
                                    s · {mirageInvasion.damageDealt} DAMAGE
                                    DEALT
                                  </p>
                                )}
                                {versusOpponentMirageUntil > Date.now() && (
                                  <p className="ability-panel-note danger">
                                    RIVAL MIRAGE INVADING ·{" "}
                                    {Math.max(
                                      0,
                                      (versusOpponentMirageUntil - Date.now()) /
                                        1000,
                                    ).toFixed(1)}
                                    s
                                  </p>
                                )}
                              </div>
                            )}
                            {waveForecast.length > 0 && (
                              <section className="horizon-forecast">
                                <button
                                  type="button"
                                  className="horizon-forecast-toggle"
                                  aria-expanded={!waveForecastCollapsed}
                                  aria-controls="horizon-forecast-results"
                                  onClick={() =>
                                    setWaveForecastCollapsed((value) => !value)
                                  }
                                >
                                  <span>
                                    <small>EXACT NEXT 12</small>
                                    <b>HORIZON FORECAST</b>
                                  </span>
                                  <strong aria-hidden="true">
                                    {waveForecastCollapsed ? "+" : "−"}
                                  </strong>
                                </button>
                                {!waveForecastCollapsed && (
                                  <div
                                    id="horizon-forecast-results"
                                    className="ability-preview-grid"
                                  >
                                    {waveForecast.map((entry, index) => (
                                      <div
                                        className="ability-preview-card"
                                        key={`${index}:${entry}`}
                                      >
                                        <small>{entry}</small>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </section>
                            )}
                          </div>
                        )}
                      </aside>
                    )}
                  {running && hasCharacterAbility("tank_atlas") && (
                    <div
                      className={`ability-timer ${atlasTimerRemaining <= 1000 ? "danger" : ""}`}
                    >
                      <small>SWITCH LANES BEFORE SKY CRUSH</small>
                      <b>{(atlasTimerRemaining / 1000).toFixed(1)}s</b>
                    </div>
                  )}
                  {running &&
                    hasCharacterAbility("tank_atlas") &&
                    atlasTimerRemaining <= 1000 && (
                      <div className="ability-danger-vignette" />
                    )}
                  {abilityNotice && (
                    <div
                      className="ability-proc"
                      role="status"
                      aria-live="polite"
                    >
                      {abilityNotice}
                    </div>
                  )}
                  <div
                    className={`road road-${activeMapId}${overhaulRef.current?.active("flicker")?" overhaul-flicker":""}${overhaulRef.current?.active("potato")||overhaulRef.current?.name==="Spring"&&overhaulRef.current.online&&(overhaulRef.current.counters.energy||0)<200?" overhaul-nausea":""}${overhaulRef.current?.name==="Eclipse"?` overhaul-eclipse-${overhaulRef.current.counters.eclipse||0}`:""}${overhaulRef.current?.name==="Conic"&&overhaulRef.current.active("lemon")?" overhaul-lemon":""}`}
                    onPointerDown={startMobileLaneGesture}
                    onPointerUp={finishMobileLaneGesture}
                    onPointerCancel={cancelMobileLaneGesture}
                  >
                    {Array.from({ length: activeLaneCount - 1 }, (_, n) => (
                      <i
                        className="line lane-divider"
                        style={{
                          left: `${((n + 1) / activeLaneCount) * 100}%`,
                        }}
                        key={n}
                      />
                    ))}
                    {activeMapId === "factory" && (
                      <div
                        className={`factory-conveyor ${factoryConveyor.speedMultiplier > 1 ? "fast" : "slow"}`}
                        style={{
                          left: `${(factoryConveyor.lane / activeLaneCount) * 100}%`,
                          width: `${100 / activeLaneCount}%`,
                        }}
                        aria-label={`Conveyor lane ${factoryConveyor.lane + 1} at ${factoryConveyor.speedMultiplier} times speed`}
                      >
                        {(factoryConveyor.lane === 0 ||
                          factoryConveyor.lane === 3) && (
                          <span>
                            CONVEYOR ×{factoryConveyor.speedMultiplier}
                          </span>
                        )}
                      </div>
                    )}
                    {activeMapId === "meadow" && (
                      <div
                        className="meadow-bonus-lane"
                        style={{
                          left: `${(meadowBonusLane / activeLaneCount) * 100}%`,
                          width: `${100 / activeLaneCount}%`,
                        }}
                        aria-label={`Bonus lane ${meadowBonusLane + 1}: 40% more score and double damage`}
                      >
                        <span>+40% SCORE · ×2 DAMAGE</span>
                      </div>
                    )}
                    {activeMapId === "factory" &&
                      (factoryConveyor.lane === 1 ||
                        factoryConveyor.lane === 2) && (
                        <div
                          className={`factory-conveyor-top-label ${factoryConveyor.speedMultiplier > 1 ? "fast" : "slow"}`}
                          style={{
                            left: `${((factoryConveyor.lane + 0.5) / activeLaneCount) * 100}%`,
                          }}
                        >
                          CONVEYOR ×{factoryConveyor.speedMultiplier}
                        </div>
                      )}
                    <div className="wave-chip">
                      WAVE {wave}
                      <small>
                        SPEED ×{getWaveSpeedMultiplier(wave).toFixed(2)}
                      </small>
                      {mode !== "normal" && (
                        <small>
                          {hardcoreDuel
                            ? "FINAL SCORE ×2"
                            : `SCORE ×${modeMultiplier.toFixed(2)}`}
                        </small>
                      )}
                    </div>
                    {activeCharacter === "runner_flare" &&
                      flareLaneRef.current !== null &&
                      flareActiveUntilRef.current > Date.now() && (
                        <div
                          className="character-flare-zone"
                          style={{
                            left: `${(flareLaneRef.current / activeLaneCount) * 100}%`,
                            width: `${100 / activeLaneCount}%`,
                          }}
                          aria-label={`Signal flare burning lane ${flareLaneRef.current + 1}`}
                        />
                      )}
                    {prospectorWarnings.map((prospectorWarning) => (
                      <div
                        key={prospectorWarning.itemId}
                        className="prospector-lane-warning"
                        style={{
                          left: `${(prospectorWarning.lane / activeLaneCount) * 100}%`,
                          width: `${100 / activeLaneCount}%`,
                        }}
                        aria-label={`Prospector gem warning in lane ${prospectorWarning.lane + 1}`}
                      >
                        <b>GEM</b>
                        <small>
                          {Math.max(
                            0,
                            (prospectorWarning.spawnAt - Date.now()) / 1000,
                          ).toFixed(1)}
                          s
                        </small>
                      </div>
                    ))}
                    {items
                      .filter(
                        (x) => !x.scheduledAt || x.scheduledAt <= Date.now(),
                      )
                      .map((x) => (
                        <div
                          key={x.id}
                          className={`item ${x.kind}${x.special?` overhaul-${x.special}`:""}${
                            obstacleCosmetic && isHazardKind(x.kind)
                              ? ` obstacle-${obstacleCosmetic}`
                              : ""
                          }${(x.seededUntilWave ?? 0) >= wave ? " seeded" : ""}${x.deactivated ? " deactivated" : ""}${activeCharacter === "tank_sentinel" && x.kind === sentinelAnalyzedKindRef.current ? " analyzed" : ""}${phantomBloodmoonActive && phantomBloodmoonKindsRef.current.has(x.kind) ? " bloodmoon-friendly" : ""}`}
                          style={{
                            left: `${((x.lane + 0.5) / activeLaneCount) * 100}%`,
                            top: `${x.y}%`,
                            opacity: x.special==="hologram"||x.special==="disguise-hazard"&&!overhaulRef.current?.active("luck")||x.special==="disguise-hologram"&&overhaulRef.current?.active("luck") ? .86 : 1,
                            ...(x.dashGreen?{outline:"3px solid #7aff83",filter:"drop-shadow(0 0 9px #39f46b)"}:x.guardBlue?{outline:"3px solid #79caff",filter:"drop-shadow(0 0 9px #2ba8ff)"}:{}),
                          }}
                          aria-label={`${x.dashGreen?"Green dash obstacle: ":x.guardBlue?"Blue Guard object: ":""}${x.kind}`}
                          role={
                            (activeCharacter==="misc_um"&&["barrel","log"].includes(x.kind)) || x.kind === "spikes" &&
                            (activeCharacter === "tank_warden" ||
                              activeCharacter === "misc_tinker")
                              ? "button"
                              : undefined
                          }
                          tabIndex={
                            (activeCharacter==="misc_um"&&["barrel","log"].includes(x.kind)) || x.kind === "spikes" &&
                            (activeCharacter === "tank_warden" ||
                              activeCharacter === "misc_tinker")
                              ? 0
                              : undefined
                          }
                          onClick={() => {
                            if (x.kind === "spikes" || activeCharacter==="misc_um") interactWithSpike(x.id);
                          }}
                          onKeyDown={(event) => {
                            if (
                              (x.kind === "spikes"||activeCharacter==="misc_um") &&
                              (event.key === "Enter" || event.key === " ")
                            ) {
                              event.preventDefault();
                              interactWithSpike(x.id);
                            }
                          }}
                        >
                          {x.special?.startsWith("ash-")?<span className="overhaul-ash" aria-label="Ash">▰</span>:x.special==="bagel"?<span className="overhaul-bagel">◉</span>:<Obstacle kind={x.special==="pressurized"?"gem":x.kind} />}
                        </div>
                      ))}
                    {(activeMapId === "terminal" ||
                      (mirageInvasion && !mirageInvasion.finished) ||
                      versusOpponentMirageUntil > Date.now()) && (
                      <div
                        className="mirage-rival-marker"
                        style={{
                          left: `${((versusOpponentLane + 0.5) / activeLaneCount) * 100}%`,
                        }}
                        aria-label={`Rival is in lane ${versusOpponentLane + 1}`}
                      >
                        <span>RIVAL</span>
                        <b>{versusOpponentLane + 1}</b>
                      </div>
                    )}
                    {activeMapId === "terminal" && (
                      <div
                        className="runner terminal-rival character-runner_ace"
                        style={{
                          left: `${((versusOpponentLane + 0.5) / activeLaneCount) * 100}%`,
                        }}
                        aria-label={`Rival in lane ${versusOpponentLane + 1}`}
                      >
                        <div className="head" />
                        <div className="body" />
                        <i className="arm a1" />
                        <i className="arm a2" />
                        <i className="leg g1" />
                        <i className="leg g2" />
                      </div>
                    )}
                      {overhaulRef.current?.interference?<div className="overhaul-interference-blocker"><OverhaulInterference key={overhaulRef.current.interference.id} runtime={overhaulRef.current} onAnswer={answer=>{const r=overhaulRef.current;if(!r)return;r.answerInterference(answer,performance.now()/1000);overhaulApplyEffectsRef.current();setAbilityStateVersion(v=>v+1);}}/></div>:null}
                      {overhaulRef.current?.duck&&!overhaulRef.current.duck.done?<span className="overhaul-duck-warning">DUCK · {overhaulRef.current.duck.key.toUpperCase()} · {Math.max(0,overhaulRef.current.duck.until-overhaulRef.current.elapsed).toFixed(1)}s</span>:null}
                    {overhaulRef.current?.cloakPopup?<button className="overhaul-cloak-popup" onClick={()=>{const r=overhaulRef.current;if(r){r.activate("l");overhaulApplyEffectsRef.current();setAbilityStateVersion(v=>v+1);}}}>CLOAK · PRESS L OR TAP TO DISMISS</button>:null}
                    {overhaulRef.current?.active("streaker")?<div className="overhaul-question-marks" aria-label="Streaker aura">? ? ?</div>:null}
                    {overhaulRef.current?.name==="Paradox"||overhaulRef.current?.split?<div className="runner overhaul-secondary overhaul-art-body" aria-label={overhaulRef.current?.split?"Second half":"Three-second shadow"} style={{left:`${(((overhaulRef.current?.split?overhaulRef.current.secondLane:overhaulRef.current?.ghostLane)||0)+.5)/activeLaneCount*100}%`,opacity:overhaulRef.current?.split ? .85 : .4}}><OverhaulCharacterArt character={activeCharacter}/></div>:null}
                    <div
                      className={`runner character-${activeCharacter}${overhaulCharacter(activeCharacter)?.legacyRuntime?"":" overhaul-art-body"}${overhaulRef.current?.modifiers().invisible?" overhaul-invisible":""}${activeMapId === "terminal" ? terminalFacing < 0 ? " facing-left" : terminalFacing > 0 ? " facing-right" : " facing-forward" : ""}${playerCosmetic ? ` player-${playerCosmetic}` : ""}${slowed ? " frozen" : ""}${invincible ? " invincible" : ""}${mirageInvasion && !mirageInvasion.finished ? " mirage-invading" : ""}${beaconActiveRef.current ? " beacon-active" : ""}${reviveFlyingRef.current ? " flight-active" : ""}${haloPartsRef.current >= 3 ? " halo-ready" : ""}${phantomLord ? " phantom-lord-form" : ""}${echoKnowingState.chargingSinceMs !== null ? " echo-charging" : ""}${echoKnowingState.awakened ? " echo-awakened" : ""}${echoKnowingState.realmUntilMs > Date.now() ? " echo-realm" : ""}${activeCharacter === "runner_velocity" && velocityDisplayPercent > 0 ? (velocityDisplayPercent >= 100 ? " velocity-max" : velocityDisplayPercent >= 50 ? " velocity-charged" : " velocity-charging") : ""}`}
                      style={{
                        left: `${((lane + 0.5) / activeLaneCount) * 100}%`,
                      }}
                    >
                      {hasCharacterAbility("medic_halo") &&
                        haloPartsRef.current > 0 && (
                          <i
                            className="runner-halo"
                            data-pieces={haloPartsRef.current}
                          />
                        )}
                      {beaconActiveRef.current && (
                        <i className="runner-beacon" />
                      )}
                      {reviveFlyingRef.current && (
                        <i className="flight-wings" />
                      )}
                      {activeCharacter === "runner_velocity" &&
                        velocityDisplayPercent > 0 && (
                          <i className="velocity-trail" aria-hidden="true" />
                        )}
                      {activeCharacter==="runner_velocity"&&(overhaulRef.current?.counters.velocity||0)>=100?<span className="overhaul-velocity-rainbow" aria-label="Maximum velocity">🌈</span>:null}
                      <OverhaulCharacterArt character={activeCharacter} flight={!!overhaulRef.current?.counters.flight}/>
                      <div className="head" />
                      <div className="body" />
                      {activeCharacter==="runner_vault"&&<i aria-label={masteryRuntimeRef.current.vaultStatus==="flop"&&masteryRuntimeRef.current.vaultUntil>masteryRuntimeRef.current.elapsed?"Snapped vault pole":"Vault pole"} style={{position:"absolute",width:5,height:58,background:"#c7b58c",border:"1px solid #493522",right:-12,top:-6,transform:masteryRuntimeRef.current.vaultStatus==="flop"&&masteryRuntimeRef.current.vaultUntil>masteryRuntimeRef.current.elapsed?"rotate(65deg) scaleY(.5)":"rotate(12deg)"}}/>}
                      <i className="arm a1" />
                      <i className="arm a2" />
                      <i className="leg g1" />
                      <i className="leg g2" />
                      <em />
                    </div>
                    {smokeOverlayBands(mastered&&activeCharacter==="trickster_smoke"&&masteryRuntimeRef.current.smokeBombs===0,incomingMasterySmoke.until>Date.now()?incomingMasterySmoke.strength:null,incomingMasterySmoke.flairTop).map((band,index)=><i key={`mastery-smoke-${index}`} aria-label={`${band.kind} smoke`} style={{position:"absolute",zIndex:38,pointerEvents:"none",left:0,right:0,top:`${band.from*100}%`,height:`${(band.to-band.from)*100}%`,background:band.kind==="heavy"?"#30343a":band.kind==="grey"?"rgba(76,81,88,.86)":"rgba(155,165,175,.3)",boxShadow:"0 4px 18px #373e4870"}}/>)}
                    {activeMapId === "pitch" && isVersusRun && (
                      <button
                        type="button"
                        className={`pitch-katana${katanaActive ? " active" : ""}${renderedKatanaState.broken ? " broken" : ""}`}
                        data-version={pitchKatanaVersion}
                        disabled={
                          !running ||
                          paused ||
                          renderedKatanaState.broken ||
                          katanaCooldownSeconds > 0
                        }
                        onClick={triggerPitchKatana}
                        title={MAP_GUIDES.pitch.rules.join(" ")}
                        aria-label="Katana: press Q or click for a 0.4-second guard. It reflects non-rock hazards. Missing costs 0.5 HP; rocks break it for the match."
                      >
                        <span aria-hidden="true">刀</span>
                        <b>KATANA · Q</b>
                        <small>
                          {renderedKatanaState.broken
                            ? "BROKEN"
                            : katanaActive
                              ? `GUARDING · ${katanaCooldownSeconds.toFixed(1)}s`
                              : katanaCooldownSeconds > 0
                                ? `${katanaCooldownSeconds.toFixed(1)}s`
                                : "0.0s · READY"}
                        </small>
                        <em className="pitch-katana-description">
                          0.4s GUARD · REFLECTS NON-ROCKS · MISS COSTS 0.5 HP
                        </em>
                      </button>
                    )}
                    {activeMapId === "terminal" && isVersusRun && (
                      <>
                      <button
                        type="button"
                        className={`pitch-katana terminal-sword${terminalSwordRef.current.durability === 0 ? " broken" : ""}`}
                        data-version={terminalSwordVersion}
                        onClick={() => void triggerTerminalSword()}
                        disabled={
                          !running ||
                          paused ||
                          terminalSwordRef.current.durability === 0 ||
                          terminalSwordRef.current.cooldownUntil > Date.now()
                        }
                        title={MAP_GUIDES.terminal.rules.join(" ")}
                      >
                        <span aria-hidden="true">⚔</span>
                        <b>SWORD · Q</b>
                        <small>
                          {terminalSwordRef.current.durability === 0
                            ? "BROKEN"
                            : `${terminalSwordRef.current.durability}/4 · ${Math.max(0, (terminalSwordRef.current.cooldownUntil - Date.now()) / 1000).toFixed(1)}s`}
                        </small>
                        <em className="pitch-katana-description">
                          FACING {terminalFacing < 0 ? "LEFT" : terminalFacing > 0 ? "RIGHT" : "FORWARD"} · HIT: RIVAL −1 HP · MISS: YOU −0.5 HP
                          <br />
                          EDGE WRAP:{" "}
                          {terminalWrapWaveRef.current === wave
                            ? "USED"
                            : "READY"}
                        </em>
                      </button>
                      <div className="terminal-facing-controls" role="group" aria-label="Terminal sword direction">
                        {([-1, 0, 1] as const).map((facing) => <button
                          type="button" key={facing}
                          aria-pressed={terminalFacing === facing}
                          disabled={!running || paused || wavePause || terminalSwordBusyRef.current}
                          onClick={() => changeTerminalFacing(facing)}
                        >{facing < 0 ? "Z · FACE LEFT" : facing > 0 ? "C · FACE RIGHT" : "X · FORWARD"}</button>)}
                      </div>
                      </>
                    )}
                  </div>
                  {abilityChoice?.kind === "lifeline-lane" && (
                    <div
                      className="ability-overlay"
                      role="dialog"
                      aria-modal="true"
                      aria-label="Choose a Rescue Hook lane"
                    >
                      <section className="ability-panel healer-panel">
                        <header>
                          <div>
                            <small>TIME STOPPED</small>
                            <b>RESCUE HOOK</b>
                          </div>
                        </header>
                        <div className="ability-panel-body">
                          <p className="ability-panel-note">
                            Choose any lane except your current lane. This zip
                            is immune to collisions.
                          </p>
                          <div
                            className="ability-lane-grid"
                            style={
                              {
                                "--lane-count": activeLaneCount,
                              } as CSSProperties
                            }
                          >
                            {getTrackLanes(activeLaneCount).map(
                              (targetLane) => (
                                <button
                                  key={targetLane}
                                  className={`ability-option ${targetLane === lane ? "current-lane" : ""}`}
                                  disabled={targetLane === lane}
                                  onClick={() => chooseLifelineLane(targetLane)}
                                >
                                  <span>{targetLane + 1}</span>
                                  <b>LANE {targetLane + 1}</b>
                                </button>
                              ),
                            )}
                          </div>
                        </div>
                      </section>
                    </div>
                  )}
                  {abilityChoice?.kind === "pacer-character" && (
                    <div
                      className="ability-overlay"
                      role="dialog"
                      aria-modal="true"
                      aria-label="Pass the baton"
                    >
                      <section className="ability-panel runner-panel">
                        <header>
                          <div>
                            <small>ONE LAST RELAY</small>
                            <b>PASS THE BATON</b>
                          </div>
                        </header>
                        <div className="ability-panel-body">
                          <p className="ability-panel-note">
                            Continue from this wave as any owned non-Runner
                            character.
                          </p>
                          <div className="ability-option-grid">
                            {pacerCharacterOptions.map((character) => (
                              <button
                                key={character.key}
                                className="ability-option"
                                onClick={() =>
                                  choosePacerCharacter(
                                    character.key as CharacterKey,
                                  )
                                }
                              >
                                <span>↗</span>
                                <span>
                                  <b>{character.name}</b>
                                  <small>
                                    {getCharacterClassKey(
                                      character.key,
                                    ).toUpperCase()}{" "}
                                    · {character.rarity.toUpperCase()} ·{" "}
                                    {
                                      CHARACTER_ABILITIES[
                                        character.key as CharacterKey
                                      ].name
                                    }
                                  </small>
                                  <em>
                                    {
                                      CHARACTER_ABILITIES[
                                        character.key as CharacterKey
                                      ].description
                                    }
                                  </em>
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </section>
                    </div>
                  )}
                  {abilityChoice?.kind === "oracle-prophecy" && (
                    <div
                      className="ability-overlay"
                      role="dialog"
                      aria-modal="true"
                      aria-label="Choose an Oracle prophecy"
                    >
                      <section className="ability-panel mythic-panel">
                        <header>
                          <div>
                            <small>{oracleCompleted} COMPLETED</small>
                            <b>CHOOSE THE NEXT PROPHECY</b>
                          </div>
                        </header>
                        <div className="ability-panel-body">
                          <p className="ability-panel-note">
                            Success gives the reward shown plus a permanent 5%
                            score bonus. Failure costs 1 HP and can be lethal.
                          </p>
                          <div className="ability-option-grid">
                            {oracleChoiceSets.map((choice) => (
                              <button
                                key={choice.join("-")}
                                className="ability-option reward"
                                onClick={() => chooseOracleProphecy(choice)}
                              >
                                <span>✦</span>
                                <span>
                                  <b>
                                    {choice
                                      .map((value) =>
                                        value.replace("-", " ").toUpperCase(),
                                      )
                                      .join(" + ")}
                                  </b>
                                  <small>
                                    {choice
                                      .map(
                                        (value, index) =>
                                          `${ORACLE_PROPHECY_COPY[value].condition} → ${index === 0 ? ORACLE_PROPHECY_COPY[value].reward : ORACLE_PROPHECY_COPY[value].reducedReward}`,
                                      )
                                      .join(" · ")}
                                  </small>
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </section>
                    </div>
                  )}
                  {abilityChoice?.kind === "oracle-passive" && (
                    <div
                      className="ability-overlay"
                      role="dialog"
                      aria-modal="true"
                      aria-label="Choose a Healer passive"
                    >
                      <section className="ability-panel mythic-panel">
                        <header>
                          <div>
                            <small>NEAR-DEATH REWARD</small>
                            <b>TAKE A HEALER PASSIVE</b>
                          </div>
                        </header>
                        <div className="ability-panel-body">
                          <div className="ability-option-grid">
                            {abilityChoice.options.map((characterKey) => {
                              const definition =
                                getCharacterDefinition(characterKey);
                              return (
                                <button
                                  key={characterKey}
                                  className="ability-option reward"
                                  onClick={() =>
                                    chooseOraclePassive(characterKey)
                                  }
                                >
                                  <span>+</span>
                                  <span>
                                    <b>{definition.name}</b>
                                    <small>
                                      {CHARACTER_ABILITIES[characterKey].name}
                                    </small>
                                    <em>
                                      {
                                        CHARACTER_ABILITIES[characterKey]
                                          .description
                                      }{" "}
                                      · KEEP FOR THIS RUN
                                    </em>
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </section>
                    </div>
                  )}
                  {abilityChoice?.kind === "mimic-passives" && (
                    <div
                      className="ability-overlay"
                      role="dialog"
                      aria-modal="true"
                      aria-label="Choose two passives for Mimic"
                    >
                      <section className="ability-panel mythic-panel">
                        <header>
                          <div>
                            <small>
                              {abilityChoice.selected.length}/2 SELECTED
                            </small>
                            <b>MIMIC · CHOOSE TWO PASSIVES</b>
                          </div>
                        </header>
                        <div className="ability-panel-body">
                          <p className="ability-panel-note">
                            Choose any two Rare-or-lower passive abilities. They
                            remain active for this{" "}
                            {isVersusRun ? "1v1 match" : "Endless run"}.
                          </p>
                          <div className="ability-option-grid">
                            {abilityChoice.options.map((characterKey) => {
                              const definition =
                                getCharacterDefinition(characterKey);
                              const selected =
                                abilityChoice.selected.includes(characterKey);
                              return (
                                <button
                                  key={characterKey}
                                  className={`ability-option reward ${selected ? "selected" : ""}`}
                                  onClick={() =>
                                    toggleMimicPassive(characterKey)
                                  }
                                >
                                  <span>{selected ? "✓" : "+"}</span>
                                  <span>
                                    <b>{definition.name}</b>
                                    <small>
                                      {CHARACTER_ABILITIES[characterKey].name}
                                    </small>
                                    <em>
                                      {
                                        CHARACTER_ABILITIES[characterKey]
                                          .description
                                      }
                                    </em>
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                          <button
                            className="ability-confirm"
                            disabled={abilityChoice.selected.length !== 2}
                            onClick={confirmMimicPassives}
                          >
                            USE THESE TWO PASSIVES
                          </button>
                        </div>
                      </section>
                    </div>
                  )}
                  {abilityChoice?.kind === "echo-passives" && (
                    <div
                      className="ability-overlay"
                      role="dialog"
                      aria-modal="true"
                      aria-label="Choose two passives for Echo"
                    >
                      <section className="ability-panel mythic-panel">
                        <header>
                          <div>
                            <small>
                              {abilityChoice.selected.length}/2 SELECTED ·{" "}
                              {ECHO_QUESTS[abilityChoice.quest].label}
                            </small>
                            <b>ECHO · CHOOSE TWO PASSIVES</b>
                          </div>
                        </header>
                        <div className="ability-panel-body">
                          <p className="ability-panel-note">
                            This Mirror quest is complete. Choose exactly two
                            eligible passives to keep for this run.
                          </p>
                          <div className="ability-option-grid">
                            {abilityChoice.options.map((characterKey) => {
                              const definition =
                                getCharacterDefinition(characterKey);
                              const selected =
                                abilityChoice.selected.includes(characterKey);
                              return (
                                <button
                                  key={characterKey}
                                  className={`ability-option reward ${selected ? "selected" : ""}`}
                                  onClick={() =>
                                    toggleEchoPassive(characterKey)
                                  }
                                >
                                  <span>{selected ? "✓" : "+"}</span>
                                  <span>
                                    <b>{definition.name}</b>
                                    <small>
                                      {CHARACTER_ABILITIES[characterKey].name}
                                    </small>
                                    <em>
                                      {
                                        CHARACTER_ABILITIES[characterKey]
                                          .description
                                      }
                                    </em>
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                          <button
                            className="ability-confirm"
                            disabled={abilityChoice.selected.length !== 2}
                            onClick={confirmEchoPassives}
                          >
                            LEARN THESE TWO PASSIVES
                          </button>
                        </div>
                      </section>
                    </div>
                  )}
                  {abilityChoice?.kind === "scribe-hazard" && (
                    <div
                      className="ability-overlay"
                      role="dialog"
                      aria-modal="true"
                      aria-label="Choose Scribe's capped hazard"
                    >
                      <section className="ability-panel mythic-panel">
                        <header>
                          <div>
                            <small>
                              NEXT WAVE · CAP{" "}
                              {getScribeHazardCap(abilityChoice.nextWave)}
                            </small>
                            <b>SCRIBE · CHOOSE A HAZARD</b>
                          </div>
                        </header>
                        <div className="ability-panel-body">
                          <p className="ability-panel-note">
                            The selected hazard can appear no more than this cap
                            during wave {abilityChoice.nextWave}.
                          </p>
                          <div className="ability-option-grid">
                            {abilityChoice.options.map((hazard) => (
                              <button
                                key={hazard}
                                className="ability-option reward"
                                onClick={() => chooseScribeHazard(hazard)}
                              >
                                <span>⌁</span>
                                <span>
                                  <b>{hazard.toUpperCase()}</b>
                                  <small>
                                    MAX{" "}
                                    {getScribeHazardCap(abilityChoice.nextWave)}{" "}
                                    SPAWN
                                    {getScribeHazardCap(
                                      abilityChoice.nextWave,
                                    ) === 1
                                      ? ""
                                      : "S"}
                                  </small>
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </section>
                    </div>
                  )}
                  {abilityChoice?.kind === "comet-remove" && (
                    <div
                      className="ability-overlay"
                      role="dialog"
                      aria-modal="true"
                      aria-label="Remove natural hazards with Comet"
                    >
                      <section className="ability-panel mythic-panel">
                        <header>
                          <div>
                            <small>
                              WAVE {abilityChoice.targetWave} · ATTACK COINS{" "}
                              {getDisplayedAttackPoints(versusPoints)}
                            </small>
                            <b>COMET DEFENSE</b>
                          </div>
                          <button
                            type="button"
                            className="ability-panel-close"
                            aria-label="Close Comet defense"
                            onClick={() => setAbilityChoice(null)}
                          >
                            ×
                          </button>
                        </header>
                        <div className="ability-panel-body">
                          <p className="ability-panel-note">
                            Remove natural hazards before they enter the next
                            wave. Rival-sent hazards cannot be removed.
                          </p>
                          <div className="ability-option-grid">
                            {abilityChoice.options.map((hazard) => {
                              const cost = getCometNaturalRemovalPrice(
                                hazard as
                                  | "barrel"
                                  | "log"
                                  | "snowflake"
                                  | "car"
                                  | "spikes"
                                  | "rock",
                                heatfeastState.consumed,
                              );
                              const queued =
                                cometRemovalQueueRef.current.wave ===
                                abilityChoice.targetWave
                                  ? (cometRemovalQueueRef.current.counts[
                                      hazard
                                    ] ?? 0)
                                  : 0;
                              return (
                                <button
                                  type="button"
                                  key={hazard}
                                  className="ability-option reward"
                                  disabled={versusPoints < cost}
                                  onClick={() =>
                                    void removeCometNaturalHazard(hazard)
                                  }
                                >
                                  <span>−</span>
                                  <span>
                                    <b>{hazard.toUpperCase()}</b>
                                    <small>
                                      {cost} COINS · {queued} QUEUED
                                    </small>
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </section>
                    </div>
                  )}
                  {gambitPanelOpen &&
                    activeCharacter === "trickster_gambit" && (
                      <div
                        className="ability-overlay"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Gambit card hand"
                      >
                        <section className="ability-panel gambit-panel">
                          <header>
                            <div>
                              <small>{gambitState.hand.length}/10 CARDS</small>
                              <b>COUNTING CARDS</b>
                            </div>
                            <button
                              type="button"
                              className="ability-panel-close"
                              onClick={closeGambitPanel}
                              aria-label="Close card hand"
                            >
                              ×
                            </button>
                          </header>
                          <div className="ability-panel-body">
                            <p className="ability-panel-note">
                              {gambitPendingDrawWaveRef.current > 0
                                ? `Select at least ${Math.max(1, gambitDiscardRequiredRef.current)} cards to discard so the next five can be drawn.`
                                : `BEST HAND · ${(evaluateGambitHand(gambitState.hand) ?? "none").replaceAll("-", " ").toUpperCase()}`}
                            </p>
                            <div className="gambit-card-grid">
                              {gambitState.hand.map((card: StandardCard) => {
                                const selected = gambitSelectedCards.includes(
                                  card.id,
                                );
                                const symbol =
                                  card.suit === "hearts"
                                    ? "♥"
                                    : card.suit === "diamonds"
                                      ? "♦"
                                      : card.suit === "clubs"
                                        ? "♣"
                                        : "♠";
                                return (
                                  <button
                                    type="button"
                                    key={card.id}
                                    className={`gambit-card ${selected ? "selected" : ""} ${card.suit}`}
                                    onClick={() => toggleGambitCard(card.id)}
                                  >
                                    <b>{card.rank}</b>
                                    <span>{symbol}</span>
                                    <small>
                                      {selected ? "DISCARD" : "KEEP"}
                                    </small>
                                  </button>
                                );
                              })}
                            </div>
                            {gambitRunReward && (
                              <p className="ability-panel-note">
                                ACTIVE REWARD · {gambitRunReward.label}
                              </p>
                            )}
                            <button
                              className="ability-confirm"
                              disabled={
                                gambitSelectedCards.length === 0 ||
                                (gambitPendingDrawWaveRef.current > 0 &&
                                  gambitSelectedCards.length <
                                    Math.max(
                                      1,
                                      gambitDiscardRequiredRef.current,
                                    ))
                              }
                              onClick={() => void confirmGambitDiscard()}
                            >
                              DISCARD {gambitSelectedCards.length || "SELECTED"}
                            </button>
                          </div>
                        </section>
                      </div>
                    )}
                  {hexVoid && activeCharacter === "trickster_hex" && (
                    <div
                      className="ability-overlay hex-void-overlay"
                      role="dialog"
                      aria-modal="true"
                      aria-label="Hex Void Realm"
                    >
                      <section className="ability-panel mythic-panel hex-void-panel">
                        <header>
                          <div>
                            <small>
                              {(hexVoid.remaining / 1000).toFixed(1)} SECONDS ·
                              WAVE CLOCK PAUSED
                            </small>
                            <b>
                              {hexVoid.encounter === "hades"
                                ? "HADES · VOID BOSS"
                                : "THE VOID REALM"}
                            </b>
                          </div>
                        </header>
                        <div className="ability-panel-body">
                          {hexVoid.encounter === "damned" ? (
                            <>
                              <p className="ability-panel-note">
                                Collect up to {HEX_DAMNATION_PER_VOID_CAP}{" "}
                                Damned before the realm closes. Each one
                                permanently adds 1 Damnation this run.
                              </p>
                              <button
                                type="button"
                                className="void-target damned-target"
                                disabled={
                                  hexVoid.collected >=
                                  HEX_DAMNATION_PER_VOID_CAP
                                }
                                onClick={collectVoidTarget}
                              >
                                <span aria-hidden="true">◆</span>
                                <b>
                                  {hexVoid.collected >=
                                  HEX_DAMNATION_PER_VOID_CAP
                                    ? "VOID LIMIT REACHED"
                                    : "COLLECT DAMNED"}
                                </b>
                                <small>
                                  {hexVoid.collected}/
                                  {HEX_DAMNATION_PER_VOID_CAP} COLLECTED ·{" "}
                                  {hexState.damnation} TOTAL DAMNATION
                                </small>
                              </button>
                            </>
                          ) : (
                            <>
                              <p className="ability-panel-note">
                                Match {HEX_HADES_REQUIRED_DODGES} runes before
                                the realm closes. Hades attacks every{" "}
                                {HEX_HADES_DODGE_INTERVAL_MS / 1000} seconds;{" "}
                                {HEX_HADES_MAX_MISSES} misses end the fight.
                              </p>
                              <div className="void-target hades-target">
                                <span aria-hidden="true">♆</span>
                                <b>
                                  {hexVoid.hadesDodges >=
                                  HEX_HADES_REQUIRED_DODGES
                                    ? "HADES EXPOSED"
                                    : `DODGE · ${hexVoid.hadesPrompt}`}
                                </b>
                                <small>
                                  {hexVoid.hadesDodges}/
                                  {HEX_HADES_REQUIRED_DODGES} DODGES ·{" "}
                                  {hexVoid.hadesMisses}/{HEX_HADES_MAX_MISSES}{" "}
                                  MISSES
                                </small>
                              </div>
                              <div className="ability-key-sequence">
                                {HEX_HADES_RUNES.map((rune) => (
                                  <button
                                    type="button"
                                    key={rune}
                                    className={`ability-option ${hexVoid.hadesPrompt === rune ? "selected" : ""}`}
                                    disabled={
                                      hexVoid.hadesDodges >=
                                        HEX_HADES_REQUIRED_DODGES ||
                                      Date.now() < hexVoid.hadesNextDodgeAt
                                    }
                                    onClick={() => submitHexHadesInput(rune)}
                                  >
                                    <kbd>{rune}</kbd>
                                  </button>
                                ))}
                              </div>
                              <button
                                className="ability-confirm"
                                disabled={
                                  hexVoid.hadesDodges <
                                  HEX_HADES_REQUIRED_DODGES
                                }
                                onClick={defeatHexHades}
                              >
                                DESTROY THE VOID REALM
                              </button>
                            </>
                          )}
                        </div>
                      </section>
                    </div>
                  )}
                  {pulseGame && (
                    <div
                      className="ability-overlay"
                      role="dialog"
                      aria-modal="true"
                      aria-label="Last Pulse timed key challenge"
                    >
                      <section className="ability-panel healer-panel">
                        <header>
                          <div>
                            <small>
                              {(pulseGame.remaining / 1000).toFixed(1)} SECONDS
                              LEFT
                            </small>
                            <b>LAST PULSE · {pulseGame.hits} HITS</b>
                          </div>
                        </header>
                        <div className="ability-panel-body">
                          <p className="ability-panel-note">
                            Press or tap the highlighted key. 10 = 1 HP · 20 = 2
                            HP · 30 = FULL HP.
                          </p>
                          <div className="ability-key-sequence">
                            {(["A", "S", "D", "F"] as const).map((key) => (
                              <button
                                key={key}
                                className={`ability-option ${pulseGame.prompt === key ? "selected" : ""}`}
                                onClick={() => {
                                  if (pulseGame.prompt !== key) return;
                                  setPulseGame((current) =>
                                    current
                                      ? {
                                          ...current,
                                          hits: current.hits + 1,
                                          prompt: (
                                            ["A", "S", "D", "F"] as const
                                          ).filter(
                                            (nextKey) => nextKey !== key,
                                          )[Math.floor(Math.random() * 3)],
                                        }
                                      : current,
                                  );
                                }}
                              >
                                <kbd>{key}</kbd>
                              </button>
                            ))}
                          </div>
                        </div>
                      </section>
                    </div>
                  )}
                  {museGame && (
                    <div
                      className="ability-overlay muse-rhythm-overlay"
                      role="dialog"
                      aria-modal="true"
                      aria-label="Muse rhythm challenge"
                    >
                      <section className="ability-panel muse-rhythm-panel">
                        <div className="muse-equalizer" aria-hidden="true">
                          {Array.from({ length: 12 }, (_, index) => (
                            <i key={index} />
                          ))}
                        </div>
                        <header>
                          <div>
                            <small>
                              {(museGame.remaining / 1000).toFixed(1)} SECONDS
                              LEFT
                            </small>
                            <b>
                              RHYTHM BREAK · {museGame.hits}/
                              {MUSE_RHYTHM_MAX_HITS} HITS
                            </b>
                          </div>
                        </header>
                        <div className="ability-panel-body">
                          <p className="ability-panel-note">
                            Press or tap the glowing note. Reach at most{" "}
                            {MUSE_RHYTHM_MAX_HITS} hits before the{" "}
                            {MUSE_RHYTHM_DURATION_MS / 1000}-second Muse set
                            ends. Accuracy unlocks permanent run buffs.
                          </p>
                          <div className="ability-key-sequence">
                            {(["A", "S", "D", "F"] as const).map((key) => (
                              <button
                                key={key}
                                disabled={museGame.hits >= MUSE_RHYTHM_MAX_HITS}
                                className={`ability-option ${museGame.prompt === key ? "selected" : ""}`}
                                onClick={() => submitMuseInput(key)}
                              >
                                <kbd>{key}</kbd>
                              </button>
                            ))}
                          </div>
                          <p className="ability-panel-note">
                            ACCURACY ·{" "}
                            {museGame.attempts > 0
                              ? Math.round(
                                  (museGame.hits / museGame.attempts) * 100,
                                )
                              : 0}
                            %
                          </p>
                        </div>
                      </section>
                    </div>
                  )}
                  {!running && (
                    <div className="overlay">
                      <p>
                        {waitingForVersusResult
                          ? "YOUR RUN IS COMPLETE"
                          : over
                            ? "RUN OVER"
                            : "FIVE LANES. NO BRAKES."}
                      </p>
                      <h1>
                        {waitingForVersusResult
                          ? "RIVAL STILL RUNNING"
                          : over && isVersusRun && versusResult
                            ? versusResult
                            : over
                              ? `${score.toLocaleString()} POINTS`
                              : "DODGE. DASH. SURVIVE."}
                      </h1>
                      {isOnlineVersus &&
                        (waitingForVersusResult ||
                          versusPhase === "finished") && (
                          <div
                            className="versus-final-scoreboard"
                            role="status"
                          >
                            <span>
                              <small>YOUR FINAL SCORE</small>
                              <b>{score.toLocaleString()}</b>
                            </span>
                            <strong>VS</strong>
                            <span>
                              <small>{versusOpponent}</small>
                              <b>{versusOpponentScore.toLocaleString()}</b>
                            </span>
                            <em>
                              {waitingForVersusResult
                                ? "The second runner to finish receives +5% and +500, then the final scores decide the match."
                                : "Final scores include the +5% and +500 second-finish bonus. Equal scores go to the second finisher."}
                            </em>
                          </div>
                        )}
                      {over && !guest && !isVersusRun && (
                        <div className="run-xp-summary" role="status">
                          {runXpError ? "SAVE PENDING" : runXpTotal === null
                            ? "SAVING XP…"
                            : `+${runXpTotal.toLocaleString()} XP · SCORE + GEMS`}
                          {runXpError && <button type="button" onClick={() => {
                            progressionAwardedRunIdRef.current = null;
                            setRunXpError(false);
                            setProgressionRunVersion((value) => value + 1);
                          }}>RETRY XP SAVE</button>}
                        </div>
                      )}
                      {!over && (
                        <div className="mode-select">
                          <button
                            className={mode === "normal" ? "selected" : ""}
                            aria-pressed={mode === "normal"}
                            onClick={() => setEndlessMode("normal")}
                          >
                            <b>NORMAL</b>
                            <small>
                              Selected class HP, healing, damage, and score
                              rules apply
                            </small>
                          </button>
                          <button
                            className={mode === "hard" ? "selected" : ""}
                            aria-pressed={mode === "hard"}
                            onClick={() => setEndlessMode("hard")}
                          >
                            <b>HARDCORE</b>
                            <small>3 glass hearts · no healing · 1.5× score</small>
                          </button>
                          <button
                            className={mode === "hardcore" ? "selected" : ""}
                            aria-pressed={mode === "hardcore"}
                            onClick={() => setEndlessMode("hardcore")}
                          >
                            <b>IMPOSSIBLE</b>
                            <small>
                              Ace only · 1 HP · no healing · 2× score before
                              Ace’s score bonus
                            </small>
                          </button>
                        </div>
                      )}
                      {!waitingForVersusResult && (
                        <button
                          onClick={isVersusRun ? backToMenu : () => reset()}
                        >
                          {isVersusRun
                            ? "RETURN TO 1V1 HUB"
                            : over
                              ? "RUN AGAIN"
                              : "START RUN"}{" "}
                          <span>→</span>
                        </button>
                      )}
                      {over && !isVersusRun && (
                        <button className="back-menu" onClick={backToMenu}>
                          BACK TO MENU
                        </button>
                      )}
                      {!waitingForVersusResult && (
                        <small>← → / A D / SWIPE OR TAP A LANE</small>
                      )}
                    </div>
                  )}
                  {versusPhase === "intermission" &&
                    versusIntermissionReady && (
                      <div
                        className="overlay versus-intermission"
                        aria-busy={versusCountdown <= 0}
                      >
                        <p>NEXT WAVE IN</p>
                        <h1>{versusCountdown}</h1>
                        {activeMapId === "terminal" ? (
                          <strong>SHARED COURSE · NO ARMORY</strong>
                        ) : (
                          <strong>
                            ATTACK COINS: ◉{" "}
                            {getDisplayedAttackPoints(versusPoints)}
                          </strong>
                        )}
                        <span
                          className="versus-shop-state"
                          role="status"
                          aria-live="polite"
                        >
                          {versusCountdown <= 0
                            ? "STARTING NEXT WAVE…"
                            : activeMapId === "terminal"
                              ? "NEXT METRO WAVE"
                              : "ARMORY OPEN"}
                        </span>
                        <div className="attack-grid">
                          {VERSUS_ATTACKS.filter((attack) =>
                            getAvailableAttacks(activeMapId).includes(
                              attack.kind,
                            ),
                          ).map((attack) => {
                            const priorBought = countPriorAttackPurchases(attackPurchaseCounts);
                            const basePrice =
                              getAttackPointCost(
                                activeMapId,
                                attack.kind,
                                priorBought,
                              ) ?? Infinity;
                            const offer =
                              activeCharacter === "runner_comet"
                                ? getCometSendPurchase(
                                    basePrice,
                                    1,
                                    heatfeastState.consumed,
                                  )
                                : { price: basePrice, amount: 1 };
                            return (
                              <button
                                key={attack.kind}
                                disabled={
                                  !versusIntermissionReady ||
                                  versusCountdown <= 0 ||
                                  versusAttackBusy ||
                                  versusPoints < offer.price ||
                                  !canPurchaseAttack(activeMapId, attack.kind, attackPurchaseCounts)
                                }
                                onClick={() =>
                                  void sendVersusAttack(attack.kind)
                                }
                                aria-label={`Send ${offer.amount} ${attack.label} for ${offer.price} attack coins`}
                              >
                                <span aria-hidden="true">{attack.icon}</span>
                                {attack.label} ×{offer.amount}{" "}
                                <small>
                                  {offer.price} COINS · {attack.description}
                                </small>
                              </button>
                            );
                          })}
                        </div>
                        {activeMapId === "terminal" ? (
                          <small>
                            Melons give 50% more score. Extra melons replacing attack coins give another 40%. Heal 0.5 HP after each
                            wave.
                          </small>
                        ) : (
                          <small>
                            Each track coin adds{" "}
                            {getAttackPointsForCoin(activeMapId)} attack points.{" "}
                            {activeMapRules.waveAttackReward.kind === "fixed"
                              ? `Completing the wave adds ${activeMapRules.waveAttackReward.points}.`
                              : "The mushroom winner gets 14; a tie gives both players 7."}{" "}
                            Purchased hazards trickle into {versusOpponent}
                            &apos;s next wave between natural obstacles, with a
                            clear escape route.
                          </small>
                        )}
                        {versusResult && (
                          <div
                            className="versus-message"
                            role="status"
                            aria-live="polite"
                          >
                            {versusResult}
                          </div>
                        )}
                      </div>
                    )}
                  {running && paused && pauseMenuOpen && !isOnlineVersus && (
                    <div
                      className="overlay compact pause-overlay"
                      role="dialog"
                      aria-modal="true"
                      aria-label="Pause menu"
                    >
                      <section className="pause-menu">
                        <p>RUN PAUSED</p>
                        <h1>PAUSED</h1>
                        <div className="soundtrack-picker">
                          <h2>SOUNDTRACK</h2>
                          <div className="soundtrack-grid">
                            {SOUNDTRACKS.map((track) => (
                              <button
                                key={track.id}
                                className={
                                  soundtrack === track.id ? "selected" : ""
                                }
                                onClick={() => chooseSoundtrack(track.id)}
                                aria-pressed={soundtrack === track.id}
                              >
                                <span aria-hidden="true">{track.icon}</span>
                                <b>{track.name}</b>
                                <small>{track.description}</small>
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="audio-controls">
                          <label>
                            <span>
                              <b>MUSIC</b>
                              <output>
                                {musicVolume === 0
                                  ? "MUTED"
                                  : `${Math.round(musicVolume * 100)}%`}
                              </output>
                            </span>
                            <input
                              type="range"
                              min="0"
                              max="1"
                              step="0.05"
                              value={musicVolume}
                              onInput={(event) =>
                                changeMusicVolume(
                                  Number(event.currentTarget.value),
                                )
                              }
                              aria-label="Music volume"
                            />
                          </label>
                          <label>
                            <span>
                              <b>SFX</b>
                              <output>
                                {sfxVolume === 0
                                  ? "MUTED"
                                  : `${Math.round(sfxVolume * 100)}%`}
                              </output>
                            </span>
                            <input
                              type="range"
                              min="0"
                              max="1"
                              step="0.05"
                              value={sfxVolume}
                              onInput={(event) =>
                                changeSfxVolume(
                                  Number(event.currentTarget.value),
                                )
                              }
                              aria-label="SFX volume"
                            />
                          </label>
                        </div>
                        {!guest && <p className="account-preferences-status" role={accountPreferences.status === "error" ? "alert" : "status"} data-tone={accountPreferences.status === "error" ? "error" : "status"}>
                          {accountPreferences.status === "error" ? accountPreferences.error : accountPreferences.status === "saved" ? (accountPreferences.value.revision === 0 ? "Account audio defaults." : "Audio saved to your account.") : "Saving account audio settings…"}
                          {accountPreferences.status === "error" && <button onClick={accountPreferences.retry}>RETRY SAVE</button>}
                        </p>}
                        <div className="pause-actions">
                          <button onClick={resumeFromPause}>
                            KEEP RUNNING
                          </button>
                          <button
                            className="pause-home"
                            onClick={returnHomeFromPause}
                          >
                            RETURN HOME
                          </button>
                        </div>
                      </section>
                    </div>
                  )}
                </div>
                <footer>
                  <button onClick={() => move(-1,"touch")} aria-label="Move left">
                    ←
                  </button>
                  <p>
                    <b>SWITCH LANES</b>
                    <small>Use arrows, A / D, swipe, or tap a lane</small>
                  </p>
                  <button onClick={() => move(1,"touch")} aria-label="Move right">
                    →
                  </button>
                  {overhaulRef.current?.split?<><button aria-label="Move second half left" onClick={()=>{overhaulRef.current?.moveSecond(-1);setAbilityStateVersion(v=>v+1);}}>II ←</button><button aria-label="Move second half right" onClick={()=>{overhaulRef.current?.moveSecond(1);setAbilityStateVersion(v=>v+1);}}>II →</button></>:null}
                  <div
                    className={`health ${mode !== "normal" ? "glass" : ""}`}
                    aria-label={`${getDisplayedHearts(hearts)} displayed hearts`}
                  >
                    {activeCharacter==="tank_knight" ? <span className="knight-numeric-health">{Math.round(hearts*2)/2} HP</span> : Array.from(
                      { length: Math.ceil(maxHearts) },
                      (_, n) => n,
                    ).map((n) => {
                      const displayedHearts = getDisplayedHearts(hearts);
                      const visibleHeartCount = Math.ceil(displayedHearts);
                      const visibleOvercharges = Math.min(
                        relayChargesRef.current,
                        visibleHeartCount,
                      );
                      const overcharged =
                        hasCharacterAbility("runner_relay") &&
                        n >= visibleHeartCount - visibleOvercharges &&
                        n < visibleHeartCount;
                      const fillClass =
                        displayedHearts - n >= 1
                          ? ""
                          : displayedHearts - n > 0
                            ? "partial"
                            : "lost";
                      return (
                        <span
                          key={n}
                          className={`heart-slot${overcharged ? " overcharged" : ""}`}
                        >
                          <span className={`heart-glyph ${fillClass}`}>♥</span>
                          {overcharged && <i aria-hidden="true">↯</i>}
                        </span>
                      );
                    })}
                  </div>
                  <button
                    className="pause"
                    disabled={
                      !running || isOnlineVersus || (paused && !pauseMenuOpen)
                    }
                    onClick={toggleManualPause}
                    aria-label={pauseMenuOpen ? "Resume" : "Pause"}
                  >
                    {isOnlineVersus ? "⚔" : pauseMenuOpen ? "▶" : "Ⅱ"}
                  </button>
                </footer>
              </>
            )}
          </section>
        )}
        {updateLogOpen && (
          <div className="report-backdrop update-log-backdrop">
            <section
              className="update-log-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="update-log-title"
            >
              <button
                className="report-close"
                aria-label="Close update log"
                onClick={() => {
                  setUpdateLogOpen(false);
                  setPaused(false);
                }}
              >
                ×
              </button>
              <header className="update-log-heading">
                <p>WHAT CHANGED</p>
                <h2 id="update-log-title">UPDATE LOG</h2>
                <small>All updates, newest first. Update 1 is the original release.</small>
              </header>
              <div className="update-log-list">
                {getRecentUpdates().map((entry, index) => (
                  <article
                    key={entry.id}
                    className={index === 0 ? "latest" : ""}
                  >
                    <header>
                      <span>{entry.version}</span>
                      <div>
                        <h3>{entry.title}</h3>
                        <time dateTime={entry.publishedAt}>
                          {new Date(entry.publishedAt).toLocaleString([], {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </time>
                      </div>
                      {index === 0 && <b>NEW</b>}
                    </header>
                    <ul>
                      {entry.changes.map((change) => (
                        <li key={change}>{change}</li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </section>
          </div>
        )}
        {(settingsOpen || usernameRequired) && !guest && (
          <div className="report-backdrop" role="dialog" aria-modal="true">
            <section className="settings-modal">
              {!usernameRequired && (
                <button
                  className="report-close"
                  onClick={() => {
                    setSettingsOpen(false);
                    setPaused(false);
                  }}
                >
                  ×
                </button>
              )}
              <p>PLAYER SETTINGS</p>
              <h2>{usernameRequired ? "CHOOSE A USERNAME" : "SETTINGS"}</h2>
              {usernameRequired && (
                <div className="required-note">
                  A username is required before you can play.
                </div>
              )}

              <AccountPreferencesPanel name={username || userEmail || "?"} state={accountPreferences}
                onChange={accountPreferences.update} onRetry={accountPreferences.retry} hasRecovery={hasLegacyAudio}
                onRecover={() => {
                  try {
                    const saved = JSON.parse(window.localStorage.getItem(AUDIO_PREFERENCES_KEY) || "null");
                    if (saved && ["energetic", "jazz", "calm"].includes(saved.soundtrack) &&
                        Number.isFinite(saved.musicVolume) && Number.isFinite(saved.sfxVolume)) {
                      accountPreferences.update({ soundtrack: saved.soundtrack,
                        musicVolume: Math.max(0, Math.min(1, saved.musicVolume)), sfxVolume: Math.max(0, Math.min(1, saved.sfxVolume)) });
                    }
                  } catch { /* Preserve unowned recovery bytes; never replace account data automatically. */ }
                }}/>
              <a className="settings-action pixel-link-note" href="/connect/pixel-pulse?mode=link">
                LINK ACCOUNT TO PIXEL PULSE <small>HIGHLY RECOMMENDED</small>
              </a>
              {pixelLinked && <p className="pixel-link-confirmed">Already connected. Your existing account and progress are preserved.</p>}
              {pixelLinked ? (
                <div className="pixel-linked-settings">
                  <b>PIXEL PULSE · {username}</b>
                  <p>
                    Your shared username and password are managed on Pixel
                    Pulse.
                  </p>
                  <a
                    href="https://pixel-pulse-websites.vercel.app/"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    OPEN PIXEL PULSE
                  </a>
                </div>
              ) : usernameRequired || editUsername ? (
                <form onSubmit={saveUsername}>
                  <label>
                    USERNAME
                    <input
                      value={usernameInput}
                      onChange={(e) => setUsernameInput(e.target.value)}
                      minLength={3}
                      maxLength={20}
                      pattern="[A-Za-z0-9_]+"
                      placeholder="3-20 letters, numbers, underscores"
                      required
                    />
                  </label>
                  {usernameStatus && (
                    <div className="report-status" data-tone={accountNoticeTone(usernameStatus)} role={accountNoticeTone(usernameStatus) === "error" ? "alert" : "status"}>{usernameStatus}</div>
                  )}
                  <button>SAVE USERNAME</button>
                  {!usernameRequired && (
                    <button
                      type="button"
                      className="settings-cancel"
                      onClick={() => setEditUsername(false)}
                    >
                      CANCEL
                    </button>
                  )}
                </form>
              ) : (
                <button
                  className="settings-action"
                  onClick={() => {
                    setEditUsername(true);
                    setUsernameStatus("");
                  }}
                >
                  CHANGE USERNAME
                </button>
              )}
              {!usernameRequired && (
                <>
                  {pixelLinked ? null : editPassword ? (
                    <form onSubmit={changePassword}>
                      <label>
                        CURRENT PASSWORD
                        <input
                          id="current-password"
                          name="current-password"
                          autoComplete="current-password"
                          type="password"
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          minLength={8}
                          required
                        />
                      </label>
                      <label>
                        NEW PASSWORD
                        <input
                          id="new-password"
                          name="new-password"
                          autoComplete="new-password"
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          minLength={8}
                          required
                        />
                      </label>
                      {passwordStatus && (
                        <div className="report-status" data-tone={accountNoticeTone(passwordStatus)} role={accountNoticeTone(passwordStatus) === "error" ? "alert" : "status"}>{passwordStatus}</div>
                      )}
                      <button>SAVE NEW PASSWORD</button>
                      <button
                        type="button"
                        className="forgot-settings"
                        disabled={passwordResetBusy}
                        onClick={() =>
                          sendPasswordReset(userEmail || "", setPasswordStatus)
                        }
                      >
                        {passwordResetBusy
                          ? "Sending…"
                          : "Forgot password?"}
                      </button>
                      <button
                        type="button"
                        className="settings-cancel"
                        onClick={() => {
                          setCurrentPassword("");
                          setNewPassword("");
                          setEditPassword(false);
                        }}
                      >
                        CANCEL
                      </button>
                    </form>
                  ) : (
                    <button
                      className="settings-action"
                      onClick={() => {
                        setEditPassword(true);
                        setPasswordStatus("");
                      }}
                    >
                      CHANGE PASSWORD
                    </button>
                  )}
                  {(playerAccess?.active_bans?.length ?? 0) > 0 && (
                    <div className="settings-appeal">
                      <h3>APPEAL A BAN</h3>
                      {myBanAppeal?.appeal?.status === "pending" ? (
                        <div className="appeal-pending" role="status">
                          <b>APPEAL PENDING</b>
                          <span>
                            Sent{" "}
                            {new Date(
                              myBanAppeal.appeal.created_at,
                            ).toLocaleString()}
                          </span>
                          <p>{myBanAppeal.appeal.player_note}</p>
                        </div>
                      ) : myBanAppeal && !myBanAppeal.can_appeal ? (
                        <div className="appeal-denied" role="status">
                          <b>
                            APPEAL{" "}
                            {myBanAppeal.appeal?.status?.toUpperCase() ??
                              "SENT"}
                          </b>
                          {myBanAppeal.appeal?.admin_note && (
                            <p>{myBanAppeal.appeal.admin_note}</p>
                          )}
                        </div>
                      ) : (
                        <form onSubmit={submitBanAppeal}>
                          <label>
                            YOUR NOTE
                            <textarea
                              value={appealNote}
                              onChange={(event) =>
                                setAppealNote(event.target.value)
                              }
                              minLength={10}
                              maxLength={1500}
                              placeholder="Explain why this ban should be reviewed…"
                              required
                            />
                          </label>
                          <small>{appealNote.length}/1500</small>
                          <button disabled={appealBusy}>
                            {appealBusy ? "SENDING…" : "SUBMIT APPEAL"}
                          </button>
                        </form>
                      )}
                      {appealStatus && (
                        <div className="report-status" role="status">
                          {appealStatus}
                        </div>
                      )}
                    </div>
                  )}
                  <div className="settings-report">
                    <h3>REPORT AN ISSUE</h3>
                    <form onSubmit={submitReport}>
                      <label>
                        TYPE
                        <select
                          value={reportType}
                          onChange={(e) => setReportType(e.target.value)}
                        >
                          <option>Bug</option>
                          <option>Gameplay problem</option>
                          <option>Account problem</option>
                          <option>Suggestion</option>
                          <option>Other</option>
                        </select>
                      </label>
                      <label>
                        DETAILS
                        <textarea
                          value={reportMessage}
                          onChange={(e) => setReportMessage(e.target.value)}
                          minLength={10}
                          maxLength={1500}
                          required
                        />
                      </label>
                      {reportStatus && (
                        <div className="report-status">{reportStatus}</div>
                      )}
                      <button disabled={reportBusy}>
                        {reportBusy ? "SENDING…" : "SEND REPORT"}
                      </button>
                    </form>
                  </div>
                </>
              )}
              {!usernameRequired && (
                <button className="signout-settings" onClick={signOut}>
                  SIGN OUT
                </button>
              )}
            </section>
          </div>
        )}
        {shopOpen && (
          <div className="report-backdrop">
            <section
              className="powerup-modal extraction-shop-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="extraction-shop-title"
            >
              <button
                className="report-close"
                aria-label="Close extraction shop"
                disabled={extractBusy}
                onClick={() => {
                  setShopOpen(false);
                  setPaused(false);
                  setExtractResults([]);
                  setShopStatus("");
                  setExtractAnimation("idle");
                  setExtractingOption(null);
                }}
              >
                ×
              </button>
              <p>GEM SHOP</p>
              <h2 id="extraction-shop-title">EXTRACTION SHOP</h2>
              <ExtractionBoxCards
                level={playerProgression.level}
                gems={gems}
                busy={extractBusy}
                quantities={extractQuantities}
                extracting={extractingOption}
                setQuantities={setExtractQuantities}
                onOpen={(option) => void extract(option)}
              />
              <p className="box-duplicate-note">
                Duplicates give Stardust. Spend it on the exact Skyway item you want.
              </p>
              {masteries.error&&<p role="status">{masteries.error}</p>}
              <div ref={extractFeedbackRef} className="extract-feedback">
                {extractAnimation !== "idle" && extractingOption ? (
                  <div
                    className={`extract-opening-stage ${extractAnimation} ${extractingOption}`}
                  >
                    <div
                      className={`opening-crate${extractQuantities[extractingOption] > 1 ? " multi" : ""}`}
                      aria-hidden="true"
                    >
                      <span className="opening-lid" />
                      <span className="opening-body">◇</span>
                      <i />
                      <i />
                      <i />
                    </div>
                    <strong>
                      {extractAnimation === "shaking"
                        ? "OPENING BOXES…"
                        : "ITEMS REVEALED!"}
                    </strong>
                  </div>
                ) : extractResults.length > 0 ? (
                  <section
                    className="extract-new-panel"
                    aria-labelledby="extract-new-title"
                  >
                    <header>
                      <b id="extract-new-title">NEW THIS OPEN</b>
                      <small>{newExtractResults.length} ADDED</small>
                    </header>
                    {newExtractResults.length > 0 ? (
                      <div
                        className={`extract-results new-extract-results${newExtractResults.length > 1 ? " bundle" : ""}`}
                      >
                        {newExtractResults.map((item) => (
                          <span
                            key={item.item_key}
                            className={`${item.rarity}${item.draw_profile === "legendary" ? " legendary-roll" : ""}`}
                          >
                            <b>{item.rarity}</b>
                            {item.display_name ??
                              item.item_key.replaceAll("_", " ")}
                            <small>
                              NEW{" "}
                              {item.item_type === "character"
                                ? "CHARACTER"
                                : `${item.item_type.toUpperCase()} COSMETIC`}
                            </small>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="extract-no-new">
                        NO NEW ITEMS — ALL PULLS WERE DUPLICATES
                      </p>
                    )}
                  </section>
                ) : null}
              </div>
              <strong className="shop-balance">
                ♦ {gems} GEMS · ✧ {stardust} STARDUST
              </strong>
              {shopStatus && (
                <div className="report-status" role="status" aria-live="polite">
                  {shopStatus}
                </div>
              )}
            </section>
          </div>
        )}
        {inventoryOpen && (
          <div className="report-backdrop inventory-backdrop">
            <section
              className="inventory-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="inventory-title"
            >
              <button
                className="report-close"
                aria-label="Close inventory"
                onClick={() => {
                  setInventoryOpen(false);
                  setPaused(false);
                }}
              >
                ×
              </button>
              <header className="inventory-heading">
                <div>
                  <p>COLLECTION + LOADOUT</p>
                  <h2 id="inventory-title">INVENTORY</h2>
                </div>
                <strong>
                  {guest ? "GUEST COLLECTION" : `${unlocks.length} UNLOCKS`}
                </strong>
              </header>
              <label className="endless-randomizer"><input type="checkbox" checked={masteries.randomizer} disabled={guest||running||masteries.busy} onChange={event=>void masteries.randomize(event.target.checked)}/> Random owned character when starting Endless</label>
              <div className="inventory-directory" aria-hidden="true">
                <span>01 OBSTACLE</span>
                {INVENTORY_CLASSES.map(({ label }, classIndex) => (
                  <span key={label}>
                    0{classIndex + 2} {label}
                  </span>
                ))}
              </div>
              <div className="inventory-scroll">
                {!guest && (
                  <section className="inventory-direct-unlock">
                    <header>
                      <div>
                        <small>CHOOSE EXACTLY WHAT YOU WANT</small>
                        <h3>STARDUST UNLOCK</h3>
                      </div>
                      <strong>✧ {stardust} STARDUST</strong>
                    </header>
                    <p className="direct-unlock-note">
                      Stardust unlocks exact Skyway items of any rarity. Direct unlocks never cost Gems.
                    </p>
                    {directPurchaseItem ? (
                      <div className="direct-unlock-picker">
                        <label>
                          LOCKED ITEM
                          <select
                            value={directPurchaseItem.item_key}
                            disabled={directPurchaseBusy}
                            onChange={(event) => {
                              setDirectPurchaseKey(event.target.value);
                              setInventoryStatus("");
                            }}
                          >
                            {lockedCatalogItems.map((item) => (
                              <option key={item.item_key} value={item.item_key}>
                                {(
                                  item.display_name ?? item.item_key
                                ).toUpperCase()}{" "}
                                · {item.item_type.toUpperCase()} ·{" "}
                                {item.item_type === "character" ? `${item.rarity.toUpperCase()} · ` : ""}✧{" "}
                                {directUnlockCost(item.rarity, item.item_type)}
                              </option>
                            ))}
                          </select>
                        </label>
                        <p className="direct-unlock-description">
                          {directPurchaseDescription}
                        </p>
                        <button
                          type="button"
                          disabled={
                            directPurchaseBusy ||
                            directPurchaseCost === null ||
                            stardust < directPurchaseCost
                          }
                          onClick={() => void purchaseCatalogItem()}
                        >
                          {directPurchaseBusy
                            ? "UNLOCKING…"
                            : `UNLOCK FOR ✧ ${directPurchaseCost}`}
                        </button>
                      </div>
                    ) : (
                      <p className="direct-unlock-complete">
                        ALL DIRECT-PURCHASE ITEMS ARE ALREADY UNLOCKED. MORE
                        ITEMS MAY STILL BE AVAILABLE IN BOXES.
                      </p>
                    )}
                  </section>
                )}
                <details
                  className="inventory-section inventory-obstacles"
                  id="inventory-obstacle"
                >
                  <summary className="inventory-section-heading">
                    <span className="inventory-section-number">01</span>
                    <span className="inventory-section-copy">
                      <strong>OBSTACLE</strong>
                      <small>
                        Equip a collected look across hazards, or change the
                        track around them.
                      </small>
                    </span>
                  </summary>
                  <details className="inventory-subsection">
                    <summary className="inventory-subsection-heading">
                      <span>
                        <b>OBSTACLE LOOKS</b>
                        <small>
                          Visual styles for barrels, logs, rocks, and spikes.
                          Gameplay and hit boxes never change.
                        </small>
                      </span>
                      <em>{ownedObstacleCosmetics.length}</em>
                    </summary>
                    <div
                      className={`inventory-obstacle-preview obstacle-${obstacleCosmetic || "default"}`}
                      aria-hidden="true"
                    >
                      {(["barrel", "log", "rock", "spikes"] as Kind[]).map(
                        (kind) => (
                          <span key={kind} className={`preview-${kind}`}>
                            <Obstacle kind={kind} />
                          </span>
                        ),
                      )}
                    </div>
                    <div className="inventory-cosmetic-grid">
                      <button
                        className={`default-look${
                          obstacleCosmetic === "" ? " equipped" : ""
                        }`}
                        onClick={() => void equipDefaultCosmetic("obstacle")}
                      >
                        <span className="cosmetic-swatch">◆</span>
                        <b>default obstacles</b>
                        <small>
                          INCLUDED
                          {obstacleCosmetic === "" ? " · EQUIPPED" : ""}
                        </small>
                      </button>
                      {ownedObstacleCosmetics.length === 0 ? (
                        <div className="inventory-empty">
                          {guest
                            ? "Sign in and extract boxes to keep obstacle looks."
                            : "No obstacle cosmetics collected yet. Open a box in the Shop."}
                        </div>
                      ) : (
                        ownedObstacleCosmetics.map((item) => (
                          <button
                            key={item.item_key}
                            className={`rarity-${item.rarity}${
                              obstacleCosmetic === item.item_key
                                ? " equipped"
                                : ""
                            }`}
                            onClick={() => void equipCosmetic(item)}
                          >
                            <span className="cosmetic-swatch">◆</span>
                            <b>{item.item_key.replaceAll("_", " ")}</b>
                            <small>
                              {obstacleCosmetic === item.item_key ? "EQUIPPED" : "OWNED"}
                            </small>
                          </button>
                        ))
                      )}
                    </div>
                  </details>
                  <details className="inventory-subsection">
                    <summary className="inventory-subsection-heading">
                      <span>
                        <b>TRACK + ENVIRONMENT LOOKS</b>
                        <small>
                          Change the scenery and road style without changing
                          lane positions or gameplay.
                        </small>
                      </span>
                      <em>{ownedEnvironments.length}</em>
                    </summary>
                    <div className="inventory-cosmetic-grid environments">
                      <button
                        className={`default-look${
                          environmentCosmetic === "" ? " equipped" : ""
                        }`}
                        onClick={() => void equipDefaultCosmetic("environment")}
                      >
                        <span className="cosmetic-swatch">▰</span>
                        <b>default track</b>
                        <small>
                          INCLUDED
                          {environmentCosmetic === "" ? " · EQUIPPED" : ""}
                        </small>
                      </button>
                      {ownedEnvironments.length === 0 ? (
                        <div className="inventory-empty">
                          No environment cosmetics collected yet.
                        </div>
                      ) : (
                        ownedEnvironments.map((item) => (
                          <button
                            key={item.item_key}
                            className={`rarity-${item.rarity}${
                              environmentCosmetic === item.item_key
                                ? " equipped"
                                : ""
                            }`}
                            onClick={() => void equipCosmetic(item)}
                          >
                            <span className="cosmetic-swatch">▰</span>
                            <b>{item.item_key.replaceAll("_", " ")}</b>
                            <small>
                              {environmentCosmetic === item.item_key ? "EQUIPPED" : "OWNED"}
                            </small>
                          </button>
                        ))
                      )}
                    </div>
                  </details>
                </details>

                {INVENTORY_CLASSES.map(
                  ({ key: classKey, label, description }, classIndex) => {
                    const roster = orderRosterWithStarterFirst(
                      CLASS_CHARACTERS[classKey],
                    );
                    const includedCharacter = roster.find((character) =>
                      isStarterCharacter(character.key),
                    );
                    const sectionFocused =
                      inventoryCharacter.classKey === classKey;
                    return (
                      <details
                        className={`inventory-section inventory-characters inventory-${classKey}`}
                        id={`inventory-${classKey}`}
                        key={classKey}
                      >
                        <summary className="inventory-section-heading">
                          <span className="inventory-section-number">
                            0{classIndex + 2}
                          </span>
                          <span className="inventory-section-copy">
                            <strong>{label}</strong>
                            <small>{description}</small>
                          </span>
                        </summary>
                        <p className="inventory-kit-note">
                          {includedCharacter ? (
                            <>
                              <b>
                                {includedCharacter.name} is the included default
                                character.
                              </b>{" "}
                              Other characters stay locked until unlocked.
                            </>
                          ) : (
                            <>
                              <b>{label} has no included default character.</b>{" "}
                              Every character in this section must be unlocked.
                            </>
                          )}
                        </p>
                        <div className="inventory-roster">
                          {(["common","uncommon","rare","epic","legendary","mythic"] as const).map(rarity=><section className="inventory-rarity-group" key={rarity} aria-label={`${rarity} characters`}><h5>{rarity.toUpperCase()}</h5><div className="inventory-rarity-row">
                          {roster.filter(character=>character.rarity===rarity && canBrowseCharacter(character.key)).map((character) => {
                            const owned = isCharacterOwned(
                              unlocks,
                              character.key,
                            );
                            const available = isCharacterAvailable(
                              owned,
                              testCharacterAccessContext,
                            );
                            const focused =
                              sectionFocused &&
                              inventoryCharacter.characterKey === character.key;
                            const equipped =
                              activeClass === classKey &&
                              activeCharacter === character.key;
                            return (
                              <button
                                key={character.key}
                                data-rarity={character.rarity}
                                className={`${focused ? "focused" : ""}${
                                  equipped ? " equipped" : ""
                                }${available ? "" : " locked"}${
                                  available && !owned ? " test-access" : ""
                                }`}
                                aria-pressed={focused}
                                aria-controls={`inventory-character-detail-${classKey}`}
                                onClick={() => {
                                  setInventoryCharacter({
                                    classKey,
                                    characterKey: character.key,
                                  });
                                  setInventoryStatus("");
                                  requestAnimationFrame(() => {
                                    const detail = document.getElementById(
                                      `inventory-character-detail-${classKey}`,
                                    );
                                    detail?.focus({ preventScroll: true });
                                    detail?.scrollIntoView({
                                      block: "nearest",
                                      behavior: "smooth",
                                    });
                                  });
                                }}
                              >
                                <span
                                  className={`character-portrait ${character.key}`}
                                  aria-hidden="true"
                                >
                                  <i /><OverhaulCharacterArt character={character.key} />
                                </span>
                                <span className="inventory-character-name">
                                  <b>{character.name}</b>
                                  <em>
                                    {
                                      CHARACTER_ABILITIES[
                                        character.key as CharacterKey
                                      ].name
                                    }
                                    {owned
                                      ? " · SELECT · PASSIVE BELOW"
                                      : available
                                        ? " · TEST ACCESS · PASSIVE BELOW"
                                        : " · PREVIEW PASSIVE BELOW"}
                                  </em>
                                </span>
                                <small
                                  className={`character-rarity ${character.rarity}`}
                                >
                                  {isStarterCharacter(character.key)
                                    ? `STARTER · ${character.rarity}`
                                    : `${owned ? "OWNED" : available ? "TEST ACCESS" : "LOCKED"} · ${character.rarity}`}
                                </small>
                              </button>
                            );
                          })}</div></section>)}
                        </div>
                        {sectionFocused && focusedCharacter && (
                          <div
                            key={focusedCharacter.key}
                            className="inventory-character-detail"
                            id={`inventory-character-detail-${classKey}`}
                            tabIndex={-1}
                            aria-label={`${focusedCharacter.name} character details`}
                          >
                            <div className="inventory-character-summary">
                              <span
                                className={`character-portrait ${focusedCharacter.key}`}
                                aria-hidden="true"
                              >
                                <i /><OverhaulCharacterArt character={focusedCharacter.key} />
                              </span>
                              <div>
                                <small>
                                  {focusedCharacterOwned
                                    ? `${label} LOADOUT`
                                    : focusedCharacterAvailable
                                      ? "ADMIN TEST ACCESS"
                                      : "LOCKED PREVIEW"}
                                </small>
                                <div className="inventory-character-title"><h4>{focusedCharacter.name}</h4><CharacterMasteryToggle character={focusedCharacter.key} state={masteries.account} busy={masteries.busy||running||!!activeTrial||isVersusRun} onToggle={(key,which,on)=>void masteries.toggle(key,which,on)} /></div>
                              </div>
                              <button
                                className="equip-character"
                                disabled={
                                  !focusedCharacterAvailable ||
                                  characterEquipBusy ||
                                  running ||
                                  (mode === "hardcore" &&
                                    focusedCharacter.key !== "runner_ace")
                                }
                                onClick={() =>
                                  void equipInventoryCharacter(
                                    focusedCharacter.key,
                                  )
                                }
                              >
                                {characterEquipBusy
                                  ? "EQUIPPING…"
                                  : activeClass === classKey &&
                                      activeCharacter === focusedCharacter.key
                                    ? "EQUIPPED"
                                    : !focusedCharacterAvailable
                                      ? "LOCKED · EXTRACT IN SHOP"
                                      : "EQUIP CHARACTER"}
                              </button>
                            </div>
                            <section className="character-ability-explainer">
                              <header>
                                <small>BASE ABILITY</small>
                                <b>{focusedCharacterAbility?.name}</b>
                              </header>
                              <ul>
                                {(focusedCharacterAbility?.description ?? "")
                                  .split(/(?<=[.!?])\s+|;\s+/)
                                  .filter(Boolean)
                                  .map((rule) => (
                                    <li key={rule}>{rule.charAt(0).toUpperCase() + rule.slice(1)}</li>
                                  ))}
                              </ul>
                              <h5>MASTERY CHANGES</h5>
                              <p>{masteryDefinition(focusedCharacter.key)?.ability ?? "No mastery changes are available for this character."}</p>
                            </section>
                            <details className="inventory-subsection character-cosmetics-subsection">
                              <summary className="inventory-subsection-heading">
                                <span>
                                  <b>UNIVERSAL CHARACTER COSMETICS</b>
                                  <small>
                                    Equip any owned look while previewing
                                    {` ${focusedCharacter.name}`}. The same
                                    equipped look applies to every character.
                                  </small>
                                </span>
                                <em>{ownedPlayerCosmetics.length}</em>
                              </summary>
                              <div className="inventory-cosmetic-grid player-looks">
                                <button
                                  className={`default-look${
                                    playerCosmetic === "" ? " equipped" : ""
                                  }`}
                                  onClick={() =>
                                    void equipDefaultCosmetic("player")
                                  }
                                >
                                  <span className="cosmetic-swatch">✦</span>
                                  <b>default runner</b>
                                  <small>
                                    INCLUDED
                                    {playerCosmetic === "" ? " · EQUIPPED" : ""}
                                  </small>
                                </button>
                                {ownedPlayerCosmetics.length === 0 ? (
                                  <div className="inventory-empty">
                                    {guest
                                      ? "Guest loadouts include the starter characters. Sign in to build a permanent cosmetic collection."
                                      : "No character cosmetics collected yet. Open a box in the Shop."}
                                  </div>
                                ) : (
                                  ownedPlayerCosmetics.map((item) => (
                                    <button
                                      key={item.item_key}
                                      className={`rarity-${item.rarity}${
                                        playerCosmetic === item.item_key
                                          ? " equipped"
                                          : ""
                                      }`}
                                      onClick={() => void equipCosmetic(item)}
                                    >
                                      <span className={`cosmetic-swatch inventory-skin-swatch player-${item.item_key}`} aria-hidden="true">✦</span>
                                      <b>
                                        {item.item_key.replaceAll("_", " ")}
                                      </b>
                                      <small>
                                        {playerCosmetic === item.item_key ? "EQUIPPED" : "OWNED"}
                                      </small>
                                    </button>
                                  ))
                                )}
                              </div>
                            </details>
                          </div>
                        )}
                      </details>
                    );
                  },
                )}
              </div>
              {inventoryStatus && (
                <div className="inventory-status" role="status">
                  {inventoryStatus}
                </div>
              )}
            </section>
          </div>
        )}
        {leaderboardOpen && (
          <div className="report-backdrop">
            <section className="leaderboard-modal">
              <button
                className="report-close"
                onClick={() => {
                  setLeaderboardOpen(false);
                  setPaused(false);
                }}
              >
                ×
              </button>
              <p>ENDLESS</p>
              <h2>LEADERBOARD</h2>
              <button type="button" disabled={leadersLoading} onClick={() => void loadLeaderboard()}>REFRESH</button>
              <div className="leader-list">
                {leadersLoading ? (
                  <p className="leaderboard-state" role="status">Loading scores…</p>
                ) : leadersError ? (
                  <p className="leaderboard-state" role="status">{leadersError}</p>
                ) : leaders.length === 0 ? (
                  <div className="empty-reports">No scores yet.</div>
                ) : (
                  leaders.map((entry) => (
                    <div
                      key={entry.username + entry.rank}
                      className={entry.username === username ? "me" : ""}
                    >
                      <b>#{entry.rank}</b>
                      <span>{entry.username}</span>
                      <strong>{entry.high_score.toLocaleString()}</strong>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}
        {isAdmin && (
          <div
            className="report-backdrop"
            aria-hidden={!adminOpen}
            style={adminOpen ? undefined : { display: "none" }}
          >
            <section
              className={`admin-inbox${adminTab === "players" ? " player-editor-shell" : adminTab === "appeals" ? " appeals-shell" : ""}`}
              role="dialog"
              aria-modal="true"
              aria-labelledby="admin-dialog-title"
            >
              <button
                className="report-close"
                aria-label="Close admin controls"
                onClick={() => {
                  setAdminOpen(false);
                  setPaused(false);
                }}
              >
                ×
              </button>
              <p>ADMIN CONTROL</p>
              <h2 id="admin-dialog-title">
                {adminTab === "reports"
                  ? "ADMIN 01 · INBOX"
                  : adminTab === "admins"
                    ? "ADMIN 02 · ADMINS"
                    : adminTab === "players"
                      ? "ADMIN 03 · COMMAND LINE"
                      : adminTab === "appeals"
                        ? "ADMIN 04 · APPEALS + BANS"
                        : "ADMIN 05 · DOCUMENTATION"}
              </h2>
              <div className="admin-tabs">
                <button
                  className={adminTab === "reports" ? "active" : ""}
                  onClick={() => setAdminTab("reports")}
                >
                  01 · INBOX
                </button>
                <button
                  className={adminTab === "admins" ? "active" : ""}
                  onClick={loadAdmins}
                >
                  02 · ADMINS
                </button>
                <button
                  className={adminTab === "players" ? "active" : ""}
                  onClick={() => {
                    setAdminTab("players");
                    setPauseMenuOpen(false);
                    setPaused(true);
                  }}
                >
                  03 · COMMAND LINE
                </button>
                <button
                  className={adminTab === "appeals" ? "active" : ""}
                  onClick={() => void loadAppeals(appealFilter)}
                >
                  04 · APPEALS
                </button>
                <button className={adminTab === "documentation" ? "active" : ""} onClick={() => setAdminTab("documentation")}>
                  05 · DOCUMENTATION
                </button>
              </div>
              {adminTab === "reports" ? (
                <>
                  <div className="admin-toolbar">
                    <button onClick={copyOpenReports}>
                      COPY ALL OPEN REPORTS
                    </button>
                    {copyStatus && <span>{copyStatus}</span>}
                  </div>
                  <h3 className="inbox-heading">
                    OPEN REPORTS <span>{reports.length}</span>
                  </h3>
                  <div className="report-list">
                    {reports.length === 0 ? (
                      <div className="empty-reports">No open reports.</div>
                    ) : (
                      reports.map((r) => (
                        <article key={r.id}>
                          <header>
                            <b>{r.report_type}</b>
                            <span>{r.status.toUpperCase()}</span>
                          </header>
                          <p>{r.message}</p>
                          <small>
                            {new Date(r.created_at).toLocaleString()} ·{" "}
                            {r.username ?? r.user_id.slice(0, 8)}
                          </small>
                          <button onClick={() => resolveReport(r.id)}>
                            RESOLVE & DELETE
                          </button>
                        </article>
                      ))
                    )}
                  </div>
                </>
              ) : adminTab === "admins" ? (
                <div className="admin-team">
                  {adminRole === "main" && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void manageAdmin(adminTarget, "add");
                      }}
                    >
                      <label>
                        ADD BY EMAIL OR USERNAME
                        <input
                          value={adminTarget}
                          onChange={(e) => setAdminTarget(e.target.value)}
                          required
                          placeholder="player@email.com or username"
                        />
                      </label>
                      <button>ADD CO-ADMIN</button>
                    </form>
                  )}
                  {adminStatus && (
                    <div className="report-status">{adminStatus}</div>
                  )}
                  <div className="admin-list">
                    {admins.map((a) => (
                      <article key={a.user_id}>
                        <div>
                          <b>{a.username || "No username"}</b>
                          <small>{a.email}</small>
                        </div>
                        <span>
                          {a.role === "main" ? "MAIN ADMIN" : "CO-ADMIN"}
                        </span>
                        {adminRole === "main" && a.email !== userEmail && (
                          <div className="admin-actions">
                            {a.role === "co_admin" ? (
                              <>
                                <button
                                  onClick={() =>
                                    manageAdmin(a.email, "promote")
                                  }
                                >
                                  PROMOTE
                                </button>
                                <button
                                  onClick={() => manageAdmin(a.email, "remove")}
                                >
                                  KICK
                                </button>
                              </>
                            ) : (
                              <button
                                onClick={() => manageAdmin(a.email, "demote")}
                              >
                                MAKE CO-ADMIN
                              </button>
                            )}
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                </div>
              ) : adminTab === "appeals" ? (
                <div className="admin-appeals">
                  {adminRole !== "main" && (
                    <div className="appeal-read-only" role="note">
                      CO-ADMIN VIEW ONLY · A MAIN ADMIN MUST APPROVE, DENY, OR
                      UNBAN.
                    </div>
                  )}
                  <div className="appeal-filter" aria-label="Appeal filter">
                    {(["pending", "approved", "denied", "all"] as const).map(
                      (filter) => (
                        <button
                          key={filter}
                          className={appealFilter === filter ? "active" : ""}
                          onClick={() => void loadAppeals(filter)}
                        >
                          {filter.toUpperCase()}
                        </button>
                      ),
                    )}
                  </div>
                  {adminAppealStatus && (
                    <div className="report-status" role="status">
                      {adminAppealStatus}
                    </div>
                  )}
                  <div className="appeal-list">
                    {adminAppeals.length === 0 ? (
                      <div className="empty-reports">
                        No {appealFilter === "all" ? "" : `${appealFilter} `}
                        appeals.
                      </div>
                    ) : (
                      adminAppeals.map((appeal) => (
                        <article key={appeal.id}>
                          <header>
                            <div>
                              <b>{appeal.username || "NO USERNAME"}</b>
                              <small>{appeal.email}</small>
                            </div>
                            <span className={`appeal-state ${appeal.status}`}>
                              {appeal.status.toUpperCase()}
                            </span>
                          </header>
                          <dl>
                            <div>
                              <dt>BAN</dt>
                              <dd>
                                {(appeal.ban_scope || "unknown").toUpperCase()}
                                {` · ${appeal.snapshot_active_ban_count}/${appeal.appealed_ban_count} APPEALED BANS ACTIVE`}
                                {appeal.active_ban_count >
                                  appeal.snapshot_active_ban_count &&
                                  ` · ${appeal.active_ban_count - appeal.snapshot_active_ban_count} NEWER`}
                              </dd>
                            </div>
                            <div>
                              <dt>SUBMITTED</dt>
                              <dd>
                                {new Date(appeal.created_at).toLocaleString()}
                              </dd>
                            </div>
                          </dl>
                          {appeal.ban_note && (
                            <div className="appeal-note ban-note">
                              <b>ADMIN BAN NOTE</b>
                              <p>{appeal.ban_note}</p>
                            </div>
                          )}
                          <div className="appeal-note player-note">
                            <b>PLAYER APPEAL</b>
                            <p>{appeal.player_note}</p>
                          </div>
                          {appeal.status === "pending" &&
                          adminRole === "main" ? (
                            <div className="appeal-review">
                              <label>
                                RESPONSE NOTE{" "}
                                <span>OPTIONAL · SHOWN TO PLAYER</span>
                                <textarea
                                  value={adminAppealNotes[appeal.id] ?? ""}
                                  onChange={(event) =>
                                    setAdminAppealNotes((current) => ({
                                      ...current,
                                      [appeal.id]: event.target.value,
                                    }))
                                  }
                                  maxLength={500}
                                  placeholder="Optional response explaining this decision…"
                                />
                              </label>
                              <div>
                                <button
                                  disabled={adminAppealBusyId !== null}
                                  onClick={() =>
                                    void resolveBanAppeal(appeal.id, "approve")
                                  }
                                >
                                  APPROVE &amp; UNBAN
                                </button>
                                <button
                                  disabled={adminAppealBusyId !== null}
                                  onClick={() =>
                                    void resolveBanAppeal(appeal.id, "deny")
                                  }
                                >
                                  DENY
                                </button>
                              </div>
                            </div>
                          ) : appeal.status === "pending" ? (
                            <div className="appeal-card-read-only">
                              READ ONLY · WAITING FOR A MAIN ADMIN
                            </div>
                          ) : (
                            <footer>
                              Reviewed{" "}
                              {appeal.reviewed_at
                                ? new Date(appeal.reviewed_at).toLocaleString()
                                : "—"}
                              {appeal.reviewed_by_username ||
                              appeal.reviewed_by_email
                                ? ` by ${appeal.reviewed_by_username || appeal.reviewed_by_email}`
                                : ""}
                              {appeal.admin_note
                                ? ` · Note: ${appeal.admin_note}`
                                : ""}
                            </footer>
                          )}
                        </article>
                      ))
                    )}
                  </div>
                </div>
              ) : adminTab === "documentation" ? <AdminCommandDocumentation /> : null}
              <div hidden={adminTab !== "players"}>
                <AdminPlayerEditor
                  key={userIdRef.current ?? "signed-out"}
                  supabase={supabase}
                  isMainAdmin={adminRole === "main"}
                  isActive={adminOpen && adminTab === "players"}
                  onPlaytimeChanged={(userId) => void refreshProgression(userId)}
                />
              </div>
            </section>
          </div>
        )}
        {trialRequest&&<MasteryTrialDisclaimer character={trialRequest} replay={masteries.account.quests[trialRequest]?.mastered===true} busy={trialBusy} onCancel={()=>{trialStartIntentRef.current++;setTrialRequest(null);}} onAccept={()=>void(async()=>{
          if(trialBusy||!socialAvailable||!userIdRef.current)return;
          if(running||isVersusRun||activeTrial){setInventoryStatus("Finish or leave your current run before starting a mastery trial.");return;}
          setTrialBusy(true);
          const uid=userIdRef.current,key=trialRequest,generation=authSessionGenerationRef.current,intent=++trialStartIntentRef.current;
          const current=()=>userIdRef.current===uid&&authSessionGenerationRef.current===generation&&trialStartIntentRef.current===intent;
          try{if(!await endMasterySession()||!current())return;
            const {data,error}=await supabase.rpc("start_progression_run");if(!current())return;if(error||typeof data!=="string"){setInventoryStatus(error?.message??"Trial could not start. Try again.");return;}
            const session=await beginMasterySession(data,"endless",key,key);if(!session||!current()){if(current())void supabase.rpc("sync_progression_run",{p_run_id:data,p_wave:1,p_active:false});return;}
            setTrialRequest(null);setInventoryOpen(false);setMainView("endless");setActiveTrial(key);
          }finally{if(current())setTrialBusy(false);}
        })()}/>}
      </div>
    </main>
  );
}
