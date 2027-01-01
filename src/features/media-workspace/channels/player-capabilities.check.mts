/**
 * Runnable check for what the Channel detail says a Player can play:
 *
 *     node src/features/media-workspace/channels/player-capabilities.check.mts
 */
import assert from "node:assert/strict";
import { canPlayYouTubeLive, playerCapabilityLines } from "./player-capabilities.ts";

const read = (capabilities: Record<string, unknown> | undefined) =>
  playerCapabilityLines(capabilities).map((line) => `${line.supported ? "✓" : "✗"} ${line.label}`);

// Player 1.0.12: Zones and Video wall, no web_v1.
assert.deepEqual(read({ multi_zone_v1: true, video_wall_v1: true, max_video_zones: 1, display_count: 3 }), [
  "✓ หลาย Zone (วิดีโอได้ 1 Zone)",
  "✓ Video wall",
  "✗ YouTube live — ต้องอัปเดต player",
]);

// The simulated web_v1 Player reports no Video wall: it is left out, not shown as "cannot".
assert.deepEqual(read({ web_v1: true, multi_zone_v1: true, max_video_zones: 1 }), [
  "✓ หลาย Zone (วิดีโอได้ 1 Zone)",
  "✓ YouTube live",
]);

// Never reported.
assert.deepEqual(read({}), ["✗ YouTube live — ต้องอัปเดต player"]);
assert.deepEqual(read(undefined), ["✗ YouTube live — ต้องอัปเดต player"]);

// Same rule as Core's publish gate: only a literal true counts.
for (const value of [false, null, "true", 1]) assert.equal(canPlayYouTubeLive({ web_v1: value }), false);

// Unknown keys and unexpected value types are skipped, never shown raw.
assert.deepEqual(read({ web_v1: true, zz_future: { a: 1 }, multi_zone_v1: "yes", max_video_zones: null }), ["✓ YouTube live"]);
assert.deepEqual(read({ multi_zone_v1: false, max_video_zones: 1, web_v1: true }), ["✗ หลาย Zone", "✓ YouTube live"]);

for (const line of playerCapabilityLines({ multi_zone_v1: true, max_video_zones: 2 }, (_, en) => en)) {
  assert.doesNotMatch(line.label, /[ก-๙]/);
}

console.log("player-capabilities.check: ok");
