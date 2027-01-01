/** Run: node src/features/calendar-quick-view/domain/calendar-dates.check.mts */
import assert from "node:assert/strict";
import {
  addDays,
  bangkokDay,
  formatAgendaDay,
  formatLongDate,
  formatWeekRange,
  isWeekend,
  monthGrid,
  monthStart,
  overlappingIds,
  weekdayIndex,
  weekOf,
} from "./calendar-dates.ts";

// The Bangkok day turns at 17:00 UTC.
assert.equal(bangkokDay(new Date("2026-12-15T16:59:59Z")), "2026-12-15");
assert.equal(bangkokDay(new Date("2026-12-15T17:00:00Z")), "2026-12-16");
assert.equal(bangkokDay(new Date("2026-12-31T17:00:00Z")), "2027-01-01");

// Monday first.
assert.equal(weekdayIndex("2026-12-14"), 0);
assert.equal(weekdayIndex("2026-12-20"), 6);
assert.equal(isWeekend("2026-12-18"), false);
assert.equal(isWeekend("2026-12-19"), true);
assert.deepEqual([weekOf("2026-12-16")[0], weekOf("2026-12-16")[6]], ["2026-12-14", "2026-12-20"]);
assert.equal(weekOf("2026-12-20")[0], "2026-12-14");

// December 2026 as drawn: 30 Nov to 3 Jan, five rows.
const december = monthGrid("2026-12-16");
assert.equal(december.length, 5);
assert.equal(december[0][0], "2026-11-30");
assert.equal(december[4][6], "2027-01-03");
assert.equal(monthGrid("2027-02-10").length, 4);
assert.equal(monthGrid("2026-08-10").length, 6);

// Month and year edges.
assert.equal(monthStart("2026-12-31", 1), "2027-01-01");
assert.equal(monthStart("2026-01-31", -1), "2025-12-01");
assert.equal(addDays("2028-02-28", 1), "2028-02-29");

// Buddhist year.
assert.equal(formatLongDate("2026-12-16"), "16 ธันวาคม 2569");
assert.equal(formatWeekRange("2026-12-16"), "14–20 ธ.ค. 2569");
assert.equal(formatWeekRange("2026-12-31"), "28 ธ.ค.–3 ม.ค. 2570");
assert.equal(formatAgendaDay("2026-12-16", "2026-12-16"), "วันนี้ · พุธ 16 ธ.ค.");
assert.equal(formatAgendaDay("2026-12-17", "2026-12-16"), "พรุ่งนี้ · พฤหัสบดี 17 ธ.ค.");
assert.equal(formatAgendaDay("2026-12-18", "2026-12-16"), "ศุกร์ 18 ธ.ค.");

// Overlap needs shared time on the same day.
const overlap = overlappingIds([
  { id: "a", date: "2026-12-16", start: "13:30", end: "14:30" },
  { id: "b", date: "2026-12-16", start: "14:00", end: "15:00" },
  { id: "touching", date: "2026-12-16", start: "15:00", end: "16:00" },
  { id: "other-day", date: "2026-12-17", start: "14:00", end: "15:00" },
]);
assert.deepEqual([...overlap].sort(), ["a", "b"]);

console.log("calendar-dates checks passed");
