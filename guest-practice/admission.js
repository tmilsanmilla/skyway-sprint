const gameOrigin = "https://skyway-sprint.vercel.app";
const pixelOrigin = "https://pixel-pulse-websites.vercel.app";
const deviceKey = "skyway.device.v1";
const period = 30_000;
const requestTimeout = 6_000;
const deviceFormat = /^[a-f0-9-]{36}$/i;

// The key is the existing device token produced by the standalone Skyway game.
// The frame never reads its partition's store and never creates or sends a token to Pixel.
export function createAdmission(view, onChange) {
  const doc = view.document;
  const framed = view.parent !== view;
  const expectedPage = gameOrigin + "/practice/classic/index.html";
  let contextAllowed = view.location.href === expectedPage;
  if (framed) {
    try {
      contextAllowed = contextAllowed && view.parent === view.top && new URL(doc.referrer).origin === pixelOrigin;
    } catch { contextAllowed = false; }
  }
  let state = "idle";
  let generation = 0;
  let store;
  let device;
  let pending;
  let timer;
  let startTime;
  let pageActive = true;
  const listeners = new view.AbortController();
  const events = { signal: listeners.signal };

  function publish(next, detail = "") {
    state = next;
    onChange(next, detail);
  }
  function invalidate() {
    ++generation;
    view.clearTimeout(timer);
    pending?.abort();
    pending = undefined;
    startTime = undefined;
  }
  function deny(detail) {
    invalidate();
    publish("denied", detail);
  }
  function fresh(stamp) {
    if (!stamp) return false;
    const wallAge = Date.now() - stamp.wall;
    const monoAge = view.performance.now() - stamp.mono;
    return wallAge >= 0 && wallAge < period && monoAge >= 0 && monoAge < period;
  }
  async function check() {
    if (!contextAllowed || !pageActive || doc.hidden || !store) return;
    invalidate();
    const version = generation;
    const stamp = { wall: Date.now(), mono: view.performance.now() };
    publish("checking");
    const controller = new view.AbortController();
    pending = controller;
    timer = view.setTimeout(() => {
      if (version === generation) deny("The access check timed out.");
    }, requestTimeout);
    try {
      if (store.getItem(deviceKey) !== device) throw Error("device changed");
      const response = await view.fetch("/api/guest/access", {
        method:"POST", mode:"same-origin", credentials:"omit", cache:"no-store", redirect:"error",
        // Preserve the browser's Origin on a same-origin POST for the native guest check.
        referrerPolicy:"strict-origin", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({deviceToken:device}), signal:controller.signal,
      });
      if (version !== generation) return;
      if (!response.ok || response.redirected ||
          !/^application\/json\b/i.test(response.headers.get("content-type") || "") ||
          !(response.headers.get("cache-control") || "").split(",").some(s => s.trim().toLowerCase() === "no-store")) {
        throw Error("access response unavailable");
      }
      const access = (await response.json())?.access;
      if (version !== generation) return;
      if (!pageActive || doc.hidden || !fresh(stamp) || store.getItem(deviceKey) !== device ||
          typeof access?.known !== "boolean" || typeof access.device_banned !== "boolean") {
        throw Error("access response invalid");
      }
      if (access.device_banned) {
        deny("This device is blocked from Skyway.");
        return;
      }
      view.clearTimeout(timer);
      pending = undefined;
      startTime = stamp;
      const elapsed = Math.max(view.performance.now() - stamp.mono, Date.now() - stamp.wall);
      timer = view.setTimeout(check, Math.max(0, period - elapsed));
      publish("allowed");
    } catch {
      if (version === generation) deny("Skyway could not confirm access for this device.");
    }
  }
  async function verify() {
    if (!contextAllowed || !pageActive || doc.hidden || state === "permission" || state === "checking") return;
    invalidate();
    const version = generation;
    publish("permission");
    try {
      // Must run in the child's own click event while transient activation is present.
      // A cookie-only grant does not supply a first-party localStorage handle.
      const nextStore = framed
        ? (await doc.requestStorageAccess({localStorage:true}))?.localStorage
        : view.localStorage;
      if (version !== generation) return;
      const token = nextStore?.getItem(deviceKey);
      if (typeof token !== "string" || !deviceFormat.test(token) || (device && token !== device)) {
        throw Error("original storage unavailable");
      }
      device = token;
      store = nextStore;
      await check();
    } catch {
      if (version === generation) deny("Original Skyway device access is unavailable in this browser.");
    }
  }
  function suspend() {
    invalidate();
    if (state !== "idle" && state !== "denied") publish("suspended");
  }
  function recheck() {
    if (!contextAllowed || !pageActive || doc.hidden || state === "denied" || state === "permission") return;
    if (store) void check();
    else if (!store && state === "suspended") publish("idle");
  }
  doc.addEventListener("visibilitychange", () => doc.hidden ? suspend() : recheck(), events);
  view.addEventListener("focus", recheck, events);
  view.addEventListener("storage", event => {
    if (store && (event.key === deviceKey || event.key === null)) recheck();
  }, events);
  view.addEventListener("pagehide", event => {
    pageActive = false;
    suspend();
    if (!event.persisted) { listeners.abort(); store = undefined; device = undefined; }
  }, events);
  view.addEventListener("pageshow", event => {
    pageActive = true;
    if (event.persisted) recheck();
  }, events);
  return { available:contextAllowed, verify, canPlay() {
    if (state !== "allowed") return false;
    if (!pageActive || doc.hidden) { suspend(); return false; }
    if (!fresh(startTime)) { void check(); return false; }
    return true;
  } };
}
