/** Run: node src/features/media-workspace/publications/content-problems.check.mts */
import assert from "node:assert/strict";
import type { TranscodeStatus } from "../../../types/domain.ts";
import { contentBlock, findContentProblems, type ContentFile } from "./content-problems.ts";

const now = new Date("2026-12-25T10:00:00Z");
const ok: ContentFile = { title: "ok.mp4", status: "ready", duration_seconds: 10, deleted_at: null };
const files = new Map<string, ContentFile>([
  ["ok", ok],
  ["long", { ...ok, title: "no length.mp4", duration_seconds: null }],
  ["failed", { ...ok, title: "failed.mp4", status: "failed" }],
  ["busy", { ...ok, title: "busy.mp4", status: "processing" }],
  ["busy-too", { ...ok, title: "busy too.mp4", status: "processing" }],
  ["trash", { ...ok, title: "trash.png", deleted_at: "2026-12-24T00:00:00Z" }],
  ["gone", null],
  ["no-file", { ...ok, title: "no file.png", kind: "image" }],
  ["live", { ...ok, title: "live", kind: "web" }],
]);
const item = (mediaAssetId: string, more = {}) => ({ mediaAssetId, durationSeconds: 5, ...more });
const find = (...zones: ReturnType<typeof item>[][]) => findContentProblems(zones.map((items) => ({ items })), files, now);

// Nothing wrong; a file that could not be read is said to be unread and nothing more.
assert.deepEqual(find([item("ok")]), []);
assert.deepEqual(find([item("ok"), item("not-read", { durationSeconds: null })]), [{ kind: "unread" }]);

// CU-14ynqxzqht6: only a length nobody knows blocks; a Duration set on the item is enough.
assert.deepEqual(find([item("long", { durationSeconds: null })]), [{ kind: "unknown-length", names: ["no length.mp4"] }]);
assert.deepEqual(find([item("long")]), []);

// Every Zone counts, each file once.
assert.deepEqual(find([item("ok"), item("trash")], [item("trash"), item("failed"), item("busy")]), [
  { kind: "failed", names: ["failed.mp4"] },
  { kind: "processing", names: ["busy.mp4"], ids: ["busy"] },
  { kind: "trashed", names: ["trash.png"] },
]);
assert.deepEqual(find([item("gone", { label: "old.mp4" })]), [{ kind: "deleted", names: ["old.mp4"] }]);
// An image or video without its file row has no version to pin; a YouTube live never has one.
assert.deepEqual(find([item("no-file"), item("live")]), [{ kind: "deleted", names: ["no file.png"] }]);

// Core skips an item past its Remove on time: it neither counts as content nor blocks.
const past = { removeAt: "2026-12-25T09:59:00Z" };
assert.deepEqual(find([item("ok"), item("trash", past)]), []);
assert.deepEqual(find([item("ok", past)]), [{ kind: "nothing-playable" }]);
assert.deepEqual(find([]), [{ kind: "nothing-playable" }]);
// One empty Zone is allowed as long as another one plays.
assert.deepEqual(find([], [item("ok")]), []);

// The words and the fix are the ones a refused Publish shows.
const playlist = { type: "playlist", playlistId: "p-1", compositionId: null };
const english = (_th: string, en: string) => en;
const thai = (th: string) => th;
const onRetry = () => {};
assert.equal(contentBlock([], playlist, thai, onRetry), null);
assert.deepEqual(contentBlock(find([item("long", { durationSeconds: null })]), playlist, thai, onRetry), {
  reason: "มีรายการที่ยังไม่มี Duration (no length.mp4) กรุณาใส่ Duration ใน Playlist/Layout ก่อนเผยแพร่",
  fix: { kind: "link", href: "/media-workspace/playlists/p-1?focus=unknown-length", label: "เปิด Playlist" },
});
// Core refuses a cut-off file before any conversion, so the words must not blame one.
assert.equal(
  contentBlock(find([item("failed")]), playlist, thai, onRetry)?.reason,
  "มีไฟล์ที่ใช้ไม่ได้ (failed.mp4) กรุณาเปลี่ยนเป็นไฟล์อื่นก่อนเผยแพร่",
);
// Each converting file shows its own progress once Core has reported it, a queued one its place in the queue.
const busy = find([item("busy"), item("busy"), item("busy-too")]);
assert.deepEqual(busy, [{ kind: "processing", names: ["busy.mp4", "busy too.mp4"], ids: ["busy", "busy-too"] }]);
const job = (more: Partial<TranscodeStatus>) => ({ job_status: "running", progress_pct: null, queue_position: null, ...more }) as TranscodeStatus;
const reports = { busy: job({ progress_pct: 45 }), "busy-too": job({ job_status: "queued", queue_position: 2 }) };
assert.match(contentBlock(busy, playlist, thai, onRetry, reports)?.reason ?? "", /ยังแปลงไม่เสร็จ \(busy\.mp4 45%, busy too\.mp4 คิวที่ 2\)/);
assert.match(contentBlock(busy, playlist, english, onRetry, reports)?.reason ?? "", /\(busy\.mp4 45%, busy too\.mp4 queue position 2\)/);
assert.match(contentBlock(busy, playlist, thai, onRetry)?.reason ?? "", /\(busy\.mp4, busy too\.mp4\)/);
const layout = contentBlock(find([item("trash"), item("gone")]), { type: "composition", playlistId: null, compositionId: "c-1" }, english, onRetry);
assert.match(layout?.reason ?? "", /in Trash \(trash\.png\).* · .*deleted for good \(a missing file\)/);
assert.deepEqual(layout?.fix, { kind: "link", href: "/media-workspace/layouts/c-1", label: "Open Layout" });
assert.deepEqual(contentBlock(find([]), playlist, english, onRetry)?.fix, { kind: "link", href: "/media-workspace/playlists/p-1", label: "Open Playlist" });
// A video picked on its own has no Duration field, so the way out is another choice.
const single = contentBlock(find([item("long", { durationSeconds: null })]), { type: "video", playlistId: null, compositionId: null }, english, onRetry);
assert.match(single?.reason ?? "", /Choose another video, or put it in a Playlist/);
assert.deepEqual(single?.fix, { kind: "step", step: 1, label: "Choose content" });
// Only a failed read offers another try; next to a known problem the way to fix that one comes first.
assert.deepEqual(contentBlock([{ kind: "unread" }], playlist, english, onRetry)?.fix, { kind: "retry", onRetry, label: "Check again" });
assert.equal(contentBlock(find([item("trash"), item("not-read")]), playlist, english, onRetry)?.fix?.kind, "link");

// An expired sign-in says so and leads to the sign-in page; another try cannot help.
const signedOut = contentBlock([{ kind: "signed-out" }], playlist, english, onRetry);
assert.match(signedOut?.reason ?? "", /Sign in again/);
assert.deepEqual(signedOut?.fix, { kind: "link", href: "/login", label: "Sign in again" });

console.log("content-problems check passed");
