import { createPractice, advancePractice, movePractice } from "./practice.ts";
import { resolveMobileLaneIntent } from "../app/mobile-lane-controls";
import { createAdmission } from "./admission.js";

const byId = id => document.getElementById(id);
const action = byId("action");
const pauseButton = byId("pause");
const overlay = byId("overlay");
const road = byId("road");
const runner = byId("runner");
const itemLayer = byId("items");

mountPractice();

function mountPractice() {
  let run = null;
  let paused = false;
  let frame = null;
  let previousTime = null;
  let pointer = null;
  const sprites = new Map();
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const verifyButton = byId("verify-device");
  const gate = createAdmission(window, updateAccess);
  if (!gate.available) return;
  verifyButton.hidden = false;
  verifyButton.addEventListener("click", gate.verify, options);

  function updateAccess(status, detail) {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    previousTime = null;
    pointer = null;
    verifyButton.hidden = status === "allowed" || status === "checking" || status === "suspended";
    verifyButton.disabled = status === "permission";
    pauseButton.disabled = true;
    if (status === "allowed") {
      byId("original").hidden = true;
      if (!run) showPanel("Classic practice", "Ace · 1 HP · No healing", "Start run");
      else if (run.status === "over") showPanel("Run over", "Score " + run.score + " · Wave " + run.wave, "Run again");
      else {
        pauseButton.disabled = false;
        pauseButton.textContent = paused ? "Resume" : "Pause";
        if (paused) showPanel("Paused", "Classic · Impossible", "Resume");
        else { overlay.hidden = true; frame = requestAnimationFrame(tick); }
      }
      return;
    }
    if (status === "suspended") paused = !!run && run.status !== "over";
    if (status === "denied") {
      run = null;
      paused = false;
      sprites.clear();
      itemLayer.replaceChildren();
      byId("score").textContent = "0";
      byId("gems").textContent = "0";
      byId("wave").textContent = "1";
      byId("hp").textContent = "1";
      runner.dataset.lane = "2";
      runner.style.left = "50%";
      runner.setAttribute("aria-label", "Ace, lane 3");
      runner.classList.remove("frozen");
    }
    byId("original").hidden = window.parent !== window;
    if (status === "denied") showPanel("Practice unavailable", detail, null);
    else if (status === "idle") showPanel("Classic practice", "Check this browser’s original Skyway device to play.", null);
    else showPanel("Checking device", "Play resumes after Skyway confirms access.", null);
  }
  function showPanel(title, detail, buttonText) {
    overlay.hidden = false;
    byId("message").textContent = title;
    byId("detail").textContent = detail;
    action.hidden = !buttonText;
    if (buttonText) action.textContent = buttonText;
  }
  function render() {
    runner.style.left = ((run.lane + 0.5) * 20) + "%";
    runner.dataset.lane = String(run.lane);
    runner.setAttribute("aria-label", "Ace, lane " + (run.lane + 1));
    runner.classList.toggle("frozen", run.frozenMs > 0);
    byId("score").textContent = String(run.score);
    byId("wave").textContent = String(run.wave);
    byId("gems").textContent = String(run.gems);
    byId("hp").textContent = String(run.hearts);
    const present = new Set();
    for (const item of run.items) {
      let element = sprites.get(item.id);
      if (!element) {
        const template = byId("sprite-" + item.kind);
        if (!template) throw new Error("Unknown Classic item");
        element = document.createElement("span");
        element.className = "item " + item.kind;
        element.append(template.content.cloneNode(true));
        sprites.set(item.id, element);
        itemLayer.append(element);
      }
      element.style.left = ((item.lane + 0.5) * 20) + "%";
      element.style.top = item.y + "%";
      present.add(item.id);
    }
    for (const [id, element] of sprites) {
      if (!present.has(id)) { element.remove(); sprites.delete(id); }
    }
  }
  function tick(now) {
    frame = null;
    if (paused || !run || run.status === "over" || !gate.canPlay()) return;
    const delta = previousTime === null ? 0 : now - previousTime;
    previousTime = now;
    advancePractice(run, delta);
    render();
    if (run.status === "over") {
      pauseButton.disabled = true;
      showPanel("Run over", "Score " + run.score + " · Wave " + run.wave, "Run again");
      action.focus({ preventScroll: true });
      return;
    }
    if (run.status === "wave") showPanel("Wave clear", "The next wave starts shortly.", null);
    else overlay.hidden = true;
    frame = requestAnimationFrame(tick);
  }
  function setPaused(value) {
    if (!gate.canPlay() || !run || run.status === "over" || paused === value) return;
    paused = value;
    pointer = null;
    previousTime = null;
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    pauseButton.textContent = paused ? "Resume" : "Pause";
    if (paused) {
      showPanel("Paused", "Classic · Impossible", "Resume");
      action.focus({ preventScroll: true });
    } else {
      overlay.hidden = true;
      frame = requestAnimationFrame(tick);
    }
  }
  action.addEventListener("click", () => {
    if (!gate.canPlay()) return;
    if (paused) { setPaused(false); return; }
    if (run && run.status !== "over") return;
    sprites.clear();
    itemLayer.replaceChildren();
    run = createPractice();
    pointer = null;
    previousTime = null;
    pauseButton.disabled = false;
    pauseButton.textContent = "Pause";
    render();
    overlay.hidden = true;
    frame = requestAnimationFrame(tick);
  }, options);
  pauseButton.addEventListener("click", () => setPaused(!paused), options);
  function move(direction) {
    if (gate.canPlay() && !paused && run?.status === "running" && direction) { movePractice(run, direction); render(); }
  }
  window.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || !run || run.status === "over") return;
    const key = event.key.toLowerCase();
    if (key === "p" || key === "escape") {
      if (!event.repeat) setPaused(!paused);
      event.preventDefault();
    } else if (["arrowleft", "arrowright", "a", "d"].includes(key)) {
      event.preventDefault();
      if (!event.repeat) move(key === "a" || key === "arrowleft" ? -1 : 1);
    }
  }, options);
  road.addEventListener("pointerdown", event => {
    if (!gate.canPlay() || pointer || paused || run?.status !== "running" || event.button !== 0) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    road.setPointerCapture?.(event.pointerId);
  }, options);
  road.addEventListener("pointerup", event => {
    if (pointer?.id !== event.pointerId) return;
    const start = pointer;
    pointer = null;
    const { left, width } = road.getBoundingClientRect();
    move(resolveMobileLaneIntent({ startX:start.x, startY:start.y, endX:event.clientX,
      endY:event.clientY, roadLeft:left, roadWidth:width, laneCount:5, currentLane:run.lane }));
  }, options);
  road.addEventListener("pointercancel", () => { pointer = null; }, options);
  window.addEventListener("pagehide", event => {
    if (!event.persisted) listeners.abort();
  }, options);
  updateAccess("idle");
}
