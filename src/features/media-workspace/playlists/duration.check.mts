/** Run: node src/features/media-workspace/playlists/duration.check.mts */
import assert from "node:assert/strict";
import { clipLengthNote, formatDuration, hasCustomDuration, hasUnknownLength, totalDurationSeconds } from "./duration.ts";

assert.equal(formatDuration(0), "00:00:00");
assert.equal(formatDuration(140), "00:02:20");
assert.equal(formatDuration(3661), "01:01:01");
// Never renders a negative or fractional clock.
assert.equal(formatDuration(-5), "00:00:00");
assert.equal(formatDuration(9.9), "00:00:09");

const items = [
  { mediaAssetId: "a-1", durationSeconds: 10 },
  { mediaAssetId: "a-2", durationSeconds: null }, // falls back to the asset's own length
  { mediaAssetId: "a-3", durationSeconds: null }, // no asset length known → contributes 0
];

assert.equal(totalDurationSeconds(items, { "a-2": 15 }), 25);
assert.equal(totalDurationSeconds(items), 10);
assert.equal(totalDurationSeconds([]), 0);
// A null in the lookup is as good as missing.
assert.equal(totalDurationSeconds(items, { "a-2": null }), 10);

// CU-14ynqxzqht6: same rule as Core's activate refusal — COALESCE(item, asset) IS NULL, once the asset is known.
assert.equal(hasUnknownLength({ durationSeconds: null }, { duration_seconds: null }), true);
assert.equal(hasUnknownLength({ durationSeconds: 15 }, { duration_seconds: null }), false, "a Duration on the item is enough");
assert.equal(hasUnknownLength({ durationSeconds: null }, { duration_seconds: 15 }), false);
assert.equal(hasUnknownLength({ durationSeconds: null }, undefined), false, "library not loaded yet is not a problem");

// A saved Duration equal to the clip's length is not a choice: most saved items carry one.
assert.equal(hasCustomDuration({ durationSeconds: 30 }, { duration_seconds: 30 }), false);
assert.equal(hasCustomDuration({ durationSeconds: 29 }, { duration_seconds: 30 }), true);
assert.equal(hasCustomDuration({ durationSeconds: 20 }, { duration_seconds: 15 }), true);
assert.equal(hasCustomDuration({ durationSeconds: null }, { duration_seconds: 30 }), false);
assert.equal(hasCustomDuration({ durationSeconds: 5 }, { duration_seconds: null }), false, "no clip length to differ from");
assert.equal(hasCustomDuration({ durationSeconds: 5 }, undefined), false, "library not loaded yet");

assert.equal(clipLengthNote(null, 30), "ตามความยาวคลิป");
assert.equal(clipLengthNote(30, 30), "ตามความยาวคลิป");
assert.match(clipLengthNote(15, 60), /คลิปยาว 60 วินาที จอจะตัดจบที่ 15 วินาที/);
assert.match(clipLengthNote(20, 15), /คลิปยาว 15 วินาที สั้นกว่าเวลาที่ตั้งไว้/);

console.log("duration.check.mts — all assertions passed");
