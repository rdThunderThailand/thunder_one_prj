/**
 * Runnable check for when a Program's content runs out by itself (ADR 0139):
 *
 *     node src/features/media-workspace/publications/content-end.check.mts
 */
import assert from "node:assert/strict";
import { contentEnd, contentEndsAt, untilContentEnds } from "./content-end.ts";
import { buildDayTimeline } from "./day-timeline.ts";
import { scheduleLines } from "./detail-copy.ts";
import type { PublicationSchedule } from "./types/index.ts";

const iso = (ymd: string, time: string) => new Date(`${ymd}T${time}:00+07:00`).toISOString();
const zones = (...lists: (string | null)[][]) =>
  lists.map((list) => ({ items: list.map((removeAt) => ({ mediaAssetId: "a", removeAt })) })) as Parameters<typeof contentEndsAt>[0];
const early = iso("2026-12-17", "12:00");
const late = iso("2026-12-17", "12:01");

assert.equal(contentEndsAt(zones([early, late])), late);
assert.equal(contentEndsAt(zones([late], [early])), late); // the last Zone to empty decides
assert.equal(contentEndsAt(zones([early, null])), null);
assert.equal(contentEndsAt(zones([early], [null])), null); // one Zone plays on
assert.equal(contentEndsAt(zones([])), null);

const now = new Date(iso("2026-12-17", "10:30"));
const open: PublicationSchedule = { starts_at: iso("2026-12-17", "10:00"), ends_at: null, timezone: "Asia/Bangkok", recurrence: {} };
assert.deepEqual(contentEnd(open, late, now), { at: "17/12/2026 12:01", isBeforeStart: false });
assert.equal(contentEnd(open, null, now), null);
assert.equal(contentEnd({ ...open, ends_at: iso("2026-12-17", "11:00") }, late, now), null); // the schedule ends first
assert.equal(contentEnd({ ...open, ends_at: iso("2026-12-18", "11:00") }, late, now)?.at, "17/12/2026 12:01");
assert.equal(contentEnd({ ...open, starts_at: iso("2026-12-20", "10:00") }, late, now)?.isBeforeStart, true);
// Every Monday, on air since last week: the media is gone on Thursday, before the next Monday.
const mondays: PublicationSchedule = { ...open, starts_at: iso("2026-12-14", "00:00"), recurrence: { freq: "weekly", days: [1], daily_start: "10:00", daily_end: "18:00" } };
assert.equal(contentEnd(mondays, late, now)?.isBeforeStart, true);
assert.equal(contentEnd(mondays, iso("2026-12-21", "09:00"), now)?.isBeforeStart, true);
assert.equal(contentEnd(mondays, iso("2026-12-21", "11:00"), now)?.isBeforeStart, false);

// Overlaps count only until the content runs out.
const airedEnd = (schedule: PublicationSchedule, endsAt: string | null) => untilContentEnds(schedule, endsAt, now).ends_at;
assert.equal(airedEnd(open, late), late);
assert.equal(airedEnd(open, null), null);
assert.equal(airedEnd({ ...open, ends_at: iso("2026-12-17", "11:00") }, late), iso("2026-12-17", "11:00")); // the schedule ends first
assert.equal(airedEnd({ ...open, ends_at: iso("2026-12-18", "11:00") }, late), late);
// Gone before it airs: an empty range, never one that ends before it starts.
assert.equal(airedEnd({ ...open, starts_at: iso("2026-12-20", "10:00") }, late), iso("2026-12-20", "10:00"));
assert.equal(airedEnd({ ...open, ends_at: iso("2026-12-17", "10:15") }, iso("2026-12-17", "09:00")), open.starts_at); // already over
assert.equal(airedEnd({ ...open, ends_at: iso("2026-12-17", "18:00") }, iso("2026-12-17", "09:00")), open.starts_at);
assert.equal(airedEnd(mondays, late), mondays.starts_at);
// The bar of step 4 stops there too, on the last day of a repeating Program as well.
const bar = (schedule: PublicationSchedule, endsAt: string) =>
  buildDayTimeline({ name: "p", priority: "normal", schedule: untilContentEnds(schedule, endsAt, now) }, [], now)?.self.hours;
assert.equal(bar({ ...open, ends_at: iso("2026-12-17", "18:00") }, late), "10:00 – 12:01");
assert.equal(bar(mondays, iso("2026-12-21", "11:30")), "10:00 – 11:30");

// Detail: the end replaces "no end date", and follows a later end date.
assert.equal(scheduleLines(open, "th", late).range, "ตั้งแต่ 17/12/2026 10:00 · จบเมื่อสื่อหมด 17/12/2026 12:01");
assert.equal(scheduleLines(open, "th").range, "ตั้งแต่ 17/12/2026 10:00 · ไม่มีวันจบ");
assert.ok(scheduleLines({ ...open, ends_at: iso("2026-12-31", "11:00") }, "en", late).range.endsWith(" · Ends when media runs out, 17/12/2026 12:01"));

console.log("content-end.check OK");
