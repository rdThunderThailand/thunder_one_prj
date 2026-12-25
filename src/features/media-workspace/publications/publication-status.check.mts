/** Run: node src/features/media-workspace/publications/publication-status.check.mts */
import assert from "node:assert/strict";
import { isPastPublication, withEndedWhenNoRoundLeft } from "./publication-status.ts";

assert.equal(isPastPublication({ status: "draft", effective_status: "draft" }), false);
assert.equal(isPastPublication({ status: "active", effective_status: "scheduled" }), false);
assert.equal(isPastPublication({ status: "active", effective_status: "active" }), false);
assert.equal(isPastPublication({ status: "active", effective_status: "ended" }), true);
assert.equal(isPastPublication({ status: "cancelled" }), true);
assert.equal(isPastPublication({ status: "cancelled", effective_status: "active" }), true);

// Core says "scheduled" until the end date passes, with no next round once the last one is over (CU-14ynqxzrqya).
const waiting = { display_status: "scheduled" as const };
const between = { state: "between" as const, opened_at: null, closes_at: null, next_opens_at: null };
assert.equal(withEndedWhenNoRoundLeft({ ...waiting, next_airing_at: null }).display_status, "ended", "list row");
assert.equal(withEndedWhenNoRoundLeft({ ...waiting, playback_window: between }).display_status, "ended", "detail");
assert.equal(withEndedWhenNoRoundLeft({ ...waiting, next_airing_at: "2026-12-28T03:00:00Z" }).display_status, "scheduled");
assert.equal(withEndedWhenNoRoundLeft({ ...waiting, playback_window: { ...between, next_opens_at: "2026-12-28T03:00:00Z" } }).display_status, "scheduled");
assert.equal(withEndedWhenNoRoundLeft(waiting).display_status, "scheduled", "a Core that sends neither: unknown");
assert.equal(withEndedWhenNoRoundLeft({ display_status: "live", next_airing_at: null }).display_status, "live");
assert.equal(withEndedWhenNoRoundLeft({ display_status: "draft", next_airing_at: null }).display_status, "draft");

console.log("ok");
