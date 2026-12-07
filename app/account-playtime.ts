import { OVERHAUL_CHARACTERS } from "./overhaul-catalog.ts";

export const PLAYTIME = {
  social: 5_400,
  ranked: 10_800,
  full: 21_600,
} as const;

const ranks = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4, mythic: 5 };
const availableByClass = Object.groupBy(OVERHAUL_CHARACTERS, character => character.classKey);
export const INITIAL_CHARACTER_KEYS = new Set(
  Object.values(availableByClass).flatMap(roster =>
    (roster ?? []).slice().sort((a, b) => ranks[a.rarity] - ranks[b.rarity])
      .slice(0, 10).map(character => character.key),
  ),
);

export function accountCharacterAvailable(key: string, fullRoster: boolean) {
  return fullRoster || INITIAL_CHARACTER_KEYS.has(key);
}

export function playtimeLabel(seconds: number) {
  const wholeMinutes = Math.floor(Math.max(0, seconds) / 60);
  const hours = Math.floor(wholeMinutes / 60);
  const minutes = wholeMinutes % 60;
  return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
}

type SavedPlaytime = { gameplay_seconds: number; playtime_revision: number };

export function mergeSavedPlaytime(current: SavedPlaytime | null, next: SavedPlaytime): SavedPlaytime {
  if (current && current.playtime_revision > next.playtime_revision) {
    return { gameplay_seconds: current.gameplay_seconds, playtime_revision: current.playtime_revision };
  }
  return {
    gameplay_seconds: current?.playtime_revision === next.playtime_revision
      ? Math.max(current.gameplay_seconds, next.gameplay_seconds)
      : next.gameplay_seconds,
    playtime_revision: next.playtime_revision,
  };
}
