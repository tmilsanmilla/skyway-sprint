import assert from "node:assert/strict";
import test from "node:test";
import { CloudflareVersusRealtime } from "./cloudflare-realtime.ts";
import { PEER_CONTROL_RATE_LIMIT } from "./realtime-peer-limits.ts";

// Exercise the client, with only the clock, network and browser APIs replaced.
const settle = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};
class Wire extends EventTarget {
  sent = [];
  close() { this.readyState = "closed"; }
  send(raw) { this.sent.push(JSON.parse(raw)); }
  emit(type, props = {}) {
    this.dispatchEvent(Object.assign(new Event(type), props));
  }
  receive(payload) {
    this.emit("message", { data: JSON.stringify({ v: 1, ...payload }) });
  }
}
function fixture(t) {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"], now: 10_000 });
  const sockets = [], peers = [], bootstrap = [], fallback = [];
  const relay = new CloudflareVersusRealtime();
  const hooks = {
    onInvalidate() {}, onOpponentLane() {}, onPeerStatus() {},
    onFallback(text) { fallback.push(text); },
  };
  const globals = {
    window: Object.assign(new EventTarget(), {
      setInterval, clearInterval, setTimeout, clearTimeout,
      sessionStorage: { getItem: () => "synthetic_device" },
    }),
    fetch: async (url, init) => {
      assert.equal(url, "/api/realtime/bootstrap");
      assert.equal(init.method, "POST");
      bootstrap.push(JSON.parse(init.body));
      return Response.json({
        signalingUrl: "https://relay.invalid", ticket: "fake" + bootstrap.length,
        iceServers: [{ urls: "turns:relay.invalid" }],
      });
    },
    WebSocket: class extends Wire {
      static OPEN = 1;
      readyState = 0;
      constructor() { super(); sockets.push(this); }
      open() { this.readyState = 1; this.emit("open"); }
      drop(code) { this.readyState = 3; this.emit("close", { code }); }
    },
    RTCPeerConnection: class extends Wire {
      channels = {};
      connectionState = "new";
      constructor() { super(); peers.push(this); }
      createDataChannel(label) {
        return this.channels[label] = Object.assign(new Wire(), {
          label, readyState: "open", bufferedAmount: 0,
        });
      }
      async createOffer() { return { sdp: "offer" }; }
      async setLocalDescription() {}
      transition(state) {
        this.connectionState = state;
        this.emit("connectionstatechange");
      }
    },
  };
  for (const [name, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, value });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, name, previous);
      else delete globalThis[name];
    });
  }
  const tick = async (ms) => { t.mock.timers.tick(ms); await settle(); };
  const connect = () => relay.connect("test_match", () => "fake", hooks);
  const welcome = async () => {
    const socket = sockets.at(-1);
    socket.open();
    socket.receive({ type: "welcome", initiator: true, peerPresent: true });
    await settle();
    peers.at(-1).transition("connected");
  };
  return { relay, sockets, peers, bootstrap, fallback, tick, connect, welcome };
}

test("an abnormal socket loss rejoins even while WebRTC looks connected", async (t) => {
  const f = fixture(t);
  await f.connect();
  await f.welcome();
  f.sockets[0].drop(1006);
  await f.tick(999);
  assert.equal(f.sockets.length, 1);
  await f.tick(1);
  assert.equal(f.sockets.length, 2);
  assert.deepEqual(f.bootstrap[0], f.bootstrap[1]);
  await f.welcome();
  assert.equal(f.peers.length, 2);
  f.relay.close();
});

test("a silent socket gets a fresh ticket after missed replies, not on a good pong", async (t) => {
  const f = fixture(t);
  await f.connect();
  f.sockets[0].open();
  for (let i = 0; i < 4; i++) {
    await f.tick(8_000);
    const ping = f.sockets[0].sent.at(-1);
    assert.equal(ping.type, "ping");
    f.sockets[0].receive({ type: "pong", seq: ping.seq });
  }
  assert.equal(f.bootstrap.length, 1);
  for (let i = 0; i < 3; i++) await f.tick(8_000);
  await f.tick(1_000);
  assert.equal(f.sockets.length, 2);
  f.sockets[0].drop(1006);
  await f.tick(2_000);
  assert.equal(f.bootstrap.length, 2);
  f.relay.close();
});

test("a stalled handshake retries within bounds and can resume on network restoration", async (t) => {
  const f = fixture(t);
  await f.connect();
  for (const delay of [1_000, 2_000, 4_000]) {
    await f.tick(10_000);
    await f.tick(delay);
  }
  await f.tick(20_000);
  assert.equal(f.bootstrap.length, 4);
  assert.equal(f.fallback.length, 1);
  window.dispatchEvent(new Event("online"));
  window.dispatchEvent(new Event("online"));
  await settle();
  assert.equal(f.bootstrap.length, 5);
  f.relay.close();
});

test("short peer interruptions heal in place, sustained failure renegotiates once", async (t) => {
  const f = fixture(t);
  await f.connect();
  await f.welcome();
  f.peers[0].transition("disconnected");
  await f.tick(2_000);
  f.peers[0].transition("connected");
  await f.tick(3_000);
  assert.equal(f.sockets.length, 1);
  f.peers[0].transition("failed");
  f.peers[0].transition("failed");
  await f.tick(3_000);
  await f.tick(1_000);
  assert.equal(f.sockets.length, 2);
  await f.welcome();
  f.peers[0].transition("failed");
  await f.tick(5_000);
  assert.equal(f.sockets.length, 2);
  f.relay.close();
});

test("retired Strict Mode sockets cannot stop the current relay or fight its replacement", async (t) => {
  const f = fixture(t);
  await f.connect();
  await f.connect();
  f.sockets[0].drop(4001);
  await f.welcome();
  await f.tick(8_000);
  assert.equal(f.sockets[1].sent.at(-1).type, "ping");
  f.sockets[1].drop(4001);
  window.dispatchEvent(new Event("online"));
  await f.tick(30_000);
  assert.equal(f.bootstrap.length, 2);
  f.relay.close();
});

test("rate and protocol rejections never trigger an automatic reconnect", async (t) => {
  const f = fixture(t);
  for (const code of [1000, 1008, 4002, 4003, 4008]) {
    await f.connect();
    const count = f.sockets.length;
    f.sockets.at(-1).drop(code);
    window.dispatchEvent(new Event("online"));
    await f.tick(15_000);
    assert.equal(f.sockets.length, count);
  }
  f.relay.close();
});

test("hundreds of successful mutations coalesce below the receiving quota, even during movement", async (t) => {
  const f = fixture(t);
  await f.connect();
  await f.welcome();
  const { control, motion } = f.peers[0].channels;
  for (let i = 0; i < 200; i++) {
    f.relay.sendInvalidate(["match"], "score");
    f.relay.sendInvalidate(["ability"], "ability");
    await f.tick(50);
  }
  assert.ok(control.sent.length > 1 && control.sent.length < PEER_CONTROL_RATE_LIMIT);
  for (const [i, hint] of control.sent.entries()) {
    assert.equal(hint.seq, i + 1);
    assert.deepEqual(hint.domains, ["match", "ability"]);
  }
  motion.send = () => { throw new Error("data channel closed during send"); };
  assert.doesNotThrow(() => f.relay.sendMotion(2));
  const previous = control.sent.length;
  f.relay.sendInvalidate(["match"], "attack");
  f.relay.close();
  await f.tick(20_000);
  assert.equal(control.sent.length, previous);
  assert.equal(f.sockets.length, 1);
});
