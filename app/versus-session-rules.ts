/**
 * The current online match is tab-scoped so a refresh can resume it without
 * making every tab fight over the same 1v1 client session.
 */
export const ACTIVE_VERSUS_SESSION_STORAGE_KEY =
  "skyway-sprint:active-1v1-session:v1";

export const RESUMABLE_VERSUS_MATCH_STATUSES = [
  "countdown",
  "playing",
  "intermission",
] as const;

export const TERMINAL_VERSUS_MATCH_STATUSES = [
  "finished",
  "cancelled",
] as const;

export type ResumableVersusMatchStatus =
  (typeof RESUMABLE_VERSUS_MATCH_STATUSES)[number];
export type TerminalVersusMatchStatus =
  (typeof TERMINAL_VERSUS_MATCH_STATUSES)[number];

export interface ActiveVersusSession {
  readonly matchId: string;
  readonly status: ResumableVersusMatchStatus;
}

export interface VersusSessionSignals {
  readonly activeMatchId?: string | null;
  readonly searching?: boolean;
  readonly storedSession?: ActiveVersusSession | null;
  readonly reconnecting?: boolean;
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const isStringIn = <Value extends string>(
  value: unknown,
  values: readonly Value[],
): value is Value =>
  typeof value === "string" && values.some((candidate) => candidate === value);

export const isVersusMatchUuid = (value: unknown): value is string =>
  typeof value === "string" && UUID_PATTERN.test(value);

export const isResumableVersusMatchStatus = (
  value: unknown,
): value is ResumableVersusMatchStatus =>
  isStringIn(value, RESUMABLE_VERSUS_MATCH_STATUSES);

export const isTerminalVersusMatchStatus = (
  value: unknown,
): value is TerminalVersusMatchStatus =>
  isStringIn(value, TERMINAL_VERSUS_MATCH_STATUSES);

export const parseActiveVersusSession = (
  value: unknown,
): ActiveVersusSession | null => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const candidate = value as Record<string, unknown>;
  if (
    !isVersusMatchUuid(candidate.matchId) ||
    !isResumableVersusMatchStatus(candidate.status)
  )
    return null;
  return {
    matchId: candidate.matchId.toLowerCase(),
    status: candidate.status,
  };
};

export const parseActiveVersusSessionStorageValue = (
  rawValue: string | null,
): ActiveVersusSession | null => {
  if (rawValue === null) return null;
  try {
    return parseActiveVersusSession(JSON.parse(rawValue));
  } catch {
    return null;
  }
};

export const serializeActiveVersusSession = (value: unknown): string | null => {
  const session = parseActiveVersusSession(value);
  return session ? JSON.stringify(session) : null;
};

export const hasVersusSessionActivity = ({
  activeMatchId,
  searching = false,
  storedSession,
  reconnecting = false,
}: VersusSessionSignals): boolean =>
  Boolean(activeMatchId || searching || storedSession || reconnecting);

export const shouldNotifyServerBeforeVersusExit = (
  authenticated: boolean,
  signals: VersusSessionSignals,
): boolean => authenticated && hasVersusSessionActivity(signals);

export const shouldBlockNonVersusStart = (
  signals: Pick<VersusSessionSignals, "storedSession" | "reconnecting">,
): boolean => hasVersusSessionActivity(signals);

export const shouldAnnounceHydratedVersusWave = ({
  preserveRunState,
  previousWave,
  restoredWave,
}: {
  preserveRunState: boolean;
  previousWave: number;
  restoredWave: number;
}): boolean =>
  !preserveRunState ||
  restoredWave !== previousWave;

// Match setup and the game loop share a polling channel. The first playing
// snapshot binds the actual two picks and map, even if a background poll won
// the race. A late response to "choose character" is then an ordinary refresh.
export function versusHydrationPlan(
  previous: string | null,
  status: string,
  background: boolean,
  joinedCountdown: boolean,
) {
  const started = previous !== null && previous !== "countdown";
  const terminal = previous === "finished" || previous === "cancelled";
  return {
    ignore: (started && status === "countdown") || (terminal && status !== previous),
    preserveRunState: started ||
      (background && previous === "countdown" && status === "countdown"),
    freshMatch: !started && (joinedCountdown || previous === "countdown" || status === "countdown"),
  };
}

// Publish the numeric total synchronously for both the render and the next
// heartbeat. A React render can lag one or more frames behind the simulation.
export function updateRunScore(
  current: number,
  update: number | ((value: number) => number),
) {
  const next = typeof update === "function" ? update(current) : update;
  return Number.isFinite(next) ? Math.max(0, Math.floor(next)) : current;
}

export function readMatchScore(value: unknown): number | undefined {
  if (typeof value !== "number" && !(typeof value === "string" && /^\d+$/.test(value))) return;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : undefined;
}

// The match row already includes Jester gifts and Pickpocket transfers.
// Adjust only the local, potentially newer tally before merging the two.
// Reconnecting players start from the saved total, even on a lost ACK.
export function reconcileScoreDeliveries(
  local: number,
  saved: number,
  live: boolean,
  events: readonly { id: string; action: string; values: Record<string, unknown> }[],
  claim: (id: string) => boolean,
) {
  const acknowledge: string[] = [];
  for (const event of events) {
    if (event.action !== "score") continue;
    acknowledge.push(event.id);
    if (claim(event.id) && live) {
      const delta = Number(event.values.amount);
      if (Number.isSafeInteger(delta)) local = Math.max(0, local + delta);
    }
  }
  return { score: live ? Math.max(local, saved) : saved, acknowledge };
}

/** Invalidation/poll responses can predate a frame or a queued heartbeat.
 * Only a fresh restore/final result replaces progress; background reads must
 * never rewind a live local run while its writes are still in flight. */
export const reconcileVersusProgress = ({
  preserveRunState, localScore, localWave, savedScore, savedWave,
}: {
  preserveRunState: boolean;
  localScore: number;
  localWave: number;
  savedScore: number;
  savedWave: number;
}) => {
  const score = Number.isFinite(savedScore) ? Math.max(0, savedScore) : 0;
  const wave = Number.isFinite(savedWave) ? Math.max(1, Math.floor(savedWave)) : 1;
  return {
    score: preserveRunState ? Math.max(Number.isFinite(localScore) ? localScore : 0, score) : score,
    wave: preserveRunState ? Math.max(Number.isFinite(localWave) ? localWave : 1, wave) : wave,
  };
};
