import assert from "node:assert/strict";
import { contentStill, firstPlaylistAssetId } from "./content-preview.ts";

assert.equal(firstPlaylistAssetId([]), undefined);
assert.equal(firstPlaylistAssetId([
  { media_asset_id: "second", position: 1 },
  { media_asset_id: "first", position: 0 },
]), "first");

// A YouTube live has no stored file: its still is YouTube's cover, always cropped to the Zone.
const live = { kind: "web", url: "https://www.youtube.com/embed/gCNeDWCI0vo?autoplay=1" };
assert.deepEqual(contentStill(live, undefined, undefined, "fit"), {
  url: "https://i.ytimg.com/vi/gCNeDWCI0vo/hqdefault.jpg", thumbnailUrl: undefined, kind: "web", mimeType: undefined, mediaFit: "fill",
});
// No cover to derive: the Zone still shows content (MediaThumb draws the YouTube live icon).
assert.equal(contentStill({ kind: "web", url: "https://example.com" })?.kind, "web");
const video = { kind: "video", file: { mime_type: "video/mp4" } };
assert.deepEqual(contentStill(video, "signed", "poster", "stretch"), {
  url: "signed", thumbnailUrl: "poster", kind: "video", mimeType: "video/mp4", mediaFit: "stretch",
});
assert.equal(contentStill(video), undefined, "an unsigned file has no still yet");
assert.equal(contentStill(undefined, "signed")?.url, "signed", "a cover outside the loaded library still draws");
console.log("content-preview.check.mts OK");
