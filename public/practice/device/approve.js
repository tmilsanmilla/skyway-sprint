// This frame runs only at the original Skyway origin, after a user opens
// Classic on Pixel. Never send a device identifier to the parent page.
(() => {
  "use strict";
  const pixel = "https://pixel-pulse-websites.vercel.app";
  const action = document.querySelector("button");
  const notice = document.querySelector("p");
  if (parent === window || parent !== top ||
      location.href !== "https://skyway-sprint.vercel.app/practice/device/approve.html" ||
      document.referrer !== pixel + "/") {
    notice.textContent = "Open Classic practice on Pixel Pulse to continue.";
    return;
  }
  let challenge = "";
  let busy = false;
  let ended = false;
  const notify = fields => parent.postMessage({ kind:"skyway-classic-device-v1", ...fields },pixel);
  addEventListener("pagehide", () => { ended = true; challenge = ""; });
  addEventListener("message", event => {
    if (event.source !== parent || event.origin !== pixel || event.data?.kind !== "skyway-classic-start-v1" ||
        challenge || busy || ended || typeof event.data.challenge !== "string" ||
        !/^[A-Za-z0-9_-]{43}$/.test(event.data.challenge)) return;
    challenge = event.data.challenge;
    action.disabled = false;
    notice.textContent = "Guest practice only. Your account and saves stay in Skyway.";
  });
  action.addEventListener("click", async () => {
    if (ended || busy || !challenge || document.hidden) return;
    busy = true;
    action.disabled = true;
    notice.textContent = "Checking this device…";
    try {
      const access = await document.requestStorageAccess({localStorage:true});
      const key = "skyway.device.v1";
      const token = access?.localStorage?.getItem(key);
      if (!token || !/^[a-f0-9-]{36}$/i.test(token) || ended || document.hidden) {
        throw Error("No original device");
      }
      const response = await fetch("/api/guest/pixel-approve",{
        method:"POST", mode:"same-origin", credentials:"omit", cache:"no-store", redirect:"error",
        referrerPolicy:"strict-origin",headers:{"Content-Type":"application/json"},
        signal:AbortSignal.timeout(6500),body:JSON.stringify({deviceToken:token,challenge}),
      });
      if (ended || document.hidden || access.localStorage.getItem(key) !== token ||
          !/application\/json/i.test(response.headers.get("content-type") || "")) throw Error("Device changed");
      const value = await response.json();
      if (ended || document.hidden || access.localStorage.getItem(key) !== token) throw Error("Device changed");
      if (response.ok && typeof value.ticket === "string" && /^[A-Za-z0-9_-]{60,768}$/.test(value.ticket)) {
        notify({ticket:value.ticket});
      } else notify({state:value.state === "blocked" ? "blocked" : "unavailable"});
    } catch { if (!ended) notify({state:"unavailable"}); }
    finally { challenge = ""; }
  });
  notify({state:"ready"});
})();
