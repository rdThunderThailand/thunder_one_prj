import assert from "node:assert/strict";
import { ApiError } from "../../../../lib/api/api-error.ts";
import { checkFailureMessage, formatDuration, parseDuration } from "./youtube-live.ts";

const channel = checkFailureMessage(new ApiError("Invalid input: channel links aren't supported — open the live on YouTube and copy its own link (youtube.com/live/… or watch?v=…)", 400));
assert.match(channel.message, /^Channel links aren't supported\./);
assert.equal(channel.retry, false);
assert.equal(checkFailureMessage(new ApiError("Invalid input: only YouTube video links are supported", 400)).message, "Only YouTube video links are supported.");
for (const reason of [new ApiError("Media operation failed", 500), new ApiError("HTTP Error 502", 502), new Error("Network Error")]) {
  assert.deepEqual(checkFailureMessage(reason), { message: "We couldn't check this link right now.", retry: true });
}
// No raw Core text on screen.
assert.ok(!/Invalid input/.test(channel.message));

assert.equal(parseDuration("01:00:00"), 3600);
assert.equal(parseDuration("00:00:05"), 5);
assert.equal(parseDuration("24:00:00"), 86400);
for (const bad of ["00:00:04", "24:00:01", "1:00", "aa:bb:cc", "00:60:00", ""]) assert.equal(parseDuration(bad), null, bad);
assert.equal(formatDuration(3600), "01:00:00");
assert.equal(formatDuration(5), "00:00:05");
assert.equal(parseDuration(formatDuration(5400)), 5400);
console.log("youtube-live ok");
