type MatchArguments = Record<string, unknown>;
type Hint = (name: string, args: MatchArguments) => void;

// Short-lived opponent effects must not wait for the next fallback poll.
// Checkpoints and event acknowledgments are intentionally quiet: they are
// periodic saves or follow-up reads and would create a refresh loop.
const abilityMutations = new Set([
  "six_class_ability_v1",
  "apply_mastery_heal",
  "use_mastery_smoke",
]);

export const recoverableAbilities: ReadonlySet<string> = new Set([
  ...abilityMutations,
  "activate_1v1_katana",
  "reflect_1v1_attack",
  "activate_1v1_mirage",
  "apply_1v1_mirage_damage",
  "activate_1v1_zenith_time_stop",
  "use_1v1_terminal_sword",
  "begin_mastery_smoke_charge",
  "consume_1v1_heatfeast",
  "draw_1v1_gambit_wave",
  "discard_1v1_gambit_cards",
  "purchase_1v1_comet_removal",
  "redeem_1v1_comet_removal",
]);

// Only an explicit rejection before the requested routine ran is eligible.
// In particular 42501 is also used *inside* guard functions for gameplay bans.
export function rejectedBeforeAbility(
  name: string,
  status: number,
  error: { code: string; message: string } | null,
) {
  if (!error || !recoverableAbilities.has(name)) return false;
  if (status === 401 && ["PGRST301", "PGRST303"].includes(error.code))
    return /^JWT expired\b/i.test(error.message);
  return (status === 401 || status === 403) && error.code === "42501" &&
    (error.message === "permission denied for function " + name ||
      error.message === "permission denied for function public." + name);
}

export async function notifyVersusMutation<T extends { error?: unknown }>(
  result: PromiseLike<T>,
  name: string,
  args: MatchArguments | undefined,
  listener: Hint | null,
): Promise<T> {
  const response = await result;
  if (
    !response.error &&
    listener &&
    typeof args?.p_match_id === "string" &&
    ((name.includes("1v1") && !name.startsWith("get_")) ||
      abilityMutations.has(name))
  ) {
    // The database has already committed. A closing RTC channel must never
    // make the caller retry the action or report it as a failed save.
    try {
      listener(name, args);
    } catch {
      // The existing authoritative snapshot poll covers a missed hint.
    }
  }
  return response;
}
