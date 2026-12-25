/**
 * Runnable check for Program Detail's delivery view (ADR 0138, supersedes the ADR 0021 aggregate):
 *
 *     node src/features/media-workspace/publications/delivery-progress.check.mts
 */
import assert from "node:assert/strict";
import { programHeadline } from "./delivery-headline.ts";
import { failureText, formatBytes, formatWhen } from "./delivery-copy.ts";
import {
  filterFiles,
  fileCount,
  indexProof,
  isOnScreen,
  isProblemFile,
  lastPlayed,
  screenFiles,
  type ProgramFile,
  type ProofIndex,
} from "./delivery-files.ts";
import {
  buildScreens,
  canRetryScreen,
  deliveryPollIntervalMs,
  downloadPercent,
  FAST_DELIVERY_POLL_MS,
  filterScreens,
  isProgramEnded,
  isTakingLong,
  screenStatus,
  shouldReadProof,
  SLOW_DELIVERY_POLL_MS,
  sortScreens,
  type ScreenContext,
} from "./delivery-progress.ts";
import { screenText } from "./delivery-screen-text.ts";
import type { PlaybackProofEntry } from "../playback-proof/playback-proof-api.ts";
import type { PublicationDeliveryTarget, PublicationDetail, PublicationPlaybackWindow } from "./types/index.ts";

const now = new Date("2026-12-16T10:00:00Z");
const TZ = "Asia/Bangkok";
const open: ScreenContext = { isEnded: false, isWindowOpen: true };
const closed: ScreenContext = { isEnded: false, isWindowOpen: false };
const ended: ScreenContext = { isEnded: true, isWindowOpen: false };

function target(overrides: Partial<PublicationDeliveryTarget> = {}): PublicationDeliveryTarget {
  return { device_id: "dev-1", device_name: "Player-01", status: "pending", status_level: "online", ...overrides };
}

// --- Screen Status: every row of the ADR 0138 table, first match wins ---------------------------------
const playing = target({ status: "playing" });
const offline = { status_level: "offline" } as const;

assert.equal(screenStatus(playing, ended), "finished");
assert.equal(screenStatus(target({ status: "playing", ...offline }), ended), "finished", "ended beats offline");
assert.equal(screenStatus(target({ status: "failed" }), open), "error");
assert.equal(screenStatus(target({ status: "failed", ...offline }), open), "error", "error beats offline");
assert.equal(screenStatus(target({ status: "failed" }), ended), "error", "error beats missed");
assert.equal(screenStatus(target({ status: "delivered" }), ended), "missed");
assert.equal(screenStatus(target({ status: "pending" }), ended), "missed");
assert.equal(screenStatus(target({ status: "playing", ...offline }), open), "unconfirmed");
assert.equal(screenStatus(target({ status: "delivered", ...offline }), open), "reconnecting");
assert.equal(screenStatus(target({ status: "pending", ...offline }), open), "reconnecting");
assert.equal(screenStatus(target({ status: "playing", ...offline }), closed), "reconnecting", "nothing to confirm outside its hours");
assert.equal(screenStatus(target({ status: "delivered" }), closed), "ready");
assert.equal(screenStatus(playing, closed), "ready", "has the files but the window is not open");
assert.equal(screenStatus(target({ status: "downloading" }), closed), "downloading", "not ready without the files");
assert.equal(screenStatus(playing, open, 1), "file-failed");
assert.equal(screenStatus(target({ status: "playing", ...offline }), open, 1), "unconfirmed", "offline beats file-failed");
assert.equal(screenStatus(playing, closed, 1), "ready", "file-failed needs an open window");
assert.equal(screenStatus(playing, open), "playing");
assert.equal(screenStatus(target({ status: "delivered" }), open), "starting");
assert.equal(screenStatus(target({ status: "downloading" }), open), "downloading");
assert.equal(screenStatus(target({ status: "pending" }), open), "waiting");
assert.equal(screenStatus(target({ status: "pending" }), closed), "not-due", "Core gives the job out only inside its hours");
assert.equal(screenStatus(target({ status: null, status_level: "warning" }), open), "waiting", "warning health is online");

// Retry only for Error; never on an ended Program or an offline screen.
assert.equal(canRetryScreen("error", open), true);
assert.equal(canRetryScreen("error", ended), false);
for (const code of ["reconnecting", "unconfirmed", "missed", "file-failed", "waiting", "downloading"] as const) {
  assert.equal(canRetryScreen(code, open), false, code);
}

// --- Percent: strict text, only a downloading, online target reported after its acknowledgement ---------
const downloading = target({
  status: "downloading",
  acked_at: "2026-12-16T10:00:40Z",
  player_status_at: "2026-12-16T10:01:40Z",
  sync_status: "Downloading: 45%",
});
assert.equal(downloadPercent(downloading), 45);
assert.equal(downloadPercent({ ...downloading, sync_status: "Downloading: 100%" }), 100);
assert.equal(downloadPercent({ ...downloading, sync_status: "Downloading: 0%" }), 0);
for (const bad of ["Downloading: 45", "downloading: 45%", "Downloading: 45% ", " Downloading: 45%", "Downloading: 145%", "Downloading: 1234%", "Downloading: 4.5%", "Idle", "", null]) {
  assert.equal(downloadPercent({ ...downloading, sync_status: bad }), null, String(bad));
}
assert.equal(downloadPercent({ ...downloading, status: "delivered" }), null, "not downloading");
assert.equal(downloadPercent({ ...downloading, status_level: "offline" }), null, "offline");
assert.equal(downloadPercent({ ...downloading, player_status_at: "2026-12-16T10:00:40Z" }), null, "reported at the ack");
assert.equal(downloadPercent({ ...downloading, player_status_at: "2026-12-16T10:00:00Z" }), null, "reported before the ack");
assert.equal(downloadPercent({ ...downloading, player_status_at: null }), null);
assert.equal(downloadPercent({ ...downloading, acked_at: null }), null);
assert.equal(downloadPercent(target({ status: "downloading" })), null, "Core does not return the fields yet");

// --- Playback Proof: the newest entry per screen and file decides --------------------------------------
function entry(device: string, media: string, at: string, outcome: PlaybackProofEntry["outcome"]): PlaybackProofEntry {
  return {
    id: `${device}${media}${at}`,
    played_at: at,
    outcome,
    failure_reason: outcome === "failed" ? "other" : null,
    device: { id: device },
    media: { id: media, title: `${media}.mp4` },
  } as PlaybackProofEntry;
}
const proof = indexProof([
  entry("dev-1", "a", "2026-12-16T09:50:00Z", "failed"),
  entry("dev-1", "a", "2026-12-16T09:55:00Z", "played"), // later success clears the failure
  entry("dev-1", "b", "2026-12-16T09:56:00Z", "played"),
  entry("dev-1", "b", "2026-12-16T09:58:00Z", "failed"),
  entry("dev-1", "c", "2026-12-16T09:57:00Z", "interrupted"),
  entry("dev-2", "a", "2026-12-16T09:59:00Z", "played"),
]);
assert.deepEqual(proof.get("dev-1")?.filter((f) => f.outcome === "failed").map((f) => f.mediaId), ["b"]);
assert.equal(lastPlayed(proof, "dev-1")?.mediaId, "a", "newest played: b's newest entry is a failure");
assert.equal(lastPlayed(proof, "dev-2")?.mediaId, "a");
assert.equal(lastPlayed(proof, "dev-9"), null);
assert.equal(lastPlayed(null, "dev-1"), null);
assert.equal(failureText(null, "th"), "เล่นไม่ขึ้น");
assert.equal(failureText("file_missing", "en"), "The file is missing from the screen");

// --- File counting and the list's order ---------------------------------------------------------------
const program: ProgramFile[] = [
  { id: "a", name: "promo-a.mp4" },
  { id: "b", name: "promo-b.mp4" },
  { id: "c", name: "promo-c.mp4" },
];
const withFiles = target({
  status: "playing",
  file_statuses: {
    c: { status: "delivered", acked_at: "x", file_size: 3 },
    b: { status: "playing", acked_at: "x", file_size: 2 },
    a: { status: "downloading", acked_at: "x" },
    z: { status: "failed", acked_at: "x", error: "disk full" },
  },
});
assert.equal(fileCount(withFiles, program), 4, "reported files win once the screen has them all");
const oneOfThree = { file_statuses: { a: { status: "delivered", acked_at: "x" } } } satisfies Partial<PublicationDeliveryTarget>;
assert.equal(fileCount(target({ status: "downloading", ...oneOfThree }), program), 3, "a partial report is not the total");
assert.equal(fileCount(target({ status: "playing", ...oneOfThree }), program), 1);
assert.equal(fileCount(target(), program), 3, "else the distinct files of the Playlist or Layout");
assert.equal(fileCount(target(), []), null);
assert.equal(fileCount(target(), null), null, "a Program with no files (YouTube live) shows none");
const listed = screenFiles(withFiles, program, proof.get("dev-1") ?? []);
assert.equal(listed.filter(isOnScreen).length, 2, "downloading and failed downloads are not on the screen");
assert.deepEqual(listed.map((f) => [f.id, f.state]), [
  ["b", "playing-failed"], // newest proof failure
  ["z", "download-failed"],
  ["a", "downloading"],
  ["c", "ok"],
]);
assert.equal(listed.find((f) => f.id === "z")?.name, "z", "unknown file falls back to its id");
assert.equal(listed.filter(isProblemFile).length, 2);
assert.deepEqual(filterFiles(listed, "", true).map((f) => f.id), ["b", "z"]);
assert.deepEqual(filterFiles(listed, "PROMO-C", false).map((f) => f.id), ["c"]);
assert.deepEqual(filterFiles(listed, "promo", true).map((f) => f.id), ["b"]);
assert.equal(formatBytes(24.7 * 1024 ** 2), "24.7 MB");
assert.equal(formatBytes(21.9 * 1024 ** 3), "21.9 GB");

// --- Whole-Program rules: headline variants, mixed screens, steps -----------------------------------------
function detail(overrides: Partial<PublicationDetail> & { targets: PublicationDeliveryTarget[] }): PublicationDetail {
  return {
    id: "p1",
    name: "Program",
    publication_type: "playlist",
    priority: "normal",
    tags: [],
    status: "active",
    display_status: "live",
    activated_at: "2026-12-16T03:00:00Z",
    schedule: { starts_at: "2026-12-16T01:00:00Z", ends_at: null, timezone: TZ, recurrence: {} },
    playback_window: { state: "open", opened_at: "2026-12-16T01:00:00Z", closes_at: null, next_opens_at: null },
    ...overrides,
  } as PublicationDetail;
}
function headline(d: PublicationDetail, index: ProofIndex | null = null, at = now) {
  return programHeadline(d, buildScreens(d, index, null, at), isProgramEnded(d), "th", at);
}
const tones = (h: ReturnType<typeof headline>) => h.steps.map((s) => s.tone);

// Playing on all.
let h = headline(detail({ targets: [playing, { ...playing, device_id: "d2" }] }));
assert.equal(h.title, "เล่นอยู่ครบทั้ง 2 จอ");
assert.equal(h.tone, "success");
assert.deepEqual(tones(h), ["success", "success", "success"]);
assert.equal(h.steps[1].caption, "2 จาก 2 จอ");

// Playing on 1 of 2, the other online screen is busy with a more important Program: it receives no files.
h = headline(detail({ targets: [playing, target({ device_id: "d2", status: "pending" })] }));
assert.equal(h.title, "เล่นอยู่ 1 จาก 2 จอ");
assert.equal(h.detail, "อีก 1 จอยังไม่เริ่มเล่น");

// 2 of 3 playing, one offline: yellow, says it starts by itself, no red, no retry.
h = headline(detail({ targets: [playing, { ...playing, device_id: "d2" }, target({ device_id: "d3", status: "pending", ...offline, last_heartbeat_at: "2026-12-16T01:41:00Z" })] }));
assert.equal(h.title, "เล่นอยู่ 2 จาก 3 จอ");
assert.equal(h.tone, "warning");
assert.equal(h.action, null);
assert.match(h.detail, /Player-01 ขาดการติดต่อตั้งแต่ 08:41 จะเริ่มเองเมื่อกลับมาออนไลน์ ไม่ต้อง Publish ใหม่/);
assert.deepEqual(tones(h), ["success", "warning", "warning"]);
assert.equal(h.steps[2].caption, "2 จาก 3 จอ");

// Mixed: 1 playing, 1 offline, 1 error → red with retry, and the offline one is still mentioned.
h = headline(detail({ targets: [playing, target({ device_id: "d2", status: "failed", device_name: "จอทางเข้า" }), target({ device_id: "d3", status: "pending", ...offline })] }));
assert.equal(h.title, "เล่นอยู่ 1 จาก 3 จอ มี 1 จอขึ้นไม่สำเร็จ");
assert.equal(h.tone, "error");
assert.equal(h.action, "retry");
assert.match(h.detail, /จอทางเข้า ดาวน์โหลดไฟล์ไม่สำเร็จ · .*ขาดการติดต่อ/);
assert.deepEqual(tones(h), ["success", "error", "error"]);

// Every screen failed.
h = headline(detail({ display_status: "failed", targets: [1, 2, 3].map((n) => target({ device_id: `d${n}`, status: "failed" })) }));
assert.equal(h.title, "ขึ้นจอไม่สำเร็จ");
assert.equal(h.detail, "ทั้ง 3 จอดาวน์โหลดไฟล์ไม่สำเร็จ");
assert.equal(h.action, "retry");

// A file that will not play: red, but no retry.
h = headline(detail({ targets: [playing, { ...playing, device_id: "d2" }] }), indexProof([entry("dev-1", "a", "2026-12-16T09:58:00Z", "failed")]));
assert.equal(h.title, "เล่นอยู่ 2 จาก 2 จอ มี 1 จอเล่นไฟล์ไม่ขึ้น");
assert.equal(h.tone, "error");
assert.equal(h.action, null);

// Sending: just published.
h = headline(detail({ display_status: "publishing", activated_at: "2026-12-16T09:58:00Z", targets: [target({ status: "delivered" }), target({ device_id: "d2" }), target({ device_id: "d3" })] }));
assert.equal(h.title, "กำลังส่งไปที่จอ");
assert.equal(h.tone, "in-progress");
assert.deepEqual(tones(h), ["success", "in-progress", "pending"]);

// More than ten minutes with an online screen still waiting: "taking longer", never a failure.
const slow = detail({ display_status: "publishing", activated_at: "2026-12-16T09:40:00Z", targets: [target({ status: "downloading" })] });
h = headline(slow);
assert.equal(h.title, "ใช้เวลานานกว่าปกติ");
assert.equal(h.tone, "warning");
assert.equal(h.action, null);
assert.deepEqual(tones(h), ["success", "warning", "pending"]);
assert.equal(isTakingLong(slow, buildScreens(slow, null, null, now), now), true);
assert.equal(isTakingLong(slow, buildScreens(slow, null, null, now), new Date("2026-12-16T09:45:00Z")), false);

// Every screen offline, none confirmed: waits, yellow, not "failed".
h = headline(detail({ display_status: "publishing", targets: [1, 2, 3].map((n) => target({ device_id: `d${n}`, ...offline })) }));
assert.equal(h.title, "รอจอกลับมาออนไลน์");
assert.equal(h.detail, "ทั้ง 3 จอขาดการติดต่อ จะรับงานและเริ่มเล่นเอง ไม่ต้อง Publish ใหม่");
assert.equal(h.tone, "warning");
assert.deepEqual(tones(h), ["success", "warning", "pending"]);
assert.doesNotMatch(h.title + h.detail, /ไม่สำเร็จ|ไม่เล่น/);

// The only screen had confirmed playing and went offline: cannot confirm (the 18-hour false 100%).
h = headline(detail({ targets: [target({ status: "playing", ...offline, last_heartbeat_at: "2026-12-16T03:23:00Z", acked_at: "2026-12-16T03:08:00Z" })] }));
assert.equal(h.title, "ยืนยันไม่ได้ว่ากำลังเล่นอยู่");
assert.match(h.detail, /ขาดการติดต่อตั้งแต่ 10:23 อาจยังเล่นต่อจากในเครื่อง/);
assert.equal(h.steps[2].caption, "ยืนยันได้ 0 จาก 1 จอ");
assert.equal(h.steps[2].tone, "warning");

// Scheduled for a later day: starts at, with how many screens have the files.
const later = detail({
  display_status: "scheduled",
  schedule: { starts_at: "2026-12-20T02:00:00Z", ends_at: null, timezone: TZ, recurrence: {} },
  playback_window: { state: "before", opened_at: null, closes_at: null, next_opens_at: "2026-12-20T02:00:00Z" } as PublicationPlaybackWindow,
  targets: [target({ status: "delivered" }), target({ device_id: "d2", status: "delivered" }), target({ device_id: "d3", status: "pending", ...offline })],
});
h = headline(later);
assert.equal(h.title, "จะเริ่มเล่น 20 ธ.ค. 2026 เวลา 09:00");
assert.equal(h.detail, "จอได้ไฟล์แล้ว 2 จาก 3 จอ · อีก 1 จอขาดการติดต่อ จะรับเองเมื่อกลับมาออนไลน์");
assert.equal(h.tone, "info");
assert.deepEqual(h.steps.map((s) => s.caption), ["10:00", "2 จาก 3 จอ", "เริ่ม 20 ธ.ค. 09:00"]);
assert.deepEqual(tones(h), ["success", "warning", "pending"]);
assert.equal(buildScreens(later, null, null, now).filter((r) => r.code === "ready").length, 2);
assert.equal(programHeadline(later, buildScreens(later, null, null, now), false, "en", now).title, "Starts 20 Dec 2026 at 09:00");

// Not its time yet with every screen offline: still says when it starts, and never doubts playback.
const lateOffline = { ...later, targets: [target({ status: "delivered", ...offline }), target({ device_id: "d2", ...offline })] };
h = headline(lateOffline);
assert.equal(h.title, "จะเริ่มเล่น 20 ธ.ค. 2026 เวลา 09:00");
assert.equal(h.detail, "จอได้ไฟล์แล้ว 1 จาก 2 จอ · อีก 1 จอขาดการติดต่อ จะรับเองเมื่อกลับมาออนไลน์ · ตอนนี้ 1 จอที่ได้ไฟล์แล้วขาดการติดต่อ");
const overnight = { ...later, display_status: "live" as const, activated_at: "2026-12-14T02:00:00Z", schedule: { starts_at: "2026-12-13T17:00:00Z", ends_at: null, timezone: TZ, recurrence: { freq: "weekly" as const, days: [0, 1, 2, 3, 4, 5, 6], daily_start: "09:00", daily_end: "10:00" } }, playback_window: { ...later.playback_window!, state: "between" as const, next_opens_at: "2026-12-17T02:00:00Z" }, targets: [{ ...playing, ...offline }] };
h = headline(overnight);
assert.equal(h.title, "จะเล่นอีกครั้ง 17 ธ.ค. 2026 เวลา 09:00");

// Published at 11:00 for 22:00 the same day: it never played, and the online screen takes the files at 22:00.
const evening = detail({
  display_status: "scheduled",
  activated_at: "2026-12-16T04:00:00Z",
  schedule: { starts_at: "2026-12-15T17:00:00Z", ends_at: "2026-12-16T17:00:00Z", timezone: TZ, recurrence: { freq: "weekly", days: [0, 1, 2, 3, 4, 5, 6], daily_start: "22:00", daily_end: "22:05" } },
  playback_window: { state: "between", opened_at: null, closes_at: null, next_opens_at: "2026-12-16T15:00:00Z" },
  targets: [target({ status: "pending" })],
});
h = headline(evening);
assert.equal(h.title, "จะเริ่มเล่น 16 ธ.ค. 2026 เวลา 22:00");
assert.equal(h.detail, "จอได้ไฟล์แล้ว 0 จาก 1 จอ · อีก 1 จอจะรับไฟล์เมื่อถึงเวลาเล่น");
assert.deepEqual(tones(h), ["success", "pending", "pending"]);
assert.equal(deliveryPollIntervalMs(evening, buildScreens(evening, null, null, now)), SLOW_DELIVERY_POLL_MS, "nothing moves until 22:00");

// Ended: when it ended, how many confirmed, Duplicate.
h = headline(
  detail({
    status: "cancelled",
    display_status: "ended",
    cancelled_at: "2026-12-31T15:00:00Z",
    playback_window: { state: "ended", opened_at: null, closes_at: null, next_opens_at: null },
    targets: [1, 2, 3].map((n) => target({ device_id: `d${n}`, status: "playing" })),
  }),
  null,
  new Date("2026-12-31T16:00:00Z"),
);
assert.equal(h.title, "จบแล้วเมื่อ 22:00");
assert.equal(h.detail, "มี 3 จาก 3 จอที่ยืนยันว่าได้เล่น ถ้าจะเล่นอีกให้ทำสำเนา");
assert.equal(h.action, "duplicate");
assert.deepEqual(tones(h), ["success", "neutral", "neutral"]);
assert.equal(h.steps[2].caption, "ยืนยัน 3 จาก 3 จอ");

// Ended with a screen that never played, and a Program with no targets at all.
const missedDetail = detail({ status: "cancelled", display_status: "ended", playback_window: { state: "ended", opened_at: null, closes_at: null, next_opens_at: null }, targets: [playing, target({ device_id: "d2", status: "delivered" })] });
assert.deepEqual(buildScreens(missedDetail, null, null, now).map((r) => r.code), ["finished", "missed"]);
assert.equal(headline(missedDetail).action, "duplicate");
assert.equal(headline(detail({ targets: [] })).title, "ยังไม่มีจอรับ Program นี้");
assert.deepEqual(headline(detail({ targets: [] })).steps, [], "no screens: no green steps");
assert.equal(headline(detail({ status: "cancelled", display_status: "ended", targets: [] })).action, "duplicate");

// The last round is over but the end date is not: it ended with that round, not at a date still ahead (CU-14ynqxzrqya).
const lastRoundOver = detail({
  display_status: "ended",
  schedule: { starts_at: "2026-12-15T17:00:00Z", ends_at: "2026-12-18T17:00:00Z", timezone: TZ, recurrence: { freq: "weekly", days: [3], daily_start: "10:00", daily_end: "10:03" } },
  playback_window: { state: "between", opened_at: null, closes_at: null, next_opens_at: null },
  targets: [playing],
});
assert.equal(headline(lastRoundOver).title, "จบแล้วเมื่อ 10:03");
assert.equal(headline(lastRoundOver).action, "duplicate");

// English follows the same rules.
const english = programHeadline(slow, buildScreens(slow, null, null, now), false, "en", now);
assert.equal(english.title, "Taking longer than usual");
assert.equal(formatWhen("2026-12-15T03:23:00Z", TZ, "en", now), "15 Dec 10:23");

// Names: the Channel the operator chose, the player under it; no Channel → the player's name.
const named = buildScreens(detail({ targets: [playing, target({ device_id: "d2", device_name: "Player-02" })] }), null, new Map([["dev-1", [{ id: "c1", channel: "จอเคาน์เตอร์", player: "Player-01", isActive: true, groupIds: [] }]]]), now);
assert.deepEqual(named.map((r) => [r.name, r.playerName]), [["จอเคาน์เตอร์", "Player-01"], ["Player-02", null]]);

// One player in two Channels: the Channel the Program targets wins; a Group target names both.
const shared = new Map([["dev-1", [{ id: "c1", channel: "A", player: "P", isActive: true, groupIds: [] }, { id: "c2", channel: "B", player: "P", isActive: true, groupIds: [] }]]]);
const toChannel = (id: string | null) => detail({ targets: [playing], publication_targets: [{ target_type: id ? "channel" : "group", channel_id: id }] });
assert.equal(buildScreens(toChannel("c1"), null, shared, now)[0].name, "A");
assert.equal(buildScreens(toChannel(null), null, shared, now)[0].name, "A, B");

// Row text: file count first, percent only with evidence, proof line when the window held one.
const [row] = buildScreens(detail({ targets: [{ ...withFiles, status: "playing" }] }), proof, null, now);
assert.match(screenText(row, program, proof, TZ, "th", now).sub, /^สื่อ 4 ไฟล์ · /);
assert.equal(screenText({ ...row, code: "downloading", failedFiles: [] }, null, null, TZ, "th", now).label, "กำลังดาวน์โหลด");
const [bar] = buildScreens(detail({ targets: [downloading] }), null, null, now);
assert.deepEqual(screenText(bar, null, null, TZ, "th", now), { label: "กำลังดาวน์โหลด", sub: "ไฟล์ที่กำลังโหลด 45%" }, "one file's percent is not the Program's");
const [plain] = buildScreens(detail({ targets: [{ ...downloading, sync_status: undefined, player_status_at: undefined }] }), null, null, now);
assert.equal(screenText(plain, null, null, TZ, "th", now).label, "กำลังดาวน์โหลด");
assert.equal(screenText(buildScreens(detail({ targets: [playing] }), null, null, now)[0], null, null, TZ, "th", now).sub, "", "no files, no proof, no ack: nothing invented");

// Sort and filter: problems first; the filter and search narrow a long list.
const all = buildScreens(
  detail({ targets: [playing, target({ device_id: "d2", status: "failed" }), target({ device_id: "d3", ...offline }), target({ device_id: "d4", status: "downloading" })] }),
  null,
  null,
  now,
);
assert.deepEqual(sortScreens(all).map((r) => r.code), ["error", "reconnecting", "downloading", "playing"]);
assert.deepEqual(filterScreens(all, "", "problem").map((r) => r.code), ["error", "reconnecting"]);
assert.deepEqual(filterScreens(all, "", "moving").map((r) => r.code), ["downloading"]);
assert.deepEqual(filterScreens(all, "", "ok").map((r) => r.code), ["playing"]);
assert.deepEqual(filterScreens(all, "d3", "all").map((r) => r.target.device_id), ["d3"]);

// Polling: fast while an online screen is still taking the job, a minute otherwise, none once over.
const live = detail({ targets: [playing] });
assert.equal(deliveryPollIntervalMs(live, buildScreens(live, null, null, now)), SLOW_DELIVERY_POLL_MS, "still polls when every screen plays");
const sending = detail({ targets: [target({ status: "downloading" })] });
assert.equal(deliveryPollIntervalMs(sending, buildScreens(sending, null, null, now)), FAST_DELIVERY_POLL_MS);
assert.equal(deliveryPollIntervalMs(later, buildScreens(later, null, null, now)), SLOW_DELIVERY_POLL_MS);
assert.equal(deliveryPollIntervalMs(missedDetail, buildScreens(missedDetail, null, null, now)), null);
assert.equal(deliveryPollIntervalMs(detail({ status: "draft", display_status: "draft", targets: [] }), []), null);

// Playback Proof is read only while a screen is playing.
assert.equal(shouldReadProof(buildScreens(live, null, null, now)), true);
assert.equal(shouldReadProof(buildScreens(sending, null, null, now)), false);
assert.equal(shouldReadProof(buildScreens(later, null, null, now)), false);
assert.equal(shouldReadProof([]), false);

console.log("delivery-progress.check.mts: ok");

// Taking long because a more important Program has the screen: that is the headline.
h = programHeadline(slow, buildScreens(slow, null, null, now), false, "th", now, { programs: [{ name: "โปรวันหยุด", hours: "ทั้งวัน" }], screenCount: 1 });
assert.equal(h.title, "ยังไม่ได้เล่น เพราะมี Program ที่สำคัญกว่า");
assert.equal(h.detail, "ตอนนี้เป็นเวลาของ “โปรวันหยุด” (วันนี้ทั้งวัน) ถ้าอยากให้ Program นี้ได้เล่น ให้เปลี่ยนเวลาหรือเพิ่มความสำคัญ");
