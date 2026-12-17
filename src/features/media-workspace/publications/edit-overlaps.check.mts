/**
 * Runnable check for the overlap lines of the Edit page's publish dialog:
 *
 *     node src/features/media-workspace/publications/edit-overlaps.check.mts
 */
import assert from "node:assert/strict";
import { trFor } from "./delivery-copy.ts";
import { editOverlapLines } from "./edit-overlaps.ts";
import { hasEnded } from "./overlap-outcome.ts";
import type { ChannelListItem } from "../channels/types/index.ts";
import type { PublicationSchedule, ScheduleConflict } from "./types/index.ts";

const at = (time: string) => new Date(`2026-12-17T${time}:00+07:00`);
const once = (from: string, to: string): PublicationSchedule => ({ starts_at: at(from).toISOString(), ends_at: at(to).toISOString(), timezone: "Asia/Bangkok", recurrence: {} });
const screen = (name: string, id: string) => ({ name, lifecycle: "active", player: { id } }) as ChannelListItem;
const both = [screen("screen 1", "d1"), screen("screen 2", "d2")];
const other = (schedule: PublicationSchedule, patch: Partial<ScheduleConflict> = {}) =>
  ({ publication_id: "a", name: "A", priority: "high", ...schedule, device_ids: ["d1", "d2"], blocks: false, would_be_suppressed: true, would_suppress: false, ...patch }) as ScheduleConflict;
const day = once("09:00", "16:55");
const lines = (conflict: ScheduleConflict, now: string, locale: "th" | "en" = "th", schedule: PublicationSchedule | null = day) =>
  editOverlapLines([conflict], schedule, both, trFor(locale), at(now)).map(({ text }) => text);

// QA 2026-12-17: an 11:00–11:26 overlap is no warning at 16:48, and names its hours before that.
const short = other(once("11:00", "11:26"));
assert.deepEqual(lines(short, "16:48"), []);
assert.deepEqual(lines(short, "10:00"), ["เวลาทับกับ “A” (สูง) 11:00 – 11:26 Program นี้จะไม่ได้เล่น"]);
assert.deepEqual(lines(short, "10:00", "en"), ["Overlaps “A” (high) — this Program will not play 11:00 – 11:26"]);
assert.deepEqual(lines({ ...short, device_ids: ["d2"] }, "10:00"), ["เวลาทับกับ “A” (สูง) 11:00 – 11:26 Program นี้จะไม่ได้เล่นบน screen 2"]);

assert.deepEqual(lines(other(once("08:00", "18:00")), "10:00"), ["เวลาทับกับ “A” (สูง) Program นี้จะไม่ได้เล่นเลย"]);
assert.deepEqual(lines(other(once("08:00", "18:00"), { device_ids: ["d2"] }), "10:00"), ["เวลาทับกับ “A” (สูง) Program นี้จะไม่ได้เล่นบน screen 2"]);
// No schedule to read: the overlap stays, without hours.
assert.deepEqual(lines(short, "16:48", "th", null), ["เวลาทับกับ “A” (สูง) Program นี้จะไม่ได้เล่นช่วงที่เวลาทับกัน"]);
assert.deepEqual(lines(other(once("08:00", "18:00"), { would_be_suppressed: false, would_suppress: true }), "10:00"), ["เวลาทับกับ “A” (สูง) Program นี้จะได้เล่นแทน"]);

assert.deepEqual([hasEnded(short, at("11:25")), hasEnded(short, at("11:26")), hasEnded({ ...short, ends_at: null }, at("16:48"))], [false, true, false]);

console.log("edit-overlaps: ok");
