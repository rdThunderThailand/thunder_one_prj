/**
 * Runnable check for the status + verdict -> Playback Readiness mapping and its two languages:
 *
 *     node src/features/media-workspace/assets/upload/playback-readiness.check.mts
 */
import assert from "node:assert/strict";
import type { TranscodeStatus } from "../../../../types/domain.ts";
import { isRefusal, playbackReadiness, readinessBadge, readinessMessage, readinessTone } from "./playback-readiness.ts";

const verdict = (code: "supported" | "unverified_preset" | "unsupported_profile" | "unreadable") => ({ code, profile: "x" });

// --- ready: Baseline, Main, and a converted Asset re-registered with its source verdict ---
for (const code of ["supported", "unverified_preset", "unsupported_profile"] as const) {
  assert.equal(playbackReadiness({ status: "ready", probe_verdict: verdict(code) }), "ready", `ready + ${code}`);
}

// --- processing is waiting on a required conversion ---
assert.equal(playbackReadiness({ status: "processing", probe_verdict: verdict("unsupported_profile") }), "converting");

// --- failed is a refusal with the reason the verdict gives ---
assert.equal(playbackReadiness({ status: "failed", probe_verdict: verdict("unsupported_profile") }), "unsupported_profile");
assert.equal(playbackReadiness({ status: "failed", probe_verdict: verdict("unreadable") }), "unreadable");
const refusedAt = (seconds: number | null) =>
  playbackReadiness({ status: "failed", probe_verdict: verdict("unsupported_profile"), duration_seconds: seconds });
assert.equal(refusedAt(1860), "too_long", "31 minutes");
assert.equal(refusedAt(1800), "unsupported_profile", "exactly 30 minutes still converts, so length is not the reason");
assert.equal(refusedAt(null), "unsupported_profile", "unknown length");
assert.equal(playbackReadiness({ status: "failed", probe_verdict: verdict("unreadable"), duration_seconds: 1860 }), "unreadable");
assert.equal(playbackReadiness({ status: "ready", probe_verdict: verdict("supported"), duration_seconds: 7200 }), "ready", "no conversion, no limit");
assert.equal(isRefusal("too_long"), true, "Retry cannot make a video shorter");
assert.equal(playbackReadiness({ status: "failed", probe_verdict: null }), "refused", "failed with no verdict still refuses");
assert.equal(isRefusal("refused") && isRefusal("unreadable") && isRefusal("unsupported_profile"), true);
assert.equal(isRefusal("ready") || isRefusal("converting") || isRefusal(null), false);

// --- nothing to say ---
assert.equal(playbackReadiness({ status: "ready", probe_verdict: null }), null, "video registered before verdicts existed");
assert.equal(playbackReadiness({ status: "ready" }), null, "image upload: no verdict in the register response");
assert.equal(playbackReadiness({ kind: "image", status: "ready", probe_verdict: verdict("supported") }), null, "image kind");
assert.equal(playbackReadiness({ kind: "image", status: "processing" }), null);
assert.equal(playbackReadiness({ status: "ready", probe_verdict: verdict("unreadable") }), null);
assert.equal(playbackReadiness({ status: "pending", probe_verdict: verdict("supported") }), null, "unknown status");

// --- text: every code has both languages and none claims a conversion for a ready Asset ---
for (const code of ["ready", "converting", "too_long", "unsupported_profile", "unreadable", "refused"] as const) {
  assert.ok(readinessMessage(code, "th").length > 0 && readinessMessage(code, "en").length > 0, code);
  assert.match(readinessMessage(code, "th"), /[ก-๙]/, `${code} th is Thai`);
  assert.doesNotMatch(readinessMessage(code, "en"), /[ก-๙]/, `${code} en is English`);
}
assert.doesNotMatch(readinessMessage("ready", "en"), /convert|certif/i);
assert.doesNotMatch(readinessMessage("ready", "th"), /แปลง|certif/i);

assert.deepEqual(
  (["ready", "converting", "unsupported_profile"] as const).map(readinessTone),
  ["neutral", "warning", "error"]
);

// --- card badge: only a file that cannot be published now gets one ---
for (const code of ["too_long", "unsupported_profile", "unreadable", "refused"] as const) {
  assert.equal(readinessBadge(code, "th"), "ใช้ไม่ได้", code);
  assert.equal(readinessBadge(code, "en"), "Can't be used", code);
}
assert.equal(readinessBadge("converting", "th"), "กำลังแปลงไฟล์");
assert.equal(readinessBadge("converting", "en"), "Converting");
const job: TranscodeStatus = { asset_id: "a", status: "processing", job_status: "running", queue_position: null, progress_pct: null, estimated_start_seconds: null };
assert.equal(readinessBadge("converting", "th", { ...job, progress_pct: 42 }), "กำลังแปลงไฟล์ 42%");
assert.equal(readinessBadge("converting", "en", { ...job, progress_pct: 0 }), "Converting 0%", "0 is a value");
assert.equal(readinessBadge("converting", "th", job), "กำลังแปลงไฟล์", "running, no number yet");
assert.equal(readinessBadge("converting", "th", { ...job, job_status: "queued", queue_position: 3 }), "รอแปลง คิวที่ 3");
assert.equal(readinessBadge("refused", "th", { ...job, progress_pct: 42 }), "ใช้ไม่ได้", "progress belongs to converting only");
assert.equal(readinessBadge("ready", "th"), null, "a normal file stays unmarked");
assert.equal(readinessBadge(null, "en"), null, "image, or a video with nothing to say");

console.log("playback-readiness: all checks passed");
