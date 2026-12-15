import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from "node:crypto";

// This is a guest device check only. No player, role, session or game
// authority is read or minted by these endpoints.
export const pulse = "https://pixel-pulse-websites.vercel.app";
export const classic = "https://skyway-sprint.vercel.app";
export const service = "https://skyway-device-video-game-coder.vercel.app";
export const checkPath = "/api/guest/pixel-access";
export const approvalPath = "/api/guest/pixel-approve";
const deviceName = "__Host-skywayClassicDevice";
const startName = "__Host-skywayClassicStart";
const enrollmentAge = 120;
const ticketAge = 30;
const deviceAge = 60 * 24 * 60 * 60;
const deviceFormat = /^[a-f0-9-]{36}$/i;
const challengeFormat = /^[A-Za-z0-9_-]{43}$/;
const opaqueFormat = /^[A-Za-z0-9_-]{60,768}$/;
type Context = {
  secret: () => string | null;
  inspect: (request: Request, token: string, secret: string) => Promise<"allowed" | "blocked" | "limited" | "unavailable">;
  enabled: () => boolean;
  now?: () => number;
};

function field(cookie: string, name: string) {
  const matches = cookie.split(";").map(item => item.trim()).filter(item => item.startsWith(name + "="));
  if (matches.length > 1) throw Error("Duplicate cookie");
  return matches[0]?.slice(name.length + 1);
}
function cookie(headers: Headers,name: string, value: string, seconds: number) {
  headers.append("Set-Cookie", name + "=" + value + "; Path=/; Secure; HttpOnly; SameSite=None; Partitioned; Max-Age=" + seconds);
}
function challenge(start: string) {
  return createHash("sha256").update("classic-start-v1|" + start).digest("base64url");
}
function purpose(label: string) {
  return Buffer.from("skyway-classic-guest-v1|" + pulse + "|" + service + "|" + label);
}
function seal(key: Buffer, label: string, value: object) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm",key,iv);
  cipher.setAAD(purpose(label));
  return Buffer.concat([iv,cipher.update(JSON.stringify(value),"utf8"),cipher.final(),cipher.getAuthTag()]).toString("base64url");
}
function unseal(key: Buffer, label: string, raw: unknown, age: number, now: number) {
  if (typeof raw !== "string" || !opaqueFormat.test(raw)) return null;
  try {
    const bytes = Buffer.from(raw,"base64url");
    if (raw !== bytes.toString("base64url")) return null;
    const cipher = createDecipheriv("aes-256-gcm",key,bytes.subarray(0,12));
    cipher.setAAD(purpose(label));
    cipher.setAuthTag(bytes.subarray(-16));
    const parsed = JSON.parse(Buffer.concat([cipher.update(bytes.subarray(12,-16)),cipher.final()]).toString("utf8"));
    if (!Number.isSafeInteger(parsed?.issued) || parsed.issued > now || now - parsed.issued >= age*1000) return null;
    return parsed;
  } catch { return null; }
}

async function readCommand(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) throw Error("No body");
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    size += chunk.value.byteLength;
    if (size > 1100) {
      await reader.cancel();
      throw Error("Message too large");
    }
    chunks.push(chunk.value);
  }
  const value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  if (!value || typeof value !== "object" || Array.isArray(value)) throw Error("Object required");
  return value;
}
const exactKeys = (value: object, keys: string) => Object.keys(value).sort().join(",") === keys;

export function deviceHandler(side: "approve" | "service", options: Context) {
  const now = options.now ?? Date.now;
  const provider = side === "approve" ? classic : service;
  const external = new URL(provider);
  const path = side === "approve" ? approvalPath : checkPath;
  const origin = side === "approve" ? classic : pulse;
  return async function handle(request: Request) {
    const headers = new Headers({
      "Cache-Control":"private, no-store",
      "Vary":"Origin",
      "X-Content-Type-Options":"nosniff",
      "Referrer-Policy":"no-referrer",
      "Content-Security-Policy":"default-src 'none'; frame-ancestors 'none'",
    });
    const reply = (status: number, data: object) => Response.json(data,{status,headers});
    const denied = () => reply(403,{state:"denied"});
    const unavailable = () => reply(503,{state:"unavailable"});
    // Next can construct the URL using its internal listener address. Only
    // the exact public Host selects the site. Never infer authority from an
    // Origin, user-supplied forwarding header or the listener address.
    const routed = new URL(request.url);
    if (!options.enabled() || request.headers.get("host") !== external.host ||
        routed.protocol !== external.protocol || routed.href !== routed.origin + path)
      return reply(404,{state:"unavailable"});
    if (request.headers.get("origin") !== origin || request.headers.has("authorization")) return denied();
    if (side === "service") {
      headers.set("Access-Control-Allow-Origin",pulse);
      headers.set("Access-Control-Allow-Credentials","true");
      if (request.method === "OPTIONS") {
        if (request.headers.get("access-control-request-method") !== "POST" ||
            request.headers.get("access-control-request-headers")?.toLowerCase() !== "content-type") return denied();
        headers.set("Access-Control-Allow-Methods","POST");
        headers.set("Access-Control-Allow-Headers","Content-Type");
        return new Response(null,{status:204,headers});
      }
    }
    if (request.method !== "POST" || !/^application\/json(?:;|$)/i.test(request.headers.get("content-type") || "")) return denied();
    const secret = options.secret();
    if (!secret || secret.length < 32) return unavailable();
    const key = Buffer.from(hkdfSync("sha256",secret,"skyway-classic-guest-only",purpose("v1"),32));
    const started = now();
    const tick = performance.now();
    const fresh = () => options.enabled() && now() >= started && now()-started < 5000 &&
      performance.now()-tick >= 0 && performance.now()-tick < 5000;
    let data, held, start;
    try {
      data = await readCommand(request);
      const raw = request.headers.get("cookie") || "";
      held = field(raw,deviceName);
      start = field(raw,startName);
    } catch { return denied(); }
    if (!fresh()) return unavailable();

    let device: string;
    let deadline: number;
    if (side === "approve") {
      if (!exactKeys(data,"challenge,deviceToken") || typeof data.deviceToken !== "string" ||
          !deviceFormat.test(data.deviceToken) || typeof data.challenge !== "string" || !challengeFormat.test(data.challenge)) return denied();
      device = data.deviceToken;
      deadline = started + ticketAge*1000;
    } else if (data.op === "check" && exactKeys(data,"op")) {
      if (held === undefined) {
        const startValue = seal(key,"start",{ issued:started, salt:randomBytes(32).toString("base64url") });
        cookie(headers,startName,startValue,enrollmentAge);
        return reply(200,{state:"transfer",challenge:challenge(startValue)});
      }
      const receipt = unseal(key,"device",held,deviceAge,started);
      if (!receipt || !deviceFormat.test(receipt.device)) {
        cookie(headers,deviceName,"",0);
        return reply(409,{state:"expired"});
      }
      device = receipt.device;
      deadline = receipt.issued + deviceAge*1000;
    } else if (data.op === "finish" && exactKeys(data,"op,ticket") && !held && start) {
      const pending = unseal(key,"start",start,enrollmentAge,started);
      const ticket = unseal(key,"ticket",data.ticket,ticketAge,started);
      if (!pending || !ticket || ticket.challenge !== challenge(start) || !deviceFormat.test(ticket.device)) return denied();
      device = ticket.device;
      deadline = Math.min(pending.issued + enrollmentAge*1000,ticket.issued + ticketAge*1000);
    } else return denied();

    try {
      const decision = await options.inspect(request,device,secret);
      if (!fresh() || now() >= deadline || options.secret() !== secret) return unavailable();
      if (decision === "limited") {
        headers.set("Retry-After","60");
        return reply(429,{state:"limited"});
      }
      if (decision === "blocked") return reply(403,{state:"blocked"});
      if (decision !== "allowed") return unavailable();
      if (side === "approve") {
        return reply(200,{ticket:seal(key,"ticket",{issued:started,device,challenge:data.challenge})});
      }
      if (data.op === "finish") {
        // Only initial import sets the deadline. No credential is returned to
        // Pixel. Require the next independent request to present this cookie.
        cookie(headers,startName,"",0);
        cookie(headers,deviceName,seal(key,"device",{issued:started, device}),deviceAge);
        return reply(200,{state:"stored"});
      }
      return reply(200,{state:"allowed",validMs:Math.min(30_000, deadline - started)});
    } catch { return unavailable(); }
  };
}
