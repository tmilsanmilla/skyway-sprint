"use client";

import { createInternalNeonAuth } from "@neondatabase/auth";
import {
  SupabaseAuthAdapter,
  type SupabaseAuthAdapterInstance,
} from "@neondatabase/auth/vanilla/adapters";
import {
  NeonPostgrestClient,
  fetchWithToken,
} from "@neondatabase/postgrest-js";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import {createSoloRunBuffer,type SoloRpcResult,type SoloView} from "./solo-run-buffer.ts";
import { notifyVersusMutation, recoverableAbilities, rejectedBeforeAbility } from "./versus-mutation.ts";

const neonDataApiUrl = process.env.NEXT_PUBLIC_NEON_DATA_API_URL?.trim();
const neonAuthProxyUrl =
  typeof window === "undefined"
    ? "http://localhost/api/auth"
    : new URL("/api/auth", window.location.origin).toString();
const neonAuth = createInternalNeonAuth<SupabaseAuthAdapterInstance>(
  neonAuthProxyUrl,
  {
    adapter: SupabaseAuthAdapter(),
  },
);
const managedAuthClient = neonAuth.adapter;
// Track and Field: the existing Managed Neon identity is the Skyway account.
export const isPixelPulseAvailable = false;
export const isPixelPulseReturnAvailable = false;
export const continueWithPixelPulse = async (..._args: unknown[]) => { throw new Error("Use Skyway sign-in."); };
export const confirmWithPixelPulse = async (..._args: unknown[]) => { throw new Error("Use Skyway sign-in."); };
export const signInForPixelLink = (credentials: {email:string;password:string}) => managedAuthClient.signInWithPassword(credentials);
const skywayAuthClient = managedAuthClient;

type DataSession = {
  userId: string;
  accessToken: string;
  pixelPulse: boolean;
};

let dataSession: DataSession | null = null;
let nativeTokenRefresh: { session: DataSession; promise: Promise<string | null> } | null = null;
const jwtClaims = (token: string): { exp?: number; sub?: string } => {
  try {
    return JSON.parse(atob(token.split(".")[1].replaceAll("-", "+").replaceAll("_", "/")));
  } catch {
    return {};
  }
};
const dataToken = async (forceRefresh = false) => {
  const current = dataSession;
  if (!current) return null;
  if (!current.pixelPulse) {
    if (!forceRefresh && (jwtClaims(current.accessToken).exp ?? 0) > Date.now() / 1000 + 30)
      return current.accessToken;
    if (nativeTokenRefresh?.session !== current) {
      const promise = (async () => {
        const { data, error } = await managedAuthClient.getBetterAuthInstance().token({
          fetchOptions: { headers: { "X-Force-Fetch": "true" } },
        });
        if (dataSession !== current) throw new Error("The signed-in account changed.");
        if (error || !data?.token || data.token.split(".").length !== 3 ||
          jwtClaims(data.token).sub !== current.userId ||
          (jwtClaims(data.token).exp ?? 0) <= Date.now() / 1000)
          throw new Error("Your session could not be refreshed. Please try again.");
        current.accessToken = data.token;
        return current.accessToken;
      })().finally(() => {
        if (nativeTokenRefresh?.session === current) nativeTokenRefresh = null;
      });
      nativeTokenRefresh = { session: current, promise };
    }
    return nativeTokenRefresh.promise;
  }
  throw new Error("Use Skyway sign-in to continue.");
};

const neonDataClient = neonDataApiUrl
  ? new NeonPostgrestClient({
      dataApiUrl: neonDataApiUrl,
      options: {
        db: { schema: "public" },
        global: {
          fetch: fetchWithToken(dataToken),
        },
      },
    })
  : null;

type DataSurface = Pick<SupabaseClient, "from" | "rpc">;
export type SkywayClient = {
  auth: typeof managedAuthClient;
  channel: SupabaseClient["channel"];
  removeChannel: SupabaseClient["removeChannel"];
} & DataSurface;
export type SkywayRpcClient = Pick<SkywayClient, "rpc">;

const databaseClient = {
  from: (relation: string) => {
    if (!neonDataClient)
      throw new Error("NEXT_PUBLIC_NEON_DATA_API_URL is not configured.");
    return neonDataClient.from(relation);
  },
  rpc: (
    functionName: string,
    args?: Record<string, unknown>,
    options?: Record<string, unknown>,
  ) => {
    if (!neonDataClient)
      return Promise.resolve({
        data: null,
        error: { message: "The Neon game database is not configured." },
      });
    const request = neonDataClient.rpc(functionName, args, options);
    const polling = ["get_1v1_state", "get_1v1_ability_state", "get_1v1_gambit_state",
      "get_photon_race_state"].includes(functionName);
    const progress = ["sync_1v1_score", "update_1v1_state", "update_1v1_terminal_state",
      "sync_1v1_progression", "six_class_checkpoint_v1", "acknowledge_six_class_events"
    ].includes(functionName);
    const ability = recoverableAbilities.has(functionName) && typeof args?.p_match_id === "string";
    if (polling || progress || ability) {
      // Release the shared queue if fetch stalls. Never replay a timeout.
      // The match owner reads back state before sending fresh progress.
      const controller = new AbortController();
      const failure = { data: null, error: { code: "MATCH_TIMEOUT", message: ability
        ? "Ability sync interrupted. Checking match state…"
        : "Match sync interrupted. Retrying…" } };
      let timeout: ReturnType<typeof globalThis.setTimeout>;
      const deadline = new Promise<typeof failure>((resolve) => {
        timeout = globalThis.setTimeout(() => {
          controller.abort();
          resolve(failure);
        }, polling ? 6_000 : 8_000);
      });
      const session = dataSession;
      const first = Promise.resolve(request.abortSignal(controller.signal));
      const result = ability && session ? first.then(async response => {
        if (controller.signal.aborted || dataSession !== session || session.pixelPulse ||
            !rejectedBeforeAbility(functionName, response.status, response.error))
          return response;
        // A routine-entry denial is safe to retry exactly once. Never repeat
        // uncertain writes or move an action to a different session.
        const rejectedToken = session.accessToken;
        if (jwtClaims(rejectedToken).sub !== session.userId) return response;
        const renewed = await dataToken(true).catch(() => null);
        if (controller.signal.aborted || dataSession !== session ||
            !renewed || renewed === rejectedToken || jwtClaims(renewed).sub !== session.userId)
          return response;
        return neonDataClient.rpc(functionName, args, options).abortSignal(controller.signal);
      }) : first;
      return Promise.race([result, deadline])
        .catch(() => failure)
        .finally(() => globalThis.clearTimeout(timeout));
    }
    return request;
  },
} as unknown as {
  from: (relation: string) => unknown;
  rpc: (
    functionName: string,
    args?: Record<string, unknown>,
    options?: Record<string, unknown>,
  ) => unknown;
};

type RealtimeMutationListener = (
  functionName: string,
  args: Record<string, unknown>,
) => void;
let realtimeMutationListener: RealtimeMutationListener | null = null;
let soloView: (()=>SoloView|null)|null=null;
export const setSoloRunView = (read:(()=>SoloView|null)|null) => {soloView=read;};
const soloRuns=createSoloRunBuffer({
 rpc:(name,args,options)=>databaseClient.rpc(name,args,options) as PromiseLike<SoloRpcResult>,
 owner:()=>dataSession?.userId??null,
 view:()=>soloView?.()??null,
 storage:()=>typeof window==="undefined"?null:window.localStorage,
});
export const retryPendingSoloRuns=()=>soloRuns.retryPending();
export const captureSoloRun=()=>soloRuns.capture();

const routedRpc = (
  functionName: string,
  args?: Record<string, unknown>,
  options?: Record<string, unknown>,
) => {
  const result = soloRuns.rpc(functionName, args, options);
  return notifyVersusMutation(result, functionName, args, realtimeMutationListener);
};

/**
 * Managed Neon Auth uses the compatibility adapter so the existing game UI can
 * keep its familiar auth method names. All data calls go to Neon Data API;
 * live 1v1 invalidation uses Cloudflare rather than a second database feed.
 */
export const supabase: SkywayClient = {
  auth: skywayAuthClient,
  channel: (() => {
    throw new Error("Supabase Realtime is not available after Neon cutover.");
  }) as SupabaseClient["channel"],
  removeChannel: (() =>
    Promise.resolve("ok")) as SupabaseClient["removeChannel"],
  from: databaseClient.from.bind(databaseClient) as SupabaseClient["from"],
  rpc: routedRpc as unknown as SupabaseClient["rpc"],
};

export const isNeonDataEnabled = Boolean(neonDataClient);

export const setDataSession = (
  session: Session | null,
  expectedUserId: string | null = session?.user.id ?? null,
) => {
  if (!session) {
    dataSession = null;
    return expectedUserId === null;
  }
  if (!expectedUserId || session.user.id !== expectedUserId || session.user.app_metadata?.provider === "pixel-pulse") return false;
  dataSession = {
    userId: expectedUserId,
    accessToken: session.access_token,
    pixelPulse: session.user.app_metadata?.provider === "pixel-pulse",
  };
  return true;
};

export const getDataAccessToken = (expectedUserId?: string | null) => {
  if (expectedUserId !== undefined && dataSession?.userId !== expectedUserId)
    return null;
  return dataSession?.accessToken ?? null;
};

// Relay bootstrap can run while no data call is active. Use the same
// refresh flight as game data and keep it bound to the original player.
export const getRealtimeAccessToken = async (expectedUserId: string) => {
  const original = dataSession;
  if (!original || original.userId !== expectedUserId) return null;
  const token = await dataToken();
  return dataSession === original ? token : null;
};

type SignOutDataRevocationOptions = {
  expectedUserId: string | null;
  notifyVersus: boolean;
  timeoutMs?: number;
};

/**
 * Revokes the shared browser Data API credential before returning. When a 1v1
 * leave is needed, only a private snapshot of the departing account's token is
 * kept for one bounded request; no later table/RPC call can reuse it.
 */
export const revokeDataSessionForSignOut = ({
  expectedUserId,
  notifyVersus,
  timeoutMs = 2_500,
}: SignOutDataRevocationOptions): Promise<boolean> => {
  const capturedSession =
    expectedUserId && dataSession?.userId === expectedUserId
      ? { ...dataSession }
      : null;
  dataSession = null;

  if (!notifyVersus || !capturedSession) return Promise.resolve(false);
  const boundedTimeoutMs = Math.max(500, Math.min(5_000, timeoutMs));

  return (async () => {
    const controller = new AbortController();
    const timer = globalThis.setTimeout(
      () => controller.abort(),
      boundedTimeoutMs,
    );
    try {
      if (neonDataApiUrl) {
        const capturedClient = new NeonPostgrestClient({
          dataApiUrl: neonDataApiUrl,
          options: {
            db: { schema: "public" },
            global: {
              fetch: fetchWithToken(async () => capturedSession.accessToken),
            },
          },
        });
        const { error } = await capturedClient
          .rpc("leave_1v1")
          .abortSignal(controller.signal);
        return !error;
      }

      return false;
    } catch {
      return false;
    } finally {
      globalThis.clearTimeout(timer);
    }
  })();
};

export const setRealtimeMutationListener = (
  listener: RealtimeMutationListener | null,
) => {
  realtimeMutationListener = listener;
};

export const ensureNeonCompatibleSession = async (session: Session | null) => {
  if (session?.user.app_metadata?.provider === "pixel-pulse") throw new Error("Use your existing Skyway sign-in.");
  if (!session || !neonDataClient) return session;

  // The Next.js session cache may contain an opaque Better Auth session token.
  // Data API needs the signed JWT from /token, never that cached session token.
  // The pinned Neon adapter routes /token through its get-session cache. With
  // a warm cache, token() otherwise returns { session, user }, not { token }.
  // Its supported force-fetch header bypasses that cache and is stripped by
  // the adapter before the request reaches our same-origin auth proxy.
  const { data, error } = await managedAuthClient
    .getBetterAuthInstance()
    .token({
      fetchOptions: { headers: { "X-Force-Fetch": "true" } },
    });
  const accessToken = data?.token;
  if (error || !accessToken || accessToken.split(".").length !== 3)
    throw new Error("Could not obtain a Neon database access token.");
  return { ...session, access_token: accessToken };
};

export const changeManagedPassword = async (
  currentPassword: string,
  newPassword: string,
) => {
  const auth = managedAuthClient.getBetterAuthInstance();
  const result = await auth.changePassword({
    currentPassword,
    newPassword,
    revokeOtherSessions: true,
  });
  return {
    error: result.error
      ? { message: result.error.message || "Password update failed." }
      : null,
  };
};

export const completeManagedPasswordReset = async (
  token: string,
  newPassword: string,
) => {
  const auth = managedAuthClient.getBetterAuthInstance();
  const result = await auth.resetPassword({ token, newPassword });
  return {
    error: result.error
      ? { message: result.error.message || "Password reset failed." }
      : null,
  };
};

type BridgeError = { message: string };

export const verifyCurrentNeonSession = async () => {
  if (!neonDataClient) return { message: "The Neon account database is not configured." } satisfies BridgeError;
  let message = "Game database is temporarily unavailable.";
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch("/api/account/bootstrap", {
        method: "POST",
        cache: "no-store",
      });
      if (response.ok) return null;
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      message = payload?.error || message;
      if (response.status >= 400 && response.status < 500) break;
    } catch {
      // A single retry covers short cold-start or network interruptions.
    }
  }
  return { message } satisfies BridgeError;
};

export const checkGuestDeviceAccess = async (deviceToken: string) => {
  try {
    const response = await fetch("/api/guest/access", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deviceToken }),
      cache: "no-store",
    });
    const payload = (await response.json().catch(() => null)) as {
      access?: {
        device_banned?: boolean;
        active_bans?: Array<{
          id: number;
          scope: string;
          expires_at: string | null;
          reason: string | null;
        }>;
      } | null;
      error?: string;
    } | null;
    if (!response.ok)
      return {
        data: null,
        error: { message: payload?.error || "Access check failed." },
      };
    return { data: payload?.access ?? null, error: null };
  } catch {
    return {
      data: null,
      error: { message: "Access check is temporarily unavailable." },
    };
  }
};
