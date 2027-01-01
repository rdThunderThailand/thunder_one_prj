/**
 * Runnable check for the download bars of Program Detail (ADR 0141 decisions 5 and 6):
 *
 *     node src/features/media-workspace/publications/delivery-download.check.mts
 */
import assert from "node:assert/strict";
import { filesCompleteAt, programBar, programBarText, screenDownload } from "./delivery-download.ts";
import { fileCount } from "./delivery-files.ts";
import { programHeadline } from "./delivery-headline.ts";
import { buildScreens, deliveryPollIntervalMs, FAST_DELIVERY_POLL_MS, filterScreens, isProgramEnded, SLOW_DELIVERY_POLL_MS } from "./delivery-progress.ts";
import { screenText } from "./delivery-screen-text.ts";
import type { PublicationDeliveryTarget, PublicationDetail } from "./types/index.ts";

const now = new Date("2026-12-25T07:05:00Z");
const TZ = "Asia/Bangkok";
type Download = PublicationDeliveryTarget["download"];

function detail(targets: PublicationDeliveryTarget[], overrides: Partial<PublicationDetail> = {}): PublicationDetail {
  return {
    id: "p1",
    status: "active",
    display_status: "live",
    activated_at: "2026-12-25T07:02:00Z",
    schedule: { starts_at: "2026-12-25T01:00:00Z", ends_at: null, timezone: TZ, recurrence: {} },
    playback_window: { state: "open", opened_at: "2026-12-25T01:00:00Z", closes_at: null, next_opens_at: null },
    targets,
    ...overrides,
  } as PublicationDetail;
}
const on = (id: string, status: PublicationDeliveryTarget["status"], download?: Download): PublicationDeliveryTarget => ({
  device_id: id,
  device_name: id,
  status,
  status_level: "online",
  acked_at: "2026-12-25T07:03:00Z",
  player_status_at: "2026-12-25T07:04:50Z",
  download,
});
const off = (id: string, status: PublicationDeliveryTarget["status"], download?: Download) => ({ ...on(id, status, download), status_level: "offline" as const });
const at = (percent: number): Download => ({ files_done: 1, files_total: 5, bytes_done: percent * 8, bytes_total: 800 });
const rows = (targets: PublicationDeliveryTarget[], overrides?: Partial<PublicationDetail>) => buildScreens(detail(targets, overrides), null, null, now);
const bar = (targets: PublicationDeliveryTarget[], previous: ReturnType<typeof programBar> = null) => programBar(rows(targets), previous);
const headline = (targets: PublicationDeliveryTarget[], overrides?: Partial<PublicationDetail>) => {
  const d = detail(targets, overrides);
  return programHeadline(d, buildScreens(d, null, null, now), isProgramEnded(d), "th", now);
};

// --- One screen ---------------------------------------------------------------------------------------
const one = (download: Download, status: PublicationDeliveryTarget["status"] = "downloading") => screenDownload(rows([on("a", status, download)])[0]);
assert.deepEqual(one({ files_done: 1, files_total: 5, bytes_done: 320, bytes_total: 800 }), { percent: 40, filesDone: 1, filesTotal: 5, bytes: { done: 320, total: 800 } });
assert.equal(one({ files_done: 4, files_total: 5, bytes_done: 799, bytes_total: 800 })?.percent, 99, "rounds down");
assert.equal(one({ files_done: 0, files_total: 1, bytes_done: 29, bytes_total: 100 })?.percent, 29, "no float error");
assert.equal(one({ files_done: 5, files_total: 5, bytes_done: 900, bytes_total: 800 })?.percent, 100, "never above 100");
assert.deepEqual(one({ files_done: 2, files_total: 5, bytes_done: null, bytes_total: null }), { percent: 40, filesDone: 2, filesTotal: 5, bytes: null }, "no sizes: counts files");
assert.equal(one({ files_done: 2, files_total: 5, bytes_done: 0, bytes_total: 0 })?.bytes, null);
for (const bad of [null, undefined, {}, { files_done: "1", files_total: 5 }, { files_done: 1, files_total: 0 }, { files_done: 6, files_total: 5 }, { files_done: -1, files_total: 5 }, { files_done: 1, files_total: null }]) {
  assert.equal(one(bad), null, JSON.stringify(bad));
}
assert.equal(one({ files_done: 1, files_total: 5, bytes_done: "320", bytes_total: 800 })?.percent, 20, "a bad size falls back to files");
for (const status of ["pending", "delivered", "failed"] as const) assert.equal(one(at(40), status), null, status);
assert.equal(one(at(40), "playing")?.percent, 40, "a Player plays from its first file on");
assert.equal(one({ files_done: 5, files_total: 5, bytes_done: 800, bytes_total: 800 }, "playing"), null, "plays and has every file");
assert.equal(screenDownload(rows([off("a", "downloading", at(40))])[0]), null, "the old number of an offline screen is not kept");

// --- The Program ----------------------------------------------------------------------------------------
assert.equal(bar([on("a", "pending"), on("b", "pending")]), null, "just published");
assert.equal(bar([on("a", "downloading", at(40)), on("b", "delivered"), on("c", "pending")])?.percent, 46, "mean of 40, 100 and 0, rounded down");
assert.equal(bar([on("a", "downloading", at(70)), on("b", "playing"), on("c", "downloading", at(40))])?.percent, 70);
assert.equal(bar([on("a", "downloading", at(70)), on("b", "downloading")]), null, "starts when every downloading screen has a number");
assert.equal(bar([on("a", "delivered"), on("b", "pending")]), null, "nothing is downloading yet");

const lost = bar([on("a", "downloading", at(80)), on("b", "playing"), off("c", "downloading", at(10)), on("d", "failed")]);
assert.equal(lost?.percent, 90, "offline and failed screens are left out");
assert.equal(programBarText(lost!, "th").note, "ไม่รวม 1 จอที่ขาดการติดต่อ, 1 จอที่โหลดไม่สำเร็จ");
assert.equal(programBarText(lost!, "th").label, "ไฟล์ลงจอแล้ว 90%");
assert.equal(programBarText(bar([on("a", "downloading", at(40))])!, "th").note, null);

// Once shown it stays: a missing number counts with the last one, and a finished screen does not take it away.
const shown = bar([on("a", "downloading", at(60)), on("b", "pending")]);
assert.equal(shown?.percent, 30);
const missing = bar([on("a", "downloading"), on("b", "pending")], shown);
assert.equal(missing?.percent, 30);
assert.equal(bar([on("a", "downloading"), on("b", "downloading")], missing)?.percent, 30, "kept over two polls; a screen that never had one counts 0");
assert.equal(bar([on("a", "delivered"), on("b", "pending")], missing)?.percent, 50);
assert.equal(bar([on("a", "downloading", at(100)), on("b", "playing")], shown)?.percent, 99, "never 100 before every screen confirmed");
assert.equal(bar([on("a", "delivered"), on("b", "playing")], shown), null, "gone once every screen confirmed");
assert.equal(bar([on("a", "delivered"), off("b", "pending")], shown), null, "nothing left to count");
assert.equal(bar([on("a", "pending"), on("b", "pending")], shown), null, "published again");
assert.equal(programBar(rows([on("a", "downloading", at(40))], { display_status: "ended" }), shown), null, "ended");

// Outside its hours a screen without the job is not waiting for files yet.
const closed = programBar(rows([on("a", "downloading", at(40)), on("b", "pending")], { playback_window: { state: "between", opened_at: null, closes_at: null, next_opens_at: "2026-12-26T01:00:00Z" } }), null);
assert.equal(closed?.percent, 40);
assert.equal(programBarText(closed!, "th").note, "ไม่รวม 1 จอที่ยังไม่ถึงเวลา");

// --- Words ------------------------------------------------------------------------------------------------
const text = (target: PublicationDeliveryTarget) => screenText(rows([target])[0], null, null, TZ, "th", now);
assert.deepEqual(text(on("a", "downloading", at(40))), { label: "กำลังดาวน์โหลด 40%", sub: "ได้แล้ว 1 จาก 5 ไฟล์ · จอรายงานเมื่อ 10 วินาทีที่แล้ว" });
assert.deepEqual(text({ ...on("a", "downloading", at(40)), sync_status: "Downloading: 55%" }).label, "กำลังดาวน์โหลด 40%", "the Program's number wins over one file's");
assert.deepEqual(text({ ...on("a", "downloading"), sync_status: "Downloading: 55%" }), { label: "กำลังดาวน์โหลด", sub: "ไฟล์ที่กำลังโหลด 55%" }, "an older Player");
assert.equal(headline([on("a", "pending")]).detail, "ปิดหน้านี้ได้ ระบบส่งต่อเอง จอเช็คงานใหม่ประมาณนาทีละครั้ง");
assert.equal(headline([on("a", "downloading", at(40)), on("b", "pending")]).detail, "ปิดหน้านี้ได้ จอโหลดต่อเองจนเสร็จ");
assert.equal(headline([on("a", "downloading", at(40)), on("b", "playing")]).detail, "อีก 1 จอยังไม่เริ่มเล่น ปิดหน้านี้ได้ จอโหลดต่อเองจนเสร็จ");
const slow = { activated_at: "2026-12-25T06:40:00Z" };
assert.equal(headline([on("a", "downloading", at(40))], slow).title, "ใช้เวลานานกว่าปกติ");
assert.equal(headline([on("a", "downloading", at(40))], slow).detail, "จอยังโหลดไฟล์อยู่ ไฟล์อาจใหญ่หรือเน็ตช้า ปิดหน้านี้ได้ จอโหลดต่อเองจนเสร็จ");
assert.match(headline([on("a", "downloading")], slow).detail, /^จอออนไลน์อยู่ แต่ยังไม่ยืนยัน/, "no number: the cause is not known");

// --- Playing while the rest still downloads: what Staging Screen 04 (Player 1.3.1) sent on 2026-12-25 -------------
const sent = (files_done: number, bytes_done: number): Download => ({ files_done, files_total: 3, bytes_done, bytes_total: 343_542_396 });
const known = ["1", "2", "3"].map((id) => ({ id, name: id }));
const oneFile = { "1": { status: "playing" as const, acked_at: "2026-12-25T07:03:00Z" } };
let last: ReturnType<typeof programBar> = null;
const polls: [string, PublicationDeliveryTarget, number | null, string, number][] = [
  ["17:41:52", on("a", "downloading", sent(0, 13_238_272)), 3, "0 จาก 1 จอ", FAST_DELIVERY_POLL_MS],
  ["17:42:06, acknowledged playing, the last heartbeat is older", on("a", "playing", sent(0, 13_238_272)), 3, "0 จาก 1 จอ", FAST_DELIVERY_POLL_MS],
  ["17:42:08", on("a", "playing", sent(1, 200_592_428)), 58, "0 จาก 1 จอ", FAST_DELIVERY_POLL_MS],
  ["17:42:20", on("a", "playing", null), null, "1 จาก 1 จอ", SLOW_DELIVERY_POLL_MS],
];
for (const [when, target, percent, gotFiles, poll] of polls) {
  last = bar([target], last);
  assert.equal(last?.percent ?? null, percent, when);
  const files = headline([target]).steps[1];
  assert.deepEqual([files.caption, files.tone], [gotFiles, percent === null ? "success" : "in-progress"], when);
  assert.equal(deliveryPollIntervalMs(detail([target]), rows([target])), poll, when);
}
const loading = on("a", "playing", sent(1, 200_592_428));
assert.deepEqual(text(loading), { label: "เล่นอยู่ · โหลดไฟล์แล้ว 58%", sub: "ได้แล้ว 1 จาก 3 ไฟล์ · จอรายงานเมื่อ 10 วินาทีที่แล้ว" });
assert.equal(headline([loading]).title, "เล่นอยู่บนจอ");
assert.equal(headline([loading]).detail, "จอเล่นไฟล์ที่ได้แล้วก่อน ไฟล์ที่เหลือยังโหลดอยู่ ปิดหน้านี้ได้ จอโหลดต่อเองจนเสร็จ");
assert.equal(headline([loading], slow).title, "เล่นอยู่บนจอ", "a screen that plays is not slow");
assert.equal(bar([loading, on("b", "playing")])?.percent, 79, "mean of 58 and 100");
assert.equal(bar([loading, on("b", "pending")])?.percent, 29, "mean of 58 and 0");
assert.deepEqual(filterScreens(rows([loading, on("b", "playing")]), "", "moving").map((row) => row.target.device_id), ["a"]);
assert.deepEqual(filterScreens(rows([loading, on("b", "playing")]), "", "ok").map((row) => row.target.device_id), ["b"]);
assert.equal(fileCount({ ...loading, file_statuses: oneFile }, known), 3, "one reported file is not the whole Program");
assert.equal(fileCount({ ...on("a", "playing"), file_statuses: oneFile }, known), 1);
const broken = { ...rows([loading])[0], code: "file-failed" as const, failedFiles: [{ mediaId: "1", title: "promo.mp4", outcome: "failed" as const, at: "2026-12-25T07:04:00Z", failureReason: null }] };
assert.match(screenText(broken, known, null, TZ, "th", now).label, /^เล่นไม่ขึ้น 1 ไฟล์ · โหลดไฟล์แล้ว 58%$/);
assert.equal(programBar([broken], null)?.percent, 58);

// The screen dropped off, or its hours closed, before it had every file.
const dropped = off("a", "playing", sent(1, 200_592_428));
assert.equal(bar([dropped], last), null);
assert.equal(headline([dropped]).steps[1].caption, "0 จาก 1 จอ");
const between = { display_status: "scheduled" as const, playback_window: { state: "between" as const, opened_at: null, closes_at: null, next_opens_at: "2026-12-26T01:00:00Z" } };
assert.equal(rows([loading], between)[0].code, "downloading");
assert.match(headline([loading], between).detail, /^จอได้ไฟล์แล้ว 0 จาก 1 จอ · อีก 1 จอกำลังรับไฟล์$/);
assert.equal(rows([on("a", "playing")], between)[0].code, "ready");

// --- When the files were complete: the report's time, not the last `playing` -----------------------------
const report = { status: "playing", acked_at: "2026-12-25T07:03:52Z", reported_at: "2026-12-25T07:03:48Z" } as const;
const complete = { ...on("a", "playing"), file_statuses: { "1": report, "2": report } };
assert.equal(filesCompleteAt(complete), report.acked_at, "later than the first playing");
assert.equal(filesCompleteAt({ ...complete, acked_at: "2026-12-26T11:00:00Z" }), report.acked_at, "a later playing does not move it");
assert.equal(filesCompleteAt({ ...on("a", "playing"), file_statuses: { "1": { status: "playing", acked_at: "2026-12-25T07:03:10Z" } } }), null, "one file's own answer is no report");
assert.equal(filesCompleteAt(on("a", "playing")), null, "an older Player sends no report");
assert.equal(filesCompleteAt(on("a", "delivered")), "2026-12-25T07:03:00Z");
assert.equal(screenText(rows([{ ...complete, acked_at: "2026-12-25T09:00:00Z" }], between)[0], null, null, TZ, "th", now).sub, "ได้ครบ 2 ไฟล์ เมื่อ 14:03");
assert.equal(screenText(rows([on("a", "playing")], between)[0], known, null, TZ, "th", now).sub, "ได้ครบ 3 ไฟล์");

console.log("delivery-download.check.mts ok");
