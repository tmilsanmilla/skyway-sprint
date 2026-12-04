import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PLAYTIME, INITIAL_CHARACTER_KEYS, accountCharacterAvailable, playtimeLabel } from "./account-playtime.ts";
import { OVERHAUL_CHARACTERS, OVERHAUL_STARTERS } from "./overhaul-catalog.ts";
import { parseAdminCommand } from "./admin-command-rules.ts";
import { endlessCharacter, HARD_SCORE_MULTIPLIER, HARD_STARTING_HEARTS } from "./progression-rules.ts";

test("all six starter rosters have exactly ten characters and match SQL", () => {
  assert.equal(INITIAL_CHARACTER_KEYS.size, 60);
  for (const group of Object.values(Object.groupBy(OVERHAUL_CHARACTERS, c => c.classKey))) {
    assert.equal(group.filter(c => accountCharacterAvailable(c.key, false)).length, 10);
    assert.ok(group.every(c => accountCharacterAvailable(c.key, true)));
  }
  assert.ok([...OVERHAUL_STARTERS].every(key => INITIAL_CHARACTER_KEYS.has(key)));
  const sql = readFileSync(new URL("../neon/account-playtime.sql", import.meta.url), "utf8");
  const sqlKeys = sql.split("p_key = any(array[")[1].split("]), false)")[0].match(/'[a-z0-9_]+'/g);
  assert.deepEqual(sqlKeys.map(key => key.slice(1, -1)), [...INITIAL_CHARACTER_KEYS]);
});

test("milestones use gameplay seconds and Hard preserves the chosen character", () => {
  assert.deepEqual(PLAYTIME, { social: 5400, ranked: 10800, full: 21600 });
  assert.equal(playtimeLabel(PLAYTIME.social), "1h 30m");
  assert.equal(HARD_STARTING_HEARTS, 3);
  assert.equal(HARD_SCORE_MULTIPLIER, 1.5);
  assert.equal(endlessCharacter("hard", "runner_dash"), "runner_dash");
  assert.equal(endlessCharacter("hardcore", "runner_dash"), "runner_ace");
});

test("bulk grant spellings resolve one exact target and only allowed categories", () => {
  assert.deepEqual(parseAdminCommand("/give chracter: all [Chosen Player]"),
    { action: "give_all", itemKind: "character", targetText: "Chosen Player" });
  assert.deepEqual(parseAdminCommand("/give cosmetics: all player_123"),
    { action: "give_all", itemKind: "cosmetic", targetText: "player_123" });
  assert.equal(parseAdminCommand("/give skin: all", true).itemKind, "player");
  assert.throws(() => parseAdminCommand("/give character: all"), /select a player/);
  assert.throws(() => parseAdminCommand("/give gems: all player_123"), /Choose character/);
  assert.throws(() => parseAdminCommand("/give obstacle: all [player_123"), /Close the brackets/);
});
