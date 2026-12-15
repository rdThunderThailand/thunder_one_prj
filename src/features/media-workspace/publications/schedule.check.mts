/**
 * Runnable check for the schedule primitives:
 *
 *     node src/features/media-workspace/publications/schedule.check.mts
 *
 * ponytail: node:assert plus Node's native TS stripping, so this repo needs no
 * test runner. If vitest ever lands, rename to *.test.ts and wrap in it()/expect().
 *
 * Nothing imports this file, so it never reaches a bundle. `.mts` marks it ESM;
 * Node still warns about the typeless package.json when it loads schedule.ts,
 * which is cosmetic — adding "type": "module" would break the Next build.
 */
import assert from "node:assert/strict";
// Explicit .ts extension: Node's ESM resolver does no extension guessing. Needs
// allowImportingTsExtensions in tsconfig, which is safe here (noEmit).
import { formatDmy, formatMonthDays, utcToZonedParts, zonedToUtcIso } from "./schedule.ts";

assert.equal(formatDmy("2026-12-16"), "16/12/2026");
assert.equal(formatMonthDays([31, 1, 15]), "Day 1, 15, 31");
// Bangkok is UTC+7: 01:00 there is still the day before in UTC, and the pair round-trips.
assert.equal(new Date(zonedToUtcIso("2026-12-16", "01:00", "Asia/Bangkok")).toISOString(), "2026-12-15T18:00:00.000Z");
assert.deepEqual(utcToZonedParts("2026-12-15T18:00:00.000Z", "Asia/Bangkok"), { date: "2026-12-16", time: "01:00" });

console.log("schedule.check.mts — all assertions passed");
