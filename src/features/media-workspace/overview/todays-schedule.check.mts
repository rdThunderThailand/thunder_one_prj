import assert from "node:assert/strict";
import { scheduleDotClass, scheduleTime, targetSummary, todaysSchedule } from "./todays-schedule.ts";
import type { PublicationListItem } from "../publications/types/index.ts";

const row = (over: Partial<PublicationListItem>): PublicationListItem => ({
  id: "p1",
  name: "Publication",
  status: "active",
  publication_type: "playlist",
  priority: "normal",
  item_count: 1,
  tags: [],
  ...over,
});

// 2026-09-08T18:30Z is 2026-09-09 01:30 in Bangkok and 2026-09-08 14:30 in New York.
const now = new Date("2026-09-08T18:30:00Z");

// One instant, two zones, two answers: a Schedule is "today" in its own zone, not the viewer's.
// 10:00Z is the 8th in both zones — but "now" is already the 9th in Bangkok and still the 8th
// in New York, so only the New York row is today.
assert.deepEqual(
  todaysSchedule([
    row({ id: "bkk", starts_at: "2026-09-08T10:00:00Z", timezone: "Asia/Bangkok" }),
    row({ id: "nyc", starts_at: "2026-09-08T10:00:00Z", timezone: "America/New_York" }),
  ], now).map((r) => r.row.id),
  ["nyc"]
);

// No Schedule means no start, and no row.
assert.deepEqual(todaysSchedule([row({ id: "unscheduled" })], now), []);

// A row written before the zone existed is read as Bangkok, not as the viewer's zone.
assert.deepEqual(
  todaysSchedule([row({ id: "legacy", starts_at: "2026-09-08T20:00:00Z" })], now).map((r) => r.row.id),
  ["legacy"],
  "20:00Z is 2026-09-09 03:00 in Bangkok — the same Bangkok day as `now`"
);

// Earliest first and uncapped: the panel counts what it does not draw. 17:00Z–23:00Z on the 8th are all
// 2026-09-09 in Bangkok — the same Bangkok day as `now`.
assert.deepEqual(
  todaysSchedule(
    ["20", "18", "23", "17", "21", "19", "22"].map((h) =>
      row({ id: h, starts_at: `2026-09-08T${h}:00:00Z`, timezone: "Asia/Bangkok" })
    ),
    now
  ).map((r) => r.row.id),
  ["17", "18", "19", "20", "21", "22", "23"]
);

// Targets read split, and an untargeted row says so rather than showing "0 Channels".
assert.equal(targetSummary({ channels: 2, devices: 1 }), "2 Channels · 1 Devices");
assert.equal(targetSummary({ channels: 2, devices: 0 }), "2 Channels");
assert.equal(targetSummary({ channels: 0, devices: 3 }), "3 Devices");
assert.equal(targetSummary({ channels: 0, devices: 0 }), "No targets");
assert.equal(targetSummary(undefined), "No targets", "a backend older than ADR 0065 §3");

assert.equal(scheduleDotClass(row({ effective_status: "active" })), "bg-success");
assert.equal(scheduleDotClass(row({ effective_status: "scheduled" })), "bg-primary");

// The clock is the Schedule's, not the viewer's.
assert.equal(scheduleTime(row({ starts_at: "2026-09-08T18:00:00Z", timezone: "America/New_York" }), now), "14:00");
assert.equal(scheduleTime(row({ starts_at: "2026-09-08T18:00:00Z" }), now), "01:00", "Bangkok fallback");

// A daily rule airs at its daily hours, not at the midnight its first day starts with, and on every day it covers.
const daily = (over: Partial<PublicationListItem> = {}, hours = { daily_start: "10:00", daily_end: "10:55" }) =>
  row({ starts_at: "2026-09-08T17:00:00Z", timezone: "Asia/Bangkok", recurrence: { freq: "weekly", days: [0, 1, 2, 3, 4, 5, 6], ...hours }, ...over });
assert.equal(scheduleTime(daily(), now), "10:00");
assert.equal(scheduleTime(daily({ starts_at: "2026-08-31T17:00:00Z" }), now), "10:00", "started last week");
assert.equal(scheduleTime(daily({ starts_at: "2026-08-31T17:00:00Z", ends_at: "2026-09-08T17:00:00Z" }), now), null, "ended yesterday");
assert.equal(scheduleTime(daily({ starts_at: "2026-09-09T17:00:00Z" }), now), null, "starts tomorrow");
assert.equal(scheduleTime(daily({}, { daily_start: "00:00", daily_end: "23:59" }), now), "All day");
// 2026-09-09 is a Wednesday.
const thursdays = { freq: "weekly" as const, days: [4], daily_start: "10:00", daily_end: "11:00" };
assert.equal(scheduleTime(daily({ recurrence: thursdays }), now), null);

// A one-off runs nonstop from its start to its end.
const oneOff = (starts_at: string, ends_at: string | null) => row({ starts_at, ends_at, timezone: "Asia/Bangkok", recurrence: {} });
assert.equal(scheduleTime(oneOff("2026-09-09T02:00:00Z", null), now), "09:00", "starts today");
assert.equal(scheduleTime(oneOff("2026-09-01T02:00:00Z", null), now), "All day", "running since last week");
assert.equal(scheduleTime(oneOff("2026-09-01T02:00:00Z", "2026-09-09T05:00:00Z"), now), "00:00", "ends today at noon");

// All-day rows never push a timed one out of the panel.
const allDay = ["a", "b", "c", "d", "e", "f"].map((id) => daily({ id }, { daily_start: "00:00", daily_end: "23:59" }));
assert.equal(todaysSchedule([...allDay, daily({ id: "timed" })], now)[0].row.id, "timed");

console.log("todays-schedule.check.mts — all assertions passed");
