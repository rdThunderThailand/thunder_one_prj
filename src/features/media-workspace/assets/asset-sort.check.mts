/** Run: node src/features/media-workspace/assets/asset-sort.check.mts */
import assert from "node:assert/strict";
import { sortAssets } from "./asset-sort.ts";
import type { MediaAsset } from "../../../types/domain.ts";

const assets: MediaAsset[] = [
  { id: "a", title: "Banana", kind: "video", duration_seconds: 30, updated_at: "2026-12-01T00:00:00Z" },
  { id: "b", title: "apple", kind: "image", updated_at: "2026-12-10T00:00:00Z" },
  { id: "c", file: { original_filename: "cherry.mp4" }, kind: "video", duration_seconds: 90, created_at: "2026-12-05T00:00:00Z" },
  { id: "d", title: "Date", kind: "web" },
];
const ids = (key: Parameters<typeof sortAssets>[1]) => sortAssets(assets, key).map((asset) => asset.id);

// Newest first; falls back to created_at; no date sorts last.
assert.deepEqual(ids("updated"), ["b", "c", "a", "d"]);
// A→Z, case-insensitive per locale, file name when there is no title.
assert.deepEqual(ids("name"), ["b", "a", "c", "d"]);
// Kind A→Z, ties by name.
assert.deepEqual(ids("type"), ["b", "a", "c", "d"]);
// Longest first; images and YouTube live have no duration and sort last.
assert.deepEqual(ids("duration"), ["c", "a", "b", "d"]);
// Does not mutate the input.
assert.deepEqual(assets.map((asset) => asset.id), ["a", "b", "c", "d"]);

console.log("asset-sort ok");
