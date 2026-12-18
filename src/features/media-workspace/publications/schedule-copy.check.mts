/**
 * node src/features/media-workspace/publications/schedule-copy.check.mts
 */
import assert from "node:assert/strict";
import { trFor } from "./delivery-copy.ts";
import { describeScheduleTr, monthLabel, weekdayLabel, weekHeaders } from "./schedule-copy.ts";
import type { PublicationSchedule } from "./types/index.ts";

const en = trFor("en");
const th = trFor("th");

const open: PublicationSchedule = {
  starts_at: "2026-09-30T17:00:00.000Z",
  ends_at: null,
  timezone: "Asia/Bangkok",
  recurrence: { freq: "weekly", days: [0, 1, 2, 3, 4, 5, 6], daily_start: "06:00", daily_end: "10:00" },
};
assert.deepEqual(describeScheduleTr(open, en), { title: "Every day", hours: "06:00 – 10:00", range: "From 01/10/2026 · No end date", days: [0, 1, 2, 3, 4, 5, 6] });
assert.deepEqual(describeScheduleTr(open, th), { title: "ทุกวัน", hours: "06:00 – 10:00", range: "ตั้งแต่ 01/10/2026 · ไม่มีวันจบ", days: [0, 1, 2, 3, 4, 5, 6] });

const monthly: PublicationSchedule = { ...open, recurrence: { freq: "monthly", month_days: [15, 1], daily_start: "06:00", daily_end: "10:00" } };
assert.equal(describeScheduleTr(monthly, en).title, "Day 1, 15");
assert.equal(describeScheduleTr(monthly, th).title, "วันที่ 1, 15");

assert.deepEqual(weekHeaders(en), ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
assert.equal(weekdayLabel({ value: 0, label: "Sun" }, th), "อา.");
assert.equal(monthLabel("2026-12-01", "en"), "December 2026");
assert.equal(monthLabel("2026-12-01", "th"), "ธันวาคม 2026");
