/** Run: node src/features/media-workspace/publications/publication-list-display.check.mts */
import assert from "node:assert/strict";
import {
  DISPLAY_STATUS_LABELS,
  contentView,
  deliveryView,
  isSending,
  keepThumbnails,
  listPollIntervalMs,
  menuActionsFor,
  rowActionsFor,
  scheduleView,
} from "./publication-list-display.ts";
import type { PublicationListItem } from "./types";

const base = { id: "p", name: "n", status: "active", publication_type: "playlist", priority: "normal", item_count: 1, tags: [] } as PublicationListItem;

assert.deepEqual(rowActionsFor("draft"), ["edit", "view", "delete"]);
assert.deepEqual(rowActionsFor("live"), ["open", "view", "duplicate", "end"]);
assert.deepEqual(rowActionsFor("failed"), ["open", "view", "duplicate", "end"]);
assert.equal(DISPLAY_STATUS_LABELS.failed, "Failed");
assert.deepEqual(rowActionsFor("ended"), ["view", "duplicate"]);
assert.ok(!rowActionsFor(undefined).includes("delete"));
// Every menu opens with "view" (QA 2026-12-17): an Ended row has it as its button too.
for (const status of ["draft", "publishing", "failed", "scheduled", "live", "ended", undefined] as const) {
  assert.equal(menuActionsFor(status)[0], "view");
}
assert.deepEqual(menuActionsFor("ended"), ["view", "duplicate"]);
assert.deepEqual(menuActionsFor("live"), ["view", "duplicate", "end"]);

// 2025-05-12 17:00Z is already 13 May 00:00 in Bangkok — the range must read in the Program's zone.
assert.deepEqual(
  scheduleView({ ...base, timezone: "Asia/Bangkok", starts_at: "2025-05-12T17:00:00Z", ends_at: "2025-05-31T16:00:00Z" }, "th"),
  { range: "13/05/2025 – 31/05/2025", note: null },
);
// An all-day end is stored as the next midnight: the last day it plays is the day before (QA 2026-12-17).
const allDay = { ...base, timezone: "Asia/Bangkok", starts_at: "2026-12-16T17:00:00Z" };
assert.equal(scheduleView({ ...allDay, ends_at: "2026-12-17T17:00:00Z" }, "th").range, "17/12/2026");
assert.equal(scheduleView({ ...allDay, ends_at: "2027-01-12T17:00:00Z" }, "th").range, "17/12/2026 – 12/01/2027");
assert.equal(scheduleView({ ...base, starts_at: null }, "th").range, "ยังไม่ตั้งเวลา");
assert.deepEqual(scheduleView({ ...base, timezone: "UTC", starts_at: "2025-05-12T00:00:00Z", ends_at: null }, "en"), {
  range: "From 12/05/2025",
  note: "No end date",
});

// Every item has a Remove on time (ADR 0139): the note says when the media runs out, unless the schedule ends first.
const emptying = { ...allDay, content_ends_at: "2026-12-18T04:30:00Z" };
assert.deepEqual(scheduleView({ ...emptying, ends_at: null }, "th"), { range: "ตั้งแต่ 17/12/2026", note: "จบเมื่อสื่อหมด 18/12/2026 11:30" });
assert.deepEqual(scheduleView({ ...emptying, ends_at: "2027-01-12T17:00:00Z" }, "en"), { range: "17/12/2026 – 12/01/2027", note: "Ends when media runs out, 18/12/2026 11:30" });
assert.equal(scheduleView({ ...emptying, ends_at: "2026-12-17T17:00:00Z" }, "th").note, null);
// The job wrote the same time to the Schedule: the Program has ended with it.
assert.equal(scheduleView({ ...emptying, ends_at: "2026-12-18T04:30:00Z" }, "th").note, null);

const playlist = { ...base, name: "Promo", playlist_id: "pl", content_name: "December", item_count: 12 };
assert.deepEqual(contentView(playlist, "th"), { name: "December", kind: "Playlist · 12 สื่อ" });
// The same name is not written twice.
assert.deepEqual(contentView({ ...playlist, content_name: "Promo" }, "en"), { name: null, kind: "Playlist · 12 items" });
// Media picked directly: one file carries its title, several carry no name. Neither is a Playlist to the user.
assert.deepEqual(contentView({ ...playlist, content_name: "clip.mp4", item_count: 1 }, "en"), { name: "clip.mp4", kind: "1 item" });
assert.deepEqual(contentView({ ...playlist, content_name: null, item_count: 3 }, "th"), { name: null, kind: "3 สื่อ" });
assert.deepEqual(contentView({ ...playlist, content_name: "Empty", item_count: 0 }, "th"), { name: "Empty", kind: "Playlist · 0 สื่อ" });
assert.deepEqual(contentView({ ...base, composition_id: "c", content_name: "Two zones", item_count: 0 }, "th"), { name: "Two zones", kind: "Layout" });
assert.deepEqual(contentView({ ...base, item_count: 0 }, "th"), { name: null, kind: "ยังไม่ได้เลือกสื่อ" });

const draft = { ...base, display_status: "draft" as const };
const at = new Date("2026-12-16T00:00:00Z");
assert.equal(deliveryView({ ...draft, target_summary: { channels: 0, devices: 0 } }, "th", at).detail, "ยังไม่ได้เลือกจอ");
assert.equal(deliveryView({ ...draft, target_summary: { channels: 1, devices: 0 } }, "th", at).detail, null);

const now = new Date("2026-12-16T04:00:00Z");
/** [display_status, total, reported playing, offline, failed] → [tone, title, detail] */
const view = (status: PublicationListItem["display_status"], total: number, done: number, offline: number, failed: number, extra = {}) => {
  const { tone, title, detail } = deliveryView(
    { ...base, ...extra, display_status: status, delivery: { total, stage3_done: done, offline, failed } },
    "th",
    now,
  );
  return [tone, title, detail];
};

assert.equal(deliveryView({ ...base, display_status: "draft", delivery: null }, "th", now).title, "ยังไม่เผยแพร่");
assert.equal(deliveryView({ ...base, display_status: "live", delivery: null }, "th", now).title, "ยังไม่มีจอรับ Program นี้");
assert.deepEqual(view("live", 1, 1, 0, 0), ["success", "เล่นอยู่บนจอ", null]);
assert.deepEqual(view("live", 8, 8, 0, 0), ["success", "เล่นอยู่ครบทั้ง 8 จอ", null]);
// The last report was "playing" but the screen is offline now: never "playing".
assert.deepEqual(view("live", 1, 1, 1, 0), ["warning", "ยืนยันไม่ได้ว่ากำลังเล่นอยู่", "1 จอขาดการติดต่อ"]);
assert.deepEqual(view("live", 3, 3, 1, 0), ["warning", "เล่นอยู่ 2 จาก 3 จอ", "1 จอขาดการติดต่อ"]);
assert.deepEqual(view("live", 3, 2, 1, 0), ["warning", "เล่นอยู่ 2 จาก 3 จอ", "1 จอขาดการติดต่อ"]);
// One online screen plays, another is online but has not started (QA case 19).
const live = (total: number, done: number, offline: number, waiting: number) =>
  ({ ...base, display_status: "live" as const, delivery: { total, stage3_done: done, offline, waiting, failed: 0 } });
const { tone: liveTone, title: liveTitle, detail: liveDetail } = deliveryView(live(2, 1, 0, 1), "th", now);
assert.deepEqual([liveTone, liveTitle, liveDetail], ["in-progress", "เล่นอยู่ 1 จาก 2 จอ", "อีก 1 จอยังไม่เริ่มเล่น"]);
// The offline screen had reported "playing": it still does not count as playing now.
const mixed = deliveryView(live(3, 2, 1, 1), "th", now);
assert.deepEqual([mixed.title, mixed.detail], ["เล่นอยู่ 1 จาก 3 จอ", "อีก 1 จอยังไม่เริ่มเล่น · 1 จอขาดการติดต่อ"]);
assert.equal(deliveryView(live(2, 2, 0, 0), "th", now).title, "เล่นอยู่ครบทั้ง 2 จอ");
assert.ok(isSending(live(2, 1, 0, 1)));
assert.ok(!isSending(live(2, 2, 0, 0)));
assert.deepEqual(view("live", 3, 1, 1, 1), ["error", "มี 1 จาก 3 จอขึ้นไม่สำเร็จ", "1 จอขาดการติดต่อ"]);
assert.equal(view("failed", 2, 0, 0, 2)[1], "ขึ้นจอไม่สำเร็จ");
assert.deepEqual(view("publishing", 2, 0, 0, 0), ["in-progress", "กำลังส่งไปที่จอ", null]);
assert.deepEqual(view("publishing", 5, 3, 0, 0), ["in-progress", "เล่นอยู่ 3 จาก 5 จอ", "อีก 2 จอยังไม่เริ่มเล่น"]);
assert.deepEqual(view("publishing", 5, 3, 1, 0), ["in-progress", "กำลังส่งไปที่จอ", "1 จอขาดการติดต่อ"]);
assert.equal(view("publishing", 1, 0, 1, 0)[1], "รอจอกลับมาออนไลน์");
// Online for ten minutes without confirming: the same warning as Detail, counted from the later of the two times.
const slow = ["warning", "ใช้เวลานานกว่าปกติ", "ยังไม่ยืนยันว่าเล่นเกิน 10 นาทีแล้ว"];
const opened = { activated_at: "2026-12-16T02:00:00Z", opened_at: "2026-12-16T03:50:00Z" };
assert.deepEqual(view("publishing", 2, 0, 0, 0, opened), slow);
assert.deepEqual(view("publishing", 2, 0, 1, 0, opened), [slow[0], slow[1], "ยังไม่ยืนยันว่าเล่นเกิน 10 นาทีแล้ว · 1 จอขาดการติดต่อ"]);
assert.equal(view("publishing", 2, 0, 0, 0, { ...opened, opened_at: "2026-12-16T03:51:00Z" })[1], "กำลังส่งไปที่จอ");
assert.equal(view("publishing", 2, 0, 0, 0, { ...opened, activated_at: "2026-12-16T03:55:00Z" })[1], "กำลังส่งไปที่จอ");
assert.equal(view("publishing", 2, 0, 2, 0, opened)[1], "รอจอกลับมาออนไลน์");
assert.deepEqual(view("ended", 2, 1, 2, 0), ["neutral", "จบแล้ว", "1 จาก 2 จอยืนยันว่าได้เล่น"]);

const bangkok = { timezone: "Asia/Bangkok", starts_at: "2026-12-20T02:00:00Z", next_airing_at: "2026-12-20T02:00:00Z" };
assert.equal(view("scheduled", 1, 0, 0, 0, bangkok)[1], "จะเริ่มเล่น 20 ธ.ค. 2026 เวลา 09:00");
assert.equal(view("scheduled", 1, 1, 0, 0, { ...bangkok, starts_at: "2026-12-01T02:00:00Z" })[1], "จะเล่นอีกครั้ง 20 ธ.ค. 2026 เวลา 09:00");
// A daily rule stores midnight as its start: before its first 22:00 it has not played yet.
const evening = { ...bangkok, starts_at: "2026-12-15T17:00:00Z", next_airing_at: "2026-12-16T15:00:00Z", activated_at: "2026-12-16T02:00:00Z", recurrence: { freq: "weekly" as const, days: [0, 1, 2, 3, 4, 5, 6], daily_start: "22:00", daily_end: "22:05" } };
assert.equal(view("scheduled", 1, 0, 0, 0, evening)[1], "จะเริ่มเล่น 16 ธ.ค. 2026 เวลา 22:00");

const row = (offline: number) => ({ ...base, display_status: "publishing" as const, delivery: { total: 2, stage3_done: 0, offline, failed: 0 } });
assert.ok(isSending(row(1)));
assert.ok(!isSending(row(2)));
assert.ok(!isSending({ ...row(0), display_status: "live" }));

// The list kept "Live" on a Program that had ended (QA 2026-12-17): only a page that cannot change by itself rests.
const status = (display_status: PublicationListItem["display_status"]) => ({ ...base, display_status });
assert.equal(listPollIntervalMs([status("live"), row(1)]), 15_000);
for (const idle of ["live", "scheduled", "failed"] as const) assert.equal(listPollIntervalMs([status("draft"), status(idle)]), 60_000);
assert.equal(listPollIntervalMs([row(2)]), 60_000); // every screen offline
assert.equal(listPollIntervalMs([status("draft"), status("ended")]), null);
assert.equal(listPollIntervalMs([]), null);

const thumb = (thumbnail_url: string) => [{ ...base, thumbnail_url }];
assert.equal(keepThumbnails(thumb("https://s/a.jpg?t=1"), thumb("https://s/a.jpg?t=2"))[0].thumbnail_url, "https://s/a.jpg?t=1");
assert.equal(keepThumbnails(thumb("https://s/a.jpg?t=1"), thumb("https://s/b.jpg?t=2"))[0].thumbnail_url, "https://s/b.jpg?t=2");
