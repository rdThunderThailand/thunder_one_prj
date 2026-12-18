/**
 * Runnable check for the Review step's timeline and the overlap copy:
 *
 *     node src/features/media-workspace/publications/day-timeline.check.mts
 */
import assert from "node:assert/strict";
import { airingInterval, buildDayTimeline, clock, placeInView, tickLeft } from "./day-timeline.ts";
import type { PublicationSchedule, ScheduleConflict } from "./types/index.ts";

const TZ = "Asia/Bangkok"; // UTC+7, no DST
const at = (ymd: string, time: string) => new Date(`${ymd}T${time}:00+07:00`).toISOString();
const NOW = new Date(at("2026-12-15", "12:00"));
const once = (ymd: string, from: string, to: string): PublicationSchedule => ({ starts_at: at(ymd, from), ends_at: at(ymd, to), timezone: TZ, recurrence: {} });

let nextId = 0;
const conflict = (patch: Partial<ScheduleConflict>): ScheduleConflict => ({
  publication_id: `p${++nextId}`,
  name: `Program ${nextId}`,
  status: "active",
  starts_at: at("2026-12-01", "00:00"),
  ends_at: null,
  screens: ["s"],
  priority: "normal",
  would_suppress: false,
  would_be_suppressed: false,
  blocks: false,
  timezone: TZ,
  ...patch,
});
const daily = (start: string, end: string, patch: Partial<ScheduleConflict> = {}) =>
  conflict({ recurrence: { freq: "weekly", days: [0, 1, 2, 3, 4, 5, 6], daily_start: start, daily_end: end }, ...patch });

// The approved frame: 10:00–10:10 beside three Programs, zoomed to 09:00–11:00.
const self = { name: "ข่าวสดหน้าร้าน", priority: "normal" as const, schedule: once("2026-12-16", "10:00", "10:10") };
const frame = buildDayTimeline(self, [daily("09:30", "11:00"), daily("09:00", "10:30"), daily("10:05", "10:20")], NOW);
assert.ok(frame);
assert.equal(frame.date, "2026-12-16");
assert.deepEqual(frame.view, { from: 540, to: 660 });
assert.deepEqual(frame.ticks.map(clock), ["09:00", "10:00", "11:00"]);
assert.equal(frame.self.hours, "10:00 – 10:10");
assert.deepEqual(frame.others.map((row) => row.hours), ["09:00 – 10:30", "09:30 – 11:00", "10:05 – 10:20"]);
assert.deepEqual(frame.overlaps, [{ kind: "shares", hours: "10:00 – 10:10" }]);
assert.deepEqual(placeInView({ from: 570, to: 720 }, frame.view), { left: "25%", width: "75%" });

assert.deepEqual(frame.ticks.map((tick) => tickLeft(tick, frame.view)), ["0%", "50%", "100%"]);

// An overlap on a later day moves the timeline there; a Program that shares no minute is not drawn.
const everyDay = { ...self, schedule: { starts_at: at("2026-12-16", "00:00"), ends_at: null, timezone: TZ, recurrence: { freq: "weekly", days: [0, 1, 2, 3, 4, 5, 6], daily_start: "10:00", daily_end: "18:00" } } satisfies PublicationSchedule };
const later = buildDayTimeline(everyDay, [conflict({ ...once("2026-12-20", "17:00", "20:00") }), daily("18:00", "19:00")], NOW);
assert.equal(later?.date, "2026-12-20");
assert.deepEqual(later?.others.map((row) => row.hours), ["17:00 – 20:00"]);
assert.deepEqual(later?.view, { from: 540, to: 1140 });
assert.ok((later?.ticks.length ?? 0) <= 4);

// No overlap, and a Core that sends no recurrence: this Program alone, on its first day.
assert.deepEqual(buildDayTimeline(everyDay, [], NOW)?.others, []);
assert.equal(buildDayTimeline(everyDay, [conflict({ recurrence: undefined })], NOW)?.date, "2026-12-16");
assert.equal(buildDayTimeline({ ...self, schedule: once("2026-12-10", "10:00", "11:00") }, [], NOW), null);

// All day fills the whole day; 23:59 runs to midnight.
const allDay = daily("00:00", "23:59");
const full = buildDayTimeline({ ...self, schedule: { ...allDay, timezone: TZ, recurrence: allDay.recurrence! } }, [], new Date(at("2026-12-15", "12:00")));
assert.deepEqual(full?.view, { from: 0, to: 1440 });
assert.equal(full?.self.hours, "ทั้งวัน");

// Another timezone is drawn on this Program's clock: 10:00 Tokyo is 08:00 Bangkok, 01:00 Tokyo is 23:00 the day before.
const tokyo = (start: string, end: string): PublicationSchedule => ({ starts_at: at("2026-12-01", "00:00"), ends_at: null, timezone: "Asia/Tokyo", recurrence: { freq: "weekly", days: [0, 1, 2, 3, 4, 5, 6], daily_start: start, daily_end: end } });
assert.deepEqual(airingInterval(tokyo("10:00", "11:00"), "2026-12-16", TZ), { from: 480, to: 540 });
assert.deepEqual(airingInterval(tokyo("01:00", "02:00"), "2026-12-16", TZ), { from: 1380, to: 1440 });

// An overlap with no effect to tell is still drawn, and gets no line of its own.
const moot = daily("10:00", "10:10");
const quiet = buildDayTimeline(self, [moot], NOW, new Set([moot.publication_id]));
assert.deepEqual([quiet?.others.length, quiet?.overlaps], [1, []]);

// A repeating Program whose media ran out at 12:01 took the screen until 12:01, not all day.
const ranOut = daily("00:00", "23:59", { ends_at: at("2026-12-16", "12:01") });
assert.deepEqual(airingInterval({ ...ranOut, timezone: TZ, recurrence: ranOut.recurrence! }, "2026-12-16", TZ), { from: 0, to: 721 });
assert.deepEqual(airingInterval({ ...ranOut, timezone: TZ, recurrence: ranOut.recurrence! }, "2026-12-15", TZ), { from: 0, to: 1440 });

console.log("day-timeline.check OK");
