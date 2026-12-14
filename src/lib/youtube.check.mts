import assert from "node:assert/strict";
import { youTubeThumbnailUrl, youTubeVideoId, youTubeWatchUrl } from "./youtube.ts";

const embed = "https://www.youtube.com/embed/gCNeDWCI0vo?autoplay=1&mute=1&controls=0&playsinline=1&loop=1&playlist=gCNeDWCI0vo";
assert.equal(youTubeVideoId(embed), "gCNeDWCI0vo");
assert.equal(youTubeVideoId("https://www.youtube.com/embed/gCNeDWCI0vo"), "gCNeDWCI0vo");
assert.equal(youTubeThumbnailUrl(embed), "https://i.ytimg.com/vi/gCNeDWCI0vo/hqdefault.jpg");
assert.equal(youTubeWatchUrl(embed), "https://www.youtube.com/watch?v=gCNeDWCI0vo");

// Anything that is not Core's embed form gets no derived URL.
for (const url of [null, undefined, "", "https://youtu.be/gCNeDWCI0vo", "https://www.youtube.com/embed/short", "https://evil.example/embed/gCNeDWCI0vo", "https://www.youtube.com/embed/gCNeDWCI0vo1"]) {
  assert.equal(youTubeVideoId(url), null, String(url));
  assert.equal(youTubeThumbnailUrl(url), undefined, String(url));
}
console.log("youtube ok");
