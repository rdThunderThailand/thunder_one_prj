/**
 * Runnable check for the Channel Capture rules (ADR 0134):
 *
 *     node src/features/media-workspace/channel-captures/capture.check.mts
 */
import assert from "node:assert/strict";
import {
  isAnswered,
  isOld,
  keepImageUrls,
  lacksCurrentImage,
  parseCaptures,
  pictureOf,
  readDelay,
  rowPicture,
  type CaptureEntry,
} from "./capture.ts";

const NOW = Date.parse("2026-12-29T07:00:00Z");
const MINUTE = 60_000;
const at = (msAgo: number) => new Date(NOW - msAgo).toISOString();

const row = (capture: Record<string, unknown> | null = {}, extra: Record<string, unknown> = {}) => ({
  channel_id: "c1",
  device_id: "d1",
  is_supported: true,
  capture_interval_seconds: 600,
  capture: capture && { captured_at: at(MINUTE), received_at: at(MINUTE), image_url: "u1", publications: [], ...capture },
  ...extra,
});
const entry = (...args: Parameters<typeof row>): CaptureEntry => parseCaptures([row(...args)], NOW).get("c1")!;
const current = { publications: [{ id: "p1", is_current: true }] };
const earlier = { publications: [{ id: "p1", is_current: false }] };

// Malformed rows are skipped, the good one stays.
assert.equal(parseCaptures(null, NOW).size, 0);
assert.equal(parseCaptures({ error: "x" }, NOW).size, 0);
const mixed = parseCaptures(
  [
    null,
    "x",
    row({}, { channel_id: 1 }),
    row({}, { channel_id: "a", device_id: null }),
    row({}, { channel_id: "b", is_supported: "yes" }),
    row({}, { channel_id: "c", capture_interval_seconds: "600" }),
    row({}, { channel_id: "d", capture: "x" }),
    row({ captured_at: "soon" }, { channel_id: "e" }),
    row({ received_at: null }, { channel_id: "f" }),
    row({ image_url: 3 }, { channel_id: "g" }),
    row({ publications: null }, { channel_id: "h" }),
    row({ publications: [null, { id: "p1" }, { id: "p2", is_current: true }] }),
  ],
  NOW,
);
assert.deepEqual([...mixed.keys()], ["c1"]);
assert.deepEqual(mixed.get("c1")!.capture!.publications, [{ id: "p2", is_current: true }]);
assert.equal(pictureOf(entry(null)), null);
assert.equal(pictureOf(entry({ image_url: null })), null, "no URL is no picture");

// Old: Offline, or past twice the interval; interval 0 does not age.
const aged = (msAgo: number) => entry({ captured_at: at(msAgo) }).capture!;
assert.equal(isOld(aged(20 * MINUTE), 600, true, NOW), false);
assert.equal(isOld(aged(20 * MINUTE + 1), 600, true, NOW), true);
assert.equal(isOld(aged(0), 600, false, NOW), true);
assert.equal(isOld(aged(999 * MINUTE), 0, true, NOW), false);
assert.equal(isOld(aged(0), 0, false, NOW), true);

// Program Detail's row.
const codes = ["finished", "error", "missed", "unconfirmed", "reconnecting", "not-due", "ready", "outranked", "file-failed", "playing", "starting", "downloading", "waiting"] as const;
for (const code of codes) {
  assert.equal(rowPicture(code, undefined, "p1", true), null, "no entry");
  assert.equal(rowPicture(code, entry(current, { is_supported: false }), "p1", true), null, "unsupported");
  const shown = rowPicture(code, entry(current), "p1", true)!;
  assert.ok(shown.capture && !shown.isNotThisProgram, `current picture shows for ${code}`);
  assert.equal(shown.isButtonEnabled, code === "finished" || code === "missed" ? null : true);
}
assert.equal(rowPicture("error", entry(current), "p1", false)!.isButtonEnabled, false);

const grey = (code: (typeof codes)[number], capture: Record<string, unknown> | null, isOnline = true) => {
  const picture = rowPicture(code, entry(capture), "p1", isOnline);
  return picture && [picture.reason, picture.isButtonEnabled];
};
for (const capture of [null, {}, earlier]) {
  for (const code of ["waiting", "downloading", "starting"] as const) assert.deepEqual(grey(code, capture), ["sending", false]);
  for (const code of ["ready", "not-due"] as const) assert.deepEqual(grey(code, capture), ["not-due", false]);
  for (const code of ["reconnecting", "unconfirmed"] as const) assert.deepEqual(grey(code, capture), ["wait-online", false]);
  assert.deepEqual(grey("error", capture), ["send-failed", false]);
  for (const code of ["finished", "missed"] as const) assert.equal(grey(code, capture), null);
}
for (const code of ["playing", "outranked", "file-failed"] as const) {
  const other = rowPicture(code, entry({ publications: [{ id: "p2", is_current: true }] }), "p1", true)!;
  assert.ok(other.capture && other.isNotThisProgram);
  assert.equal(other.isButtonEnabled, true);
  assert.equal(rowPicture(code, entry({}), "p1", false)!.isButtonEnabled, false);
  for (const capture of [null, { image_url: null }, earlier, { ...current, image_url: null }]) {
    assert.deepEqual(grey(code, capture), ["no-image", true]);
    assert.deepEqual(grey(code, capture, false), ["no-image", false]);
  }
}

// A current picture ends the fast reads.
assert.equal(lacksCurrentImage(entry(current), "p1"), false);
assert.equal(lacksCurrentImage(entry(earlier), "p1"), true);
assert.equal(lacksCurrentImage(entry(null), "p1"), true);
assert.equal(lacksCurrentImage(entry(null, { is_supported: false }), "p1"), false);

// The signed URL is kept while the picture is the same and the URL is younger than 50 minutes.
const read = (capture: Record<string, unknown>, now: number) => parseCaptures([row(capture)], now);
const first = read({ image_url: "u1" }, NOW);
const urlAfter = (capture: Record<string, unknown>, ms: number) =>
  keepImageUrls(first, read(capture, NOW + ms), NOW + ms).get("c1")!.capture!.image_url;
assert.equal(urlAfter({ image_url: "u2" }, 50 * MINUTE - 1), "u1");
assert.equal(urlAfter({ image_url: null }, MINUTE), "u1");
assert.equal(urlAfter({ image_url: "u2" }, 50 * MINUTE), "u2");
assert.equal(urlAfter({ image_url: "u2", captured_at: at(0) }, MINUTE), "u2");
const twice = keepImageUrls(first, read({ image_url: "u2" }, NOW + 30 * MINUTE), NOW + 30 * MINUTE);
assert.equal(twice.get("c1")!.capture!.url_at, NOW, "a kept URL keeps its age");
assert.equal(keepImageUrls(first, new Map(), NOW).size, 0);

// When to read again.
const supported = new Map([["c1", entry()]]);
const delay = (over: Partial<Parameters<typeof readDelay>[0]>) =>
  readDelay({ entries: supported, isEnded: false, isAsking: false, awaitingSince: null, now: NOW, ...over });
assert.equal(delay({}), 60_000);
assert.equal(delay({ entries: null }), 60_000, "a failed first read tries again");
assert.equal(delay({ entries: new Map() }), null, "404 or nothing listed");
assert.equal(delay({ entries: new Map([["c1", entry(null, { is_supported: false })]]) }), null);
assert.equal(delay({ isEnded: true }), null);
assert.equal(delay({ isEnded: true, isAsking: true }), 5_000);
assert.equal(delay({ awaitingSince: NOW - 2 * MINUTE + 1 }), 15_000);
assert.equal(delay({ awaitingSince: NOW - 2 * MINUTE }), 60_000);

// An answer is a capture received after the request, by the server's clock.
assert.equal(isAnswered(entry({ received_at: at(0) }).capture, at(1)), true);
assert.equal(isAnswered(entry({ received_at: at(0) }).capture, at(0)), false);
assert.equal(isAnswered(null, at(0)), false);

console.log("capture checks passed");
