/**
 * Runnable check for what the overlaps mean for the picked screens (QA 2026-12-16, tab "Testcase Group Channel"):
 *
 *     node src/features/media-workspace/publications/overlap-reading.check.mts
 */
import assert from "node:assert/strict";
import { NO_TIME, overlapEffect } from "./overlap-outcome.ts";
import { readOverlaps } from "./overlap-reading.ts";
import type { ChannelListItem } from "../channels/types/index.ts";
import type { PublicationSchedule, ScheduleConflict } from "./types/index.ts";

const TZ = "Asia/Bangkok"; // UTC+7, no DST
const at = (time: string, ymd = "2027-01-20") => new Date(`${ymd}T${time}:00+07:00`);
const once = (from: string, to: string, ymd?: string): PublicationSchedule => ({ starts_at: at(from, ymd).toISOString(), ends_at: at(to, ymd).toISOString(), timezone: TZ, recurrence: {} });
const daily = (from: string, to: string, ends_at: string | null = null): PublicationSchedule => ({
  starts_at: at("00:00").toISOString(),
  ends_at,
  timezone: TZ,
  recurrence: { freq: "weekly", days: [0, 1, 2, 3, 4, 5, 6], daily_start: from, daily_end: to },
});
const screen = (name: string, id: string) => ({ name, lifecycle: "active", player: { id } }) as ChannelListItem;
const both = [screen("screen 1", "d1"), screen("screen 2", "d2")];
const other = (name: string, schedule: PublicationSchedule, kind: "loses" | "shares" | "wins", device_ids: string[] | undefined = ["d1", "d2"]) =>
  ({ publication_id: name, name, ...schedule, device_ids, blocks: false, would_be_suppressed: kind === "loses", would_suppress: kind === "wins" }) as ScheduleConflict;
const EARLY = at("08:00");
const read = (schedule: PublicationSchedule, conflicts: ScheduleConflict[], now = EARLY, reached = both) => {
  const { groups, lost, mootIds } = readOverlaps(conflicts, schedule, reached, now);
  return { groups, lost, mootIds, texts: groups.map((group) => overlapEffect(group, lost ?? NO_TIME)) };
};

const noon = once("12:00", "13:00");
const long = once("09:00", "18:00");

// TC 7, 8: on one screen of two, the screen is named.
assert.deepEqual(read(noon, [other("A", noon, "shares", ["d2"])]).texts, ["screen 2 (1 จาก 2 จอ) จะเล่นสลับกัน เพราะความสำคัญเท่ากัน"]);
const tc8 = read(noon, [other("A", noon, "loses", ["d2"])]);
assert.deepEqual(tc8.texts, ["Program นี้จะไม่ได้เล่นบน screen 2 (1 จาก 2 จอ) ช่วงที่เวลาทับกัน เพราะอีก Program ความสำคัญสูงกว่า"]);
assert.deepEqual(tc8.lost?.screens, ["screen 2"]);
assert.deepEqual(read(noon, [other("A", noon, "shares")]).texts, ["จอจะเล่นสลับกัน เพราะความสำคัญเท่ากัน"]);

// TC 11: all of its time, on the only picked screen.
const tc11 = read(noon, [other("A", noon, "loses")], EARLY, [both[1]]);
assert.equal(tc11.lost?.isAll, true);
assert.deepEqual(tc11.texts, ["Program นี้จะไม่ได้เล่นเลย เพราะอีก Program ความสำคัญสูงกว่า"]);

// TC 21: one hour of nine; before, inside and after that hour.
const tc21 = (time: string) => read(long, [other("A", noon, "loses")], at(time));
assert.deepEqual(tc21("08:00").texts, ["12:00 – 13:00 Program นี้จะไม่ได้เล่น เพราะอีก Program ความสำคัญสูงกว่า"]);
assert.equal(tc21("09:30").lost?.isNow, false);
assert.equal(tc21("12:30").lost?.isNow, true);
assert.equal(tc21("13:00").lost, null);
assert.deepEqual(tc21("13:00").groups, []);

// TC 22: A1 plays the whole time, so "takes turns with A2" is never true; both are still listed.
const tc22 = read(noon, [other("A1", noon, "loses"), other("A2", noon, "shares")]);
assert.deepEqual(tc22.texts, ["Program นี้จะไม่ได้เล่นเลย เพราะ A1 ความสำคัญสูงกว่า"]);
assert.deepEqual(tc22.groups[0].conflicts.map(({ name }) => name), ["A1", "A2"]);
assert.deepEqual([...tc22.mootIds], ["A2"]);
// A2 outlasts A1, or runs on a screen A1 does not: then it does show.
assert.equal(read(long, [other("A1", noon, "loses"), other("A2", once("12:00", "14:00"), "shares")]).groups.length, 2);
assert.equal(read(noon, [other("A1", noon, "loses", ["d1"]), other("A2", noon, "shares")]).groups.length, 2);

// Repeating: hours only when they are the same every day, "never" only when the other one outlasts this one.
assert.equal(read(daily("09:00", "18:00"), [other("A", daily("12:00", "13:00"), "loses")]).lost?.hours, "12:00 – 13:00");
assert.equal(read(daily("09:00", "18:00"), [other("A", daily("12:00", "13:00"), "loses")], at("14:00")).lost?.hours, "12:00 – 13:00");
assert.equal(read(daily("12:00", "13:00"), [other("A", daily("09:00", "18:00"), "loses")]).lost?.isAll, true);
const ending = read(daily("12:00", "13:00"), [other("A", daily("09:00", "18:00", at("18:00", "2027-06-30").toISOString()), "loses")]).lost;
assert.deepEqual([ending?.isAll, ending?.hours], [false, null]);
// One day of a week is dated.
const week = daily("09:00", "18:00", at("18:00", "2027-01-26").toISOString());
assert.equal(read(week, [other("A", once("12:00", "13:00", "2027-01-22"), "loses")]).lost?.hours, "22/01/2027 12:00 – 13:00");

// Screens that lose different hours: neither hour is claimed for both.
const split = read(long, [other("A", noon, "loses", ["d1"]), other("B", once("15:00", "16:00"), "loses", ["d2"])]).lost;
assert.deepEqual([split?.screens.length, split?.hours, split?.isNow], [2, null, false]);

// An older Core without `device_ids` or `recurrence`: every screen, no hours, as before.
const old = { ...other("A", noon, "loses"), device_ids: undefined, recurrence: undefined } as ScheduleConflict;
assert.deepEqual(read(noon, [old]).lost, { screens: ["screen 1", "screen 2"], by: ["A"], isAll: false, hours: null, isNow: true });
assert.deepEqual(read(noon, []).groups, []);

// Each kind says what the screen does (ADR 0068), the one that stops this Program first.
const kinds = read(noon, [other("W", noon, "wins", ["d1"]), other("S", noon, "shares", ["d1"]), { ...other("L", noon, "shares", ["d1"]), blocks: true }, other("X", noon, "loses", ["d2"])]);
assert.deepEqual(kinds.groups.map(({ kind }) => kind), ["loses", "latest-only", "shares", "wins"]);

console.log("overlap-reading: ok");
