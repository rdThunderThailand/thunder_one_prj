/**
 * Runnable check for the Core version check (CORE_MIN_VERSION):
 *
 *     node src/lib/core/core-version.check.mts
 *
 * node:assert plus Node's native TS stripping, same as the other *.check.mts files.
 */
import assert from "node:assert/strict";
import {
  CORE_VERSION_CACHE_MS,
  checkCoreVersion,
  compareSemver,
  getCoreVersionStatus,
  parseSemver,
  resetCoreVersionCache,
} from "./core-version.ts";

// --- SemVer parsing and comparison -------------------------------------------------------------
assert.deepEqual(parseSemver("0.33.0"), [0, 33, 0]);
assert.deepEqual(parseSemver("v1.2.3"), [1, 2, 3]);
assert.deepEqual(parseSemver("1.2.3-rc.1+build.5"), [1, 2, 3]);
for (const bad of ["", "1.2", "1.2.x", "latest", "1.2.3.4"]) assert.equal(parseSemver(bad), null, bad);

assert.ok(compareSemver("0.33.0", "0.34.0") < 0);
assert.ok(compareSemver("0.34.0", "0.33.9") > 0);
assert.ok(compareSemver("0.10.0", "0.9.0") > 0, "numeric, not string, comparison");
assert.ok(compareSemver("1.0.0", "0.99.99") > 0);
assert.ok(compareSemver("0.33.1", "0.33.0") > 0);
assert.equal(compareSemver("v0.33.0", "0.33.0"), 0);
assert.throws(() => compareSemver("0.33", "0.33.0"));

// --- One check against a fake Core -------------------------------------------------------------
const URL_ = "https://core.example.invalid/";
const json = (body: unknown, status = 200) => async () => Response.json(body, { status });
const versionBody = (version: unknown) => ({ success: true, data: { version, commit: "abc1234", environment: "preview" } });

let requested = "";
const ok = await checkCoreVersion({ coreApiUrl: URL_, minVersion: "0.33.0" }, {
  fetch: (async (input: string) => { requested = input; return Response.json(versionBody("0.33.0")); }) as typeof fetch,
});
assert.equal(requested, "https://core.example.invalid/api/core/v1/version", "trailing slash on CORE_API_URL is dropped");
assert.deepEqual(ok, { status: "ok", version: "0.33.0", minVersion: "0.33.0", commit: "abc1234", environment: "preview" });

const tooOld = await checkCoreVersion({ coreApiUrl: URL_, minVersion: "0.34.0" }, { fetch: json(versionBody("0.33.0")) as typeof fetch });
assert.equal(tooOld.status, "too-old");

// 404: Core older than the /version endpoint (production today) — unknown, not too-old.
const notFound = await checkCoreVersion({ coreApiUrl: URL_, minVersion: "0.34.0" }, { fetch: json({ error: "Not found" }, 404) as typeof fetch });
assert.equal(notFound.status, "unknown");
assert.equal(notFound.status === "unknown" && notFound.reason, "not-found");

const down = await checkCoreVersion({ coreApiUrl: URL_, minVersion: "0.34.0" }, {
  fetch: (async () => { throw new TypeError("fetch failed"); }) as typeof fetch,
});
assert.equal(down.status === "unknown" && down.reason, "unreachable");

const serverError = await checkCoreVersion({ coreApiUrl: URL_, minVersion: "0.34.0" }, { fetch: json({}, 500) as typeof fetch });
assert.equal(serverError.status === "unknown" && serverError.reason, "unreachable");

const garbage = await checkCoreVersion({ coreApiUrl: URL_, minVersion: "0.34.0" }, { fetch: json(versionBody("dev")) as typeof fetch });
assert.equal(garbage.status === "unknown" && garbage.reason, "invalid-response");

// Unset CORE_MIN_VERSION or CORE_API_URL: no request at all.
const noFetch = (async () => { throw new Error("must not fetch"); }) as typeof fetch;
assert.deepEqual(await checkCoreVersion({ coreApiUrl: URL_, minVersion: "" }, { fetch: noFetch }), { status: "skipped", reason: "no-min-version" });
assert.deepEqual(await checkCoreVersion({ coreApiUrl: "", minVersion: "0.33.0" }, { fetch: noFetch }), { status: "skipped", reason: "no-core-url" });

// --- Cached getter: logging, caching, 404 warns and does not error -----------------------------
function recorder() {
  const lines: { level: "warn" | "error"; message: string }[] = [];
  return { lines, log: { warn: (message: string) => lines.push({ level: "warn", message }), error: (message: string) => lines.push({ level: "error", message }) } };
}

resetCoreVersionCache();
{
  const { lines, log } = recorder();
  const result = await getCoreVersionStatus({ coreApiUrl: URL_, minVersion: "0.34.0" }, { fetch: json({}, 404) as typeof fetch, log, now: () => 0 });
  assert.equal(result.status, "unknown");
  assert.equal(lines.length, 1);
  assert.equal(lines[0].level, "warn", "404 is a warning, not an error");
  assert.match(lines[0].message, /cannot check CORE_MIN_VERSION 0\.34\.0\. Continuing/);
}

resetCoreVersionCache();
{
  const { lines, log } = recorder();
  let calls = 0;
  const fetchOld = (async () => { calls++; return Response.json(versionBody("0.33.0")); }) as typeof fetch;
  let t = 1_000;
  const deps = { fetch: fetchOld, log, now: () => t };
  const config = { coreApiUrl: URL_, minVersion: "0.34.0" };

  assert.equal((await getCoreVersionStatus(config, deps)).status, "too-old");
  assert.deepEqual(lines.map((l) => l.level), ["error"], "too old is reported as an error");
  assert.match(lines[0].message, /Thunder Core 0\.33\.0 is below CORE_MIN_VERSION 0\.34\.0/);

  t += CORE_VERSION_CACHE_MS - 1;
  await getCoreVersionStatus(config, deps);
  assert.equal(calls, 1, "served from cache inside the window");

  t += 1;
  await getCoreVersionStatus(config, deps);
  assert.equal(calls, 2, "refetched once the window passes");
  assert.equal(lines.length, 1, "same outcome is not logged again");

  await getCoreVersionStatus({ ...config, minVersion: "0.33.0" }, deps);
  assert.equal(calls, 3, "a different config is not served from the old cache entry");
  assert.equal(lines.length, 1, "ok logs nothing");
}

console.log("core-version: all checks passed");
