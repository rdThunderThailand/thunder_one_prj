import assert from "node:assert/strict";
import { mediaThumbUrls } from "./media-thumb-urls.ts";

const previews = { urls: { a: "a.mp4", b: "b.mp4" }, thumbnailUrls: { a: "a.jpg" } };

assert.deepEqual(mediaThumbUrls(previews, "a"), { url: "a.mp4", thumbnailUrl: "a.jpg" });
// A video uploaded before covers were captured keeps its file, so MediaThumb can paint the first frame.
assert.deepEqual(mediaThumbUrls(previews, "b", { kind: "video" }), { url: "b.mp4", thumbnailUrl: undefined });
assert.equal(
  mediaThumbUrls(previews, "live", { kind: "web", url: "https://www.youtube.com/embed/gCNeDWCI0vo?autoplay=1" }).url,
  "https://i.ytimg.com/vi/gCNeDWCI0vo/hqdefault.jpg",
);
assert.deepEqual(mediaThumbUrls(previews, null), {});

console.log("media-thumb-urls.check: ok");
