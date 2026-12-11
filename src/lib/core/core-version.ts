// Core version check: compares Thunder Core's `GET /api/core/v1/version` with CORE_MIN_VERSION.
//
// Report-only. A Core that is too old is logged as an error and shown on `/api/proxy/__config`, but
// requests are not blocked: blocking would take the whole app down for screens that still work, and
// it would turn a deploy-order mistake into an outage. A Core without `/version` (404, every Core
// before PR #489, including production until its next release) or one that cannot be reached is
// logged as a warning and treated the same way.
//
// Server-only in practice (callers pass CORE_API_URL), but it imports nothing so that
// `core-version.check.mts` can run it under plain Node.

export type CoreVersionStatus =
  | { status: "skipped"; reason: "no-min-version" | "no-core-url" }
  | { status: "ok"; version: string; minVersion: string; commit: string | null; environment: string | null }
  | { status: "too-old"; version: string; minVersion: string; commit: string | null; environment: string | null }
  | { status: "unknown"; reason: "not-found" | "unreachable" | "invalid-response"; minVersion: string; detail: string };

export type CoreVersionConfig = { coreApiUrl: string; minVersion: string };

type Deps = {
  fetch?: typeof fetch;
  now?: () => number;
  log?: { warn: (message: string) => void; error: (message: string) => void };
};

export const CORE_VERSION_CACHE_MS = 5 * 60 * 1000;
const TIMEOUT_MS = 3000;

/** `major.minor.patch`, optional leading `v`; a pre-release or build suffix is ignored. */
export function parseSemver(value: string): [number, number, number] | null {
  const match = /^v?(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/.exec(value.trim());
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
}

/** Negative when `a < b`, 0 when equal, positive when `a > b`. Both must already parse. */
export function compareSemver(a: string, b: string): number {
  const x = parseSemver(a);
  const y = parseSemver(b);
  if (!x || !y) throw new Error(`Not a SemVer version: ${!x ? a : b}`);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

/** One uncached check. Never throws. */
export async function checkCoreVersion(config: CoreVersionConfig, deps: Deps = {}): Promise<CoreVersionStatus> {
  const { coreApiUrl, minVersion } = config;
  if (!minVersion) return { status: "skipped", reason: "no-min-version" };
  if (!coreApiUrl) return { status: "skipped", reason: "no-core-url" };
  const doFetch = deps.fetch ?? fetch;
  const url = `${coreApiUrl.replace(/\/+$/, "")}/api/core/v1/version`;
  let res: Response;
  try {
    res = await doFetch(url, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (err) {
    return { status: "unknown", reason: "unreachable", minVersion, detail: err instanceof Error ? err.message : String(err) };
  }
  if (res.status === 404) return { status: "unknown", reason: "not-found", minVersion, detail: `${url} -> HTTP 404` };
  if (!res.ok) return { status: "unknown", reason: "unreachable", minVersion, detail: `${url} -> HTTP ${res.status}` };
  const body = await res.json().catch(() => null);
  const data = body?.data;
  const version = typeof data?.version === "string" ? data.version : "";
  if (!parseSemver(version)) {
    return { status: "unknown", reason: "invalid-response", minVersion, detail: `version ${JSON.stringify(data?.version)}` };
  }
  const commit = typeof data.commit === "string" ? data.commit : null;
  const environment = typeof data.environment === "string" ? data.environment : null;
  const status = compareSemver(version, minVersion) < 0 ? "too-old" : "ok";
  return { status, version, minVersion, commit, environment };
}

/** Logs a result. `too-old` is an error; `unknown` is a warning and does not block anything. */
export function logCoreVersionStatus(result: CoreVersionStatus, log: NonNullable<Deps["log"]> = console): void {
  if (result.status === "too-old") {
    log.error(`[core-version] Thunder Core ${result.version} is below CORE_MIN_VERSION ${result.minVersion}. Requests are not blocked; deploy a newer Core.`);
  } else if (result.status === "unknown") {
    const why = result.reason === "not-found"
      ? "Core has no /api/core/v1/version yet (older Core)"
      : result.reason === "unreachable" ? "Core version endpoint is unreachable" : "Core version response is not SemVer";
    log.warn(`[core-version] ${why}; cannot check CORE_MIN_VERSION ${result.minVersion}. Continuing. (${result.detail})`);
  }
}

// On globalThis, not module scope: Next bundles instrumentation.ts and each route separately, so a
// module-level cache would exist once per bundle and log the same outcome once per bundle.
type CacheState = { cached: { key: string; at: number; result: Promise<CoreVersionStatus> } | null; lastLogged: string };
const store = globalThis as typeof globalThis & { __thunderOneCoreVersion?: CacheState };
const state = (store.__thunderOneCoreVersion ??= { cached: null, lastLogged: "" });

/**
 * Cached check (one per server instance, CORE_VERSION_CACHE_MS). Logs only when the outcome changes,
 * so a Core without `/version` warns once per instance rather than every few minutes.
 */
export function getCoreVersionStatus(config: CoreVersionConfig, deps: Deps = {}): Promise<CoreVersionStatus> {
  const now = (deps.now ?? Date.now)();
  const key = `${config.coreApiUrl}|${config.minVersion}`;
  const { cached } = state;
  if (cached && cached.key === key && now - cached.at < CORE_VERSION_CACHE_MS) return cached.result;
  const result = checkCoreVersion(config, deps).then((value) => {
    const signature = JSON.stringify([value.status, "version" in value ? value.version : value.reason, value.status === "skipped" ? "" : value.minVersion]);
    if (signature !== state.lastLogged) {
      state.lastLogged = signature;
      logCoreVersionStatus(value, deps.log);
    }
    return value;
  });
  state.cached = { key, at: now, result };
  return result;
}

/** Test seam: forget the cached result and the last logged outcome. */
export function resetCoreVersionCache(): void {
  state.cached = null;
  state.lastLogged = "";
}
