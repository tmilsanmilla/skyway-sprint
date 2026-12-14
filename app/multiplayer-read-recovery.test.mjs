import test from "node:test";
import assert from "node:assert/strict";

const uid = "11111111-1111-4111-8111-111111111111";
const token = "e30." + Buffer.from(JSON.stringify({
  sub: uid, exp: Date.now()/1000 + 3600,
})).toString("base64url") + ".synthetic";

test("stalled 1v1, ability and Photon polls release their slot without replaying writes", async (t) => {
  process.env.NEXT_PUBLIC_NEON_DATA_API_URL = "https://synthetic.invalid/rest/v1";
  const pending = [], calls = [];
  let block = true;
  t.mock.method(globalThis, "fetch", async (input, init) => {
    const path = new URL(String(input)).pathname;
    calls.push(path);
    assert.ok(path.startsWith("/rest/v1/rpc/"));
    if (!block) return Response.json({ sequence: 2 });
    return new Promise((resolve) => pending.push({ resolve, signal: init?.signal }));
  });
  const client = await import("./skyway-client.ts");
  client.setDataSession({ user: { id: uid, app_metadata: {} }, access_token: token });
  t.after(() => client.setDataSession(null, null));
  const original = globalThis.setTimeout;
  const deadlines = [];
  t.mock.method(globalThis, "setTimeout", (fn, delay, ...args) => {
    if (delay !== 6_000 && delay !== 8_000) return original(fn, delay, ...args);
    deadlines.push(fn);
    return undefined;
  });
  const matches = ["get_1v1_state", "get_1v1_ability_state", "get_1v1_gambit_state", "get_photon_race_state",
    "sync_1v1_score", "update_1v1_state", "update_1v1_terminal_state", "sync_1v1_progression",
    "six_class_checkpoint_v1", "acknowledge_six_class_events"];
  const read = (name) => client.supabase.rpc(name, { p_match_id: "synthetic" });
  const stalled = Promise.all(matches.map(read));
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(pending.length, matches.length);
  assert.equal(deadlines.length, matches.length);
  deadlines.forEach(expire => expire());
  const responses = await stalled;
  assert.equal(calls.length, matches.length, "no automatic replay on uncertain outcome");
  for (const { error } of responses) assert.match(error.message, /retrying/i);
  for (const { signal } of pending) assert.equal(signal.aborted, true);
  block = false;
  for (const name of matches) {
    const result = await read(name);
    assert.equal(result.data.sequence, 2);
  }
  const before = deadlines.length;
  const mutation = await read("send_1v1_attack");
  assert.equal(mutation.error, null);
  assert.equal(deadlines.length, before);
  assert.equal(calls.filter(path => path.endsWith("send_1v1_attack")).length, 1);
  for (const { resolve } of pending) resolve(Response.json({ sequence: 1 }));
});

test("relay tokens are pinned to the original player and cannot cross sign-out", async () => {
  const client = await import("./skyway-client.ts");
  client.setDataSession({ user: { id: uid, app_metadata: {} }, access_token: token });
  assert.equal(await client.getRealtimeAccessToken("another-user"), null);
  assert.equal(await client.getRealtimeAccessToken(uid), token);
  const pending = client.getRealtimeAccessToken(uid);
  client.setDataSession(null, null);
  assert.equal(await pending, null);
  assert.equal(await client.getRealtimeAccessToken(uid), null);
});
