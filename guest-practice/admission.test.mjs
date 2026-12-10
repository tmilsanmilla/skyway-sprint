import assert from "node:assert/strict";
import test from "node:test";
import { createAdmission } from "./admission.js";

const device = "44444444-4444-4444-8444-444444444444";
const game = "https://skyway-sprint.vercel.app";
const response = (banned = false) => Response.json({ access: { known: false, device_banned: banned } }, {
  headers: { "Cache-Control": "private, no-store" },
});

function frame() {
  const view = new EventTarget();
  const doc = new EventTarget();
  const requests = [];
  const changes = [];
  let elapsed = 0;
  doc.referrer = "https://pixel-pulse-websites.vercel.app/";
  doc.hidden = false;
  doc.requestStorageAccess = async options => {
    assert.deepEqual(options, { localStorage: true });
    return { localStorage: { getItem(key) { assert.equal(key, "skyway.device.v1"); return device; } } };
  };
  Object.assign(view, { document: doc, location: new URL("/practice/classic/index.html", game),
    AbortController, performance: { now: () => elapsed }, setTimeout: () => 1, clearTimeout() {},
    fetch(path, options) {
      const pending = Promise.withResolvers();
      requests.push({ path, options, ...pending });
      return pending.promise;
    },
  });
  view.parent = view.top = new EventTarget();
  const gate = createAdmission(view, state => changes.push(state));
  return { view, doc, gate, requests, changes, advance(ms) { elapsed += ms; } };
}

async function admit(f) {
  const verification = f.gate.verify();
  await Promise.resolve();
  assert.equal(f.requests.length, 1);
  f.requests[0].resolve(response());
  await verification;
  assert.equal(f.gate.canPlay(), true);
}

test("Skyway uses strict-origin for its same-origin original-device POST", async () => {
  const f = frame();
  assert.equal(f.gate.canPlay(), false);
  await admit(f);
  const { path, options } = f.requests[0];
  assert.equal(new URL(path, f.view.location).href, game + "/api/guest/access");
  assert.equal(options.method, "POST");
  assert.equal(options.mode, "same-origin");
  assert.equal(options.referrerPolicy, "strict-origin");
  assert.equal(options.credentials, "omit");
  assert.equal(options.redirect, "error");
  assert.equal(options.cache, "no-store");
  assert.deepEqual(JSON.parse(options.body), { deviceToken: device });
});

test("a cookie-only storage grant cannot enter practice or request another device", async () => {
  const f = frame();
  f.doc.requestStorageAccess = async () => undefined;
  await f.gate.verify();
  assert.equal(f.changes.at(-1), "denied");
  assert.equal(f.gate.canPlay(), false);
  assert.equal(f.requests.length, 0);
});

test("fresh admission expires at exactly thirty seconds and a subsequent ban ends play", async () => {
  const f = frame();
  await admit(f);
  f.advance(29_999);
  assert.equal(f.gate.canPlay(), true);
  f.advance(1);
  assert.equal(f.gate.canPlay(), false);
  assert.equal(f.requests.length, 2);
  f.requests[1].resolve(response(true));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(f.changes.at(-1), "denied");
  assert.equal(f.gate.canPlay(), false);
});

test("a second focus invalidates the pending check and its late answer is ignored", async () => {
  const f = frame();
  await admit(f);
  f.view.dispatchEvent(new Event("focus"));
  const old = f.requests.at(-1);
  f.view.dispatchEvent(new Event("focus"));
  const latest = f.requests.at(-1);
  assert.notEqual(old, latest);
  assert.equal(old.options.signal.aborted, true);
  assert.equal(f.gate.canPlay(), false);
  latest.resolve(response(true));
  await new Promise(resolve => setImmediate(resolve));
  old.resolve(response());
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(f.changes.at(-1), "denied");
  assert.equal(f.gate.canPlay(), false);
});
