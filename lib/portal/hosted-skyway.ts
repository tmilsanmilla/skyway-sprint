import { createHash } from "node:crypto";
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";
import { neon } from "@neondatabase/serverless";
import { runPortal, servicePool, serviceOptions } from "./skyway-store.mjs";
const host = "skyway-device-video-game-coder.vercel.app";
const path = "/api/skyway/hosted";
const endpoint = "https://" + host + path;
const audience = endpoint + "#actor-v1";
const issuer = "https://pixel-pulse-websites.vercel.app/api/sso";
const purpose = "pixel-pulse-skyway-game-v1";
const owner = "video-game-coder";
const workloadIssuer = "https://oidc.vercel.com/" + owner;
const subject =
  "owner:" + owner + ":project:pixel-pulse-websites:environment:production";
const timeoutDuration = 1550;
const deployments = createRemoteJWKSet(
  new URL(workloadIssuer + "/.well-known/jwks"),
  { timeoutDuration },
);
const accounts = createRemoteJWKSet(new URL(issuer + "/jwks"), {
  timeoutDuration,
});
const sha = (v: string) => createHash("sha256").update(v).digest("hex");
const uuid = (s: unknown): s is string =>
  typeof s === "string" &&
  /^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(
    s,
  );
const receipt = (s: unknown): s is string => uuid(s) && s[14] === "4";
const object = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const exact = (v: Record<string, unknown>, ...keys: string[]) =>
  Object.keys(v).sort().join("\0") === keys.sort().join("\0");
const seconds = (n: unknown): n is number =>
  typeof n === "number" && Number.isSafeInteger(n) && n > 0;
const compact = (v: unknown): v is string =>
  typeof v === "string" &&
  v.length <= 8192 &&
  /^[\w-]+\.[\w-]+\.[\w-]+$/.test(v);
const response = (status: number, b: object) =>
  Response.json(b, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
    },
  });
const denied = () => response(401, { error: "Refresh your game session." });
const unavailable = () =>
  response(503, { error: "Skyway is unavailable right now." });

type Proof = {
  subject?: string;
  epoch?: number;
  installation?: string;
  network?: string;
  operation: string;
  nonce: string;
  issued: number;
  until: number;
};
type Query = (
  text: string,
  values: unknown[],
) => Promise<Record<string, unknown>[]>;
type Options = {
  workloadKeys?: JWTVerifyGetKey;
  actorKeys?: JWTVerifyGetKey;
  now?: () => number;
  tick?: () => number;
  query?: Query;
  enabled?: () => boolean;
};
function production() {
  return (
    process.env.VERCEL_ENV === "production" &&
    process.env.VERCEL_PROJECT_ID === "prj_NbK8gQ7wZsO5dTWEG7jK9ASBILqR" &&
    (!process.env.VERCEL_TEAM_ID ||
      process.env.VERCEL_TEAM_ID === "team_K8tRmzzT1cJqnJT1mhkUrlkM")
  );
}
function originalDatabase() {
  const uri = process.env.NEON_SERVER_DATABASE_URL?.trim();
  if (!uri) throw Error("Missing game storage.");
  const url = new URL(uri);
  serviceOptions(url);
  const sql = neon(uri);
  return async (statement: string, params: unknown[]) => {
    if (statement === guestSQL) return sql.query(guestSQL, params);
    if (statement !== portalSQL || params.length !== 2)
      throw Error("Unexpected Skyway operation.");
    return runPortal(
      servicePool(url),
      contextSQL,
      portalSQL,
      params,
      params[0] === '{"kind":"availability"}',
    );
  };
}
const hex = (s: unknown): s is string =>
  typeof s === "string" && /^[0-9a-f]{64}$/.test(s);
const int = (s: unknown): s is number =>
  typeof s === "number" && Number.isSafeInteger(s) && s >= 0;

async function proofFor(
  workload: string,
  token: string,
  serialized: string,
  options: Options,
): Promise<Proof | null> {
  const {
    workloadKeys = deployments,
    actorKeys = accounts,
    now = Date.now,
  } = options;
  const { payload: w } = await jwtVerify(workload, workloadKeys, {
    issuer: workloadIssuer,
    audience: endpoint,
    subject,
    algorithms: ["RS256"],
    currentDate: new Date(now()),
    requiredClaims: ["exp", "iat"],
  });
  if (
    w.aud !== endpoint ||
    w.owner_id !== "team_K8tRmzzT1cJqnJT1mhkUrlkM" ||
    w.owner !== owner ||
    w.project_id !== "prj_PdMinHYUH9dcWSLJuIAdg2IAJcrY" ||
    w.project !== "pixel-pulse-websites" ||
    w.environment !== "production" ||
    !object(w.act) ||
    w.act.aud !== "https://vercel.com/" + owner ||
    !seconds(w.act.iat) ||
    !seconds(w.iat) ||
    !seconds(w.exp) ||
    w.act.iat > w.iat ||
    w.iat > now() / 1000
  )
    return null;
  const { payload: a } = await jwtVerify(token, actorKeys, {
    issuer,
    audience,
    algorithms: ["EdDSA"],
    currentDate: new Date(now()),
    requiredClaims: ["exp", "iat", "jti", "sub"],
  });
  const standard = [
    "aud",
    "iss",
    "sub",
    "purpose",
    "operation",
    "iat",
    "exp",
    "jti",
    "observed_at",
    "body_hash",
    "workload_hash",
  ];
  if (
    a.aud !== audience ||
    !receipt(a.jti) ||
    !seconds(a.iat) ||
    !seconds(a.exp) ||
    a.iat >= a.exp ||
    a.exp > a.iat + 5 ||
    !seconds(a.observed_at) ||
    a.observed_at > now() ||
    Math.floor(a.observed_at / 1000) !== a.iat ||
    a.workload_hash !== sha(workload) ||
    a.body_hash !== sha(serialized)
  )
    return null;
  if (typeof a.operation !== "string") return null;
  const stamp = {
    nonce: a.jti,
    issued: a.iat,
    until: Math.min(a.exp, w.exp) * 1000,
    operation: a.operation,
  };
  if (now() >= stamp.until) return null;
  if (
    a.purpose === purpose + "-availability" &&
    exact(a, ...standard) &&
    a.sub === "service-only" &&
    a.operation === "availability" &&
    serialized === '{"kind":"availability"}'
  )
    return stamp;
  if (!hex(a.device_hash)) return null;
  if (
    a.purpose === purpose + "-guest" &&
    exact(a, ...standard, "device_hash", "network_hash") &&
    a.sub === "guest-only" &&
    a.operation === "guest" &&
    hex(a.network_hash) &&
    serialized === '{"kind":"guest"}'
  )
    return { ...stamp, installation: a.device_hash, network: a.network_hash };
  if (
    a.purpose !== purpose ||
    !exact(a, ...standard, "credential_version", "device_hash") ||
    !uuid(a.sub) ||
    !int(a.credential_version) ||
    !["session", "lookup", "connect", "game"].includes(a.operation)
  )
    return null;
  return {
    ...stamp,
    subject: a.sub,
    epoch: a.credential_version,
    installation: a.device_hash,
  };
}
function legitimate(raw: unknown, stamp: Proof) {
  if (!object(raw) || raw.kind !== stamp.operation) return false;
  if (["session", "availability", "guest"].includes(stamp.operation))
    return exact(raw, "kind");
  if (stamp.operation === "lookup")
    return (
      exact(raw, "kind", "address") &&
      typeof raw.address === "string" &&
      raw.address.length <= 254
    );
  if (stamp.operation === "game")
    return (
      exact(raw, "kind", "player", "calls") &&
      uuid(raw.player) &&
      Array.isArray(raw.calls) &&
      raw.calls.length > 0 &&
      raw.calls.length <= 12 &&
      raw.calls.every(
        (x) =>
          object(x) &&
          exact(x, "name", "args") &&
          typeof x.name === "string" &&
          /^[a-z][a-z0-9_]{0,79}$/.test(x.name) &&
          object(x.args),
      )
    );
  const p = raw.profile;
  if (
    stamp.operation !== "connect" ||
    !object(p) ||
    !exact(
      p,
      "subject",
      "username",
      "email",
      "email_verified",
      "credential_version",
      "profile_version",
      "proof_id",
      "flow",
      "authenticated",
      "deadline",
    ) ||
    p.subject !== stamp.subject ||
    p.credential_version !== stamp.epoch ||
    typeof p.username !== "string" ||
    typeof p.email !== "string" ||
    !int(p.profile_version) ||
    p.email_verified !== true ||
    !receipt(p.proof_id) ||
    !hex(p.flow) ||
    !seconds(p.authenticated) ||
    !seconds(p.deadline) ||
    stamp.until > p.deadline ||
    p.deadline > (p.authenticated + 90) * 1000
  )
    return false;
  if (raw.action === "create") return exact(raw, "kind", "action", "profile");
  return (
    raw.action === "link" &&
    exact(raw, "kind", "action", "profile", "native") &&
    object(raw.native) &&
    exact(raw.native, "id", "version", "session") &&
    uuid(raw.native.id) &&
    uuid(raw.native.session) &&
    hex(raw.native.version)
  );
}
// Only the original service role sets a temporary game context. It uses
// both statements in one transaction on the same backend. The
// privileged operation checks the original owner, device and fresh receipt.
// The materialized dependency first loads the Neon identity reader while
// the connection is empty. It must finish before setting the actor context.
// No claims may survive a commit, an aborted request, or a pooled connection.
const contextSQL = `with identity_reader as materialized (
  select app_private.skyway_portal('{"kind":"initialize"}'::jsonb,
    pg_catalog.jsonb_build_object('operation','initialize',
      'nonce',$2::jsonb->'nonce','issued',$2::jsonb->'issued','until',$2::jsonb->'until')) as status
)
select pg_catalog.set_config('request.jwt.claims',
    case $1::jsonb->>'kind'
      when 'game' then pg_catalog.jsonb_build_object(
        'iss','https://pixel-pulse-websites.vercel.app/api/sso',
        'sub',$1::jsonb->>'player','skyway_auth','pixel-portal-transaction-v1',
        'jti',$2::jsonb->>'nonce')::text
      when 'availability' then '{"scope":"pixel-check"}'
      else '{}' end,true) is not null as initialized
from identity_reader where status='{"initialized":true}'::jsonb`;
const portalSQL = `select app_private.skyway_portal($1::jsonb,$2::jsonb) as result`;
const guestSQL =
  "select app_private.check_guest_device($1::text,$2::text,$3::text) as result";
export function createHostedSkyway(options: Options = {}) {
  const {
    enabled = production,
    now = Date.now,
    tick = () => performance.now(),
  } = options;
  return async function handle(request: Request) {
    const url = new URL(request.url),
      h = request.headers;
    if (
      !enabled() ||
      request.method !== "POST" ||
      url.protocol !== "https:" ||
      url.pathname !== path ||
      url.search ||
      h.get("host") !== host ||
      (h.has("x-forwarded-host") && h.get("x-forwarded-host") !== host)
    )
      return response(404, { error: "Not found." });
    if (h.has("cookie") || h.has("origin") || h.has("sec-fetch-site"))
      return response(403, { error: "Access denied." });
    if (
      !/^application\/json(?:;\s*charset=utf-8)?$/i.test(
        h.get("content-type") || "",
      )
    )
      return response(415, { error: "Send JSON." });
    const workload = h
      .get("authorization")
      ?.match(/^Bearer ([\w.-]{1,8192})$/)?.[1];
    if (!compact(workload)) return denied();
    if (Number(h.get("content-length")) > 1351680)
      return response(413, { error: "Request too large." });
    const started = now(),
      startTick = tick();
    let envelope;
    try {
      const raw = await request.text();
      if (Buffer.byteLength(raw) > 1351680)
        return response(413, { error: "Request too large." });
      envelope = JSON.parse(raw);
    } catch {
      return denied();
    }
    if (
      !object(envelope) ||
      !exact(envelope, "payload", "actorProof") ||
      !compact(envelope.actorProof) ||
      typeof envelope.payload !== "string" ||
      Buffer.byteLength(envelope.payload) > 589824
    )
      return denied();
    let verified;
    try {
      verified = await proofFor(
        workload,
        envelope.actorProof,
        envelope.payload,
        options,
      );
    } catch {
      return denied();
    }
    if (!verified) return denied();
    let command: unknown;
    try {
      command = JSON.parse(envelope.payload);
    } catch {
      return denied();
    }
    if (!legitimate(command, verified)) return denied();
    const fresh = () =>
      now() >= started &&
      now() < verified.until &&
      tick() >= startTick &&
      tick() - startTick < verified.until - started;
    if (!fresh()) return denied();
    try {
      const query = options.query ?? originalDatabase();
      const guest = verified.operation === "guest";
      const rows = guest
        ? await query(guestSQL, [
            verified.installation,
            verified.network,
            sha("guest|" + verified.installation),
          ])
        : await query(portalSQL, [envelope.payload, JSON.stringify(verified)]);
      if (!fresh()) return denied();
      if (rows.length !== 1 || !object(rows[0].result)) return unavailable();
      const result = rows[0].result;
      if (guest) {
        if (result.rate_limited === true)
          return response(429, { state: "busy" });
        if (
          result.rate_limited !== false ||
          !object(result.access) ||
          typeof result.access.known !== "boolean" ||
          typeof result.access.device_banned !== "boolean"
        )
          return unavailable();
        return response(200, {
          state: result.access.device_banned ? "blocked" : "allowed",
        });
      }
      if (verified.operation === "availability")
        return result.ready === true
          ? response(200, { ready: true })
          : unavailable();
      if (
        typeof result.state !== "string" ||
        ![
          "ready",
          "new",
          "native",
          "unverified",
          "conflict",
          "connect",
          "ok",
        ].includes(result.state)
      )
        return unavailable();
      return response(200, result);
    } catch (error) {
      const code = object(error) ? error.code : null;
      // Only verified, server-only probes emit a category. Production
      // requests never log a payload, player, URL, SQL text or exception.
      if (verified.operation === "availability") {
        const mark =
          error instanceof Error &&
          error.message === "Runtime check unavailable"
            ? "context"
            : code === "42501"
              ? "permission"
              : code === "P0001"
                ? "database"
                : code === "40001"
                  ? "serialization"
                  : code === "23505"
                    ? "duplicate"
                    : "unavailable";
        console.warn("skyway:availability/" + mark);
      }
      if (code === "42501") return response(403, { state: "denied" });
      if (code === "23505" || code === "40001" || code === "P0001")
        return response(409, { state: "conflict" });
      if (typeof code === "string" && code.startsWith("22"))
        return response(400, { state: "invalid" });
      return unavailable();
    }
  };
}
