import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PLAYTIME, INITIAL_CHARACTER_KEYS, accountCharacterAvailable, playtimeLabel, mergeSavedPlaytime } from "./account-playtime.ts";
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

test("the original Endless difficulty names select their matching saved run rules", () => {
  const page = readFileSync(new URL("./page.tsx", import.meta.url), "utf8");
  const picker = page.split('<div className="mode-select">')[1].split("</div>")[0];
  const buttons = [...picker.matchAll(/setEndlessMode\("([^"]+)"\)\}\s*>\s*<b>([^<]+)<\/b>/g)];
  assert.deepEqual(buttons.map(([, id, name]) => [id, name]), [
    ["normal", "NORMAL"], ["hard", "HARDCORE"], ["hardcore", "IMPOSSIBLE"],
  ]);
});

test("milestones use gameplay seconds and Hardcore preserves the chosen character", () => {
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

test("the main-admin time command defaults to six hours and accepts bounded whole minutes", () => {
  assert.deepEqual(parseAdminCommand("/time [Player Name]"),
    { action: "set_playtime", targetText: "Player Name", value: 360 });
  assert.deepEqual(parseAdminCommand("/time runner 90"),
    { action: "set_playtime", targetText: "runner", value: 90 });
  assert.equal(parseAdminCommand("/time runner 0").value, 0);
  for (const invalid of ["/time", "/time []", "/time runner -1", "/time runner 60.5", "/time runner 361", "/time runner 90 extra"]) {
    assert.throws(() => parseAdminCommand(invalid));
  }
});

test("a newer admin adjustment can lower playtime without stale replies restoring it", () => {
  const mark = (seconds, revision) => ({ gameplay_seconds: seconds, playtime_revision: revision });
  assert.deepEqual(mergeSavedPlaytime(mark(21600, 1), mark(5400, 2)), mark(5400, 2));
  assert.deepEqual(mergeSavedPlaytime(mark(5400, 2), mark(21600, 1)), mark(5400, 2));
  assert.deepEqual(mergeSavedPlaytime(mark(5400, 2), mark(5520, 2)), mark(5520, 2));
  assert.deepEqual(mergeSavedPlaytime(mark(5520, 2), mark(5400, 2)), mark(5520, 2));
});
