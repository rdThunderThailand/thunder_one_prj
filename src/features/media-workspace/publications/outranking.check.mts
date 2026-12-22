import assert from "node:assert/strict";
import { outrankingText, readOutranking } from "./outranking.ts";
import type { PublicationSchedule, ScheduleConflict } from "./types/index.ts";

// Every day 08:00 – 20:00 in Bangkok; it is 10:30 there.
const daily = (from: string, to: string) => ({ freq: "weekly" as const, days: [0, 1, 2, 3, 4, 5, 6], daily_start: from, daily_end: to });
const schedule: PublicationSchedule = { starts_at: "2026-12-01T00:00:00Z", ends_at: null, timezone: "Asia/Bangkok", recurrence: daily("08:00", "20:00") };
const now = new Date("2026-12-22T03:30:00Z");
const conflict = (name: string, over: Partial<ScheduleConflict> = {}): ScheduleConflict => ({
  publication_id: name, name, status: "active", starts_at: "2026-12-01T00:00:00Z", ends_at: null, screens: [], priority: "high",
  would_suppress: false, would_be_suppressed: true, blocks: false, recurrence: daily("10:00", "12:00"), timezone: "Asia/Bangkok", device_ids: ["d1"], ...over,
});
const read = (conflicts: ScheduleConflict[], devices = ["d1"], at = now) => readOutranking(conflicts, schedule, devices, at);
const th = (t: string) => t;
const en = (_: string, e: string) => e;

const one = read([conflict("A")]);
assert.deepEqual(one, { programs: [{ name: "A", hours: "10:00 – 12:00" }], screenCount: 1 });
assert.deepEqual(outrankingText(one!, 1, th), {
  title: "ยังไม่ได้เล่น เพราะมี Program ที่สำคัญกว่า",
  detail: "ตอนนี้เป็นเวลาของ “A” (วันนี้ 10:00 – 12:00) ถ้าอยากให้ Program นี้ได้เล่น ให้เปลี่ยนเวลาหรือเพิ่มความสำคัญ",
});
assert.match(outrankingText(one!, 1, en).detail, /^It is time for “A” \(today, 10:00 – 12:00\)\. To let/);

// Not on yet or already over, not more important, on another screen, or a Core without the hours: nothing is named.
assert.equal(read([conflict("A")], ["d1"], new Date("2026-12-22T02:59:00Z")), null);
assert.equal(read([conflict("A")], ["d1"], new Date("2026-12-22T05:00:00Z")), null);
assert.equal(read([conflict("A", { would_be_suppressed: false, blocks: true })]), null);
assert.equal(read([conflict("A", { device_ids: ["d9"] })]), null);
assert.equal(read([conflict("A", { recurrence: undefined })]), null);

// Only the most important Program on a screen is the one playing there; hours stop where this Program's do.
const both = read([conflict("A"), conflict("B", { priority: "urgent", recurrence: daily("00:00", "23:59") })]);
assert.deepEqual(both?.programs, [{ name: "B", hours: "08:00 – 20:00" }]);

// Some of the waiting screens are free: slow stays the title, and the text says how many are not.
const some = read([conflict("A")], ["d1", "d2", "d3"]);
assert.equal(some?.screenCount, 1);
assert.equal(outrankingText(some!, 3, th).title, "ใช้เวลานานกว่าปกติ");
assert.match(outrankingText(some!, 3, th).detail, /สำคัญกว่าบน 1 จอ: “A”.* · อีก 2 จออาจมีไฟล์ใหญ่ หรือเน็ตช้า$/);

// Equally important Programs on one screen take turns, so both are named.
const pair = read([conflict("A"), conflict("B")]);
assert.match(outrankingText(pair!, 1, en).detail, /^It is time for “A” \(.*\), “B” \(/);
