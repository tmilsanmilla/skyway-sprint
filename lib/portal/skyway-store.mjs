import { Pool } from "pg";

// Use a regular Postgres session to keep the operation on the same backend
// that set its transaction-local claims. This is never a browser credential.
let pool;
export function serviceOptions(url) {
  // The caller pins the same database for guest and authenticated operations.
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    url.username !== "skyway_server_runtime" ||
    !url.password ||
    url.pathname !== "/neondb" ||
    (url.port && url.port !== "5432") ||
    ![
      "ep-tiny-tooth-ax0800jo.c-4.us-east-2.aws.neon.tech",
      "ep-tiny-tooth-ax0800jo-pooler.c-4.us-east-2.aws.neon.tech",
    ].includes(url.hostname)
  )
    throw Error("Unexpected game store.");
  // Build a fixed TLS connection. Do not inherit any URI parameters that
  // could redirect a connection, alter the role or relax certificate checks.
  return {
    user: url.username,
    password: decodeURIComponent(url.password),
    host: url.hostname,
    port: 5432,
    database: "neondb",
    ssl: { rejectUnauthorized: true, servername: url.hostname },
    enableChannelBinding: true,
    application_name: "skyway-portal",
    max: 3,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 2300,
    allowExitOnIdle: true,
    maxLifetimeSeconds: 120,
  };
}
export function servicePool(url) {
  if (!pool) {
    pool = new Pool(serviceOptions(url));
    // Idle sockets can be closed by Neon at any time. The driver discards
    // them automatically. Never log a connection error with credentials.
    pool.on("error", () => {});
  }
  return pool;
}
export async function runPortal(
  pool,
  contextSQL,
  portalSQL,
  params,
  probe = false,
) {
  const session = await pool.connect();
  let finished = false,
    committing = false,
    discard = false;
  try {
    await session.query(probe ? "BEGIN READ ONLY" : "BEGIN");
    await session.query("SET LOCAL statement_timeout='3s'");
    await session.query("SET LOCAL lock_timeout='1500ms'");
    const scope = await session.query(contextSQL, params);
    if (scope.rows.length !== 1 || scope.rows[0].initialized !== true)
      throw Error("Missing game context.");
    if (probe) {
      // No subject, saved data, GUC contents or connection details may
      // leave the service. Only an authenticated availability probe can
      // reach this read. It exercises the same function as real operations.
      const result = await session.query(
        "select session_user='skyway_server_runtime' and current_user=session_user as principal," +
          " current_setting('request.jwt.claims',true)::jsonb = '{\"scope\":\"pixel-check\"}'::jsonb as scoped," +
          " nullif(current_setting('pg_session_jwt.jwk',true),'') is not null as jwk",
      );
      const info = result.rows[0];
      if (!info?.principal || !info?.scoped || info.jwk)
        console.warn(
          "skyway:database/" +
            (!info?.principal ? "role" : !info.scoped ? "unscoped" : "issuer"),
        );
    }
    const { rows } = await session.query(portalSQL, params);
    committing = true;
    const result = await session.query("COMMIT");
    if (result.command !== "COMMIT") throw Error("Unconfirmed game operation.");
    finished = true;
    return rows;
  } finally {
    if (!finished) {
      discard = true;
      if (!committing) {
        try {
          await session.query("ROLLBACK");
        } catch {
          /* destroy the socket below */
        }
      }
      // A dropped COMMIT acknowledgement is never retried.
    }
    session.release(discard);
  }
}
