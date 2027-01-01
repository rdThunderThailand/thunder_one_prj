import assert from "node:assert/strict";
import type { ChannelListItem } from "../channels/types/index.ts";
import {
  reachesSyncGroup,
  runSyncPhaseCheck,
  syncPhaseLines,
  syncPhaseMismatches,
  syncPhaseOtherDeviceIds,
  syncPhaseView,
  syncSplitNeutralLine,
  type SyncPhaseSelf,
} from "./sync-phase.ts";
import type { PublicationSchedule, Recurrence, ScheduleConflict } from "./types/index.ts";

type GroupRef = { id: string; name: string; playback_mode: "synchronized" | "independent" };
const G: GroupRef = { id: "G", name: "SRC Main Pylon", playback_mode: "synchronized" };
const channel = (id: string, name: string, groups: GroupRef[], deviceId: string | null) =>
  ({ id, name, lifecycle: "active", groups, player: deviceId ? { id: deviceId } : null }) as never as ChannelListItem;

const channels = [channel("c1", "จอ1", [G], "d1"), channel("c2", "จอ2", [G], "d2"), channel("c3", "จอ3", [G], "d3")];

const weekly = (start: string): Recurrence => ({ freq: "weekly", days: [0, 1, 2, 3, 4, 5, 6], daily_start: start, daily_end: "18:00" });
const schedule = (start: string, timezone = "Asia/Bangkok", recurrence: Recurrence = weekly(start)): PublicationSchedule => ({
  starts_at: "2026-12-10T01:00:00Z",
  ends_at: null,
  timezone,
  recurrence,
});
const self = (over: Partial<SyncPhaseSelf> = {}): SyncPhaseSelf => ({
  publicationId: "self",
  channels,
  selection: { channelIds: ["c3"], groupIds: [] },
  schedule: schedule("08:00"),
  endsAt: null,
  priority: "normal",
  isLayout: false,
  ...over,
});
const row = (over: Partial<ScheduleConflict> = {}): ScheduleConflict => ({
  publication_id: "A",
  name: "Promo A",
  status: "active",
  starts_at: "2026-12-10T01:00:00Z",
  ends_at: null,
  screens: [],
  priority: "normal",
  would_suppress: false,
  would_be_suppressed: false,
  blocks: false,
  zones: [{ loop_duration_ms: 45000 }],
  recurrence: weekly("08:00"),
  timezone: "Asia/Bangkok",
  device_ids: ["d1", "d2"],
  ...over,
});
const lines = (s: SyncPhaseSelf, own: readonly number[] | null, rows: ScheduleConflict[]) =>
  syncPhaseLines(syncPhaseMismatches(s, own, rows));

// 1. Different length.
assert.deepEqual(lines(self(), [30], [row()]), [
  "Program นี้ยาว 30 วิ แต่ จอ1, จอ2 ในกลุ่มซิงค์ SRC Main Pylon เล่น Promo A ยาว 45 วิ ในช่วงเดียวกัน จอจะเล่นไม่ตรงจังหวะ",
]);

// 2. Whole loops apart: no mismatch. Otherwise the start shows.
assert.deepEqual(lines(self({ schedule: schedule("09:00") }), [60], [row({ zones: [{ loop_duration_ms: 60000 }] })]), []);
// 09:01, not 09:00: 45 s divides a whole hour, so one hour apart would be whole loops.
const startOnly = lines(self({ schedule: schedule("09:01") }), [45], [row()]);
assert.equal(startOnly.length, 1);
assert.ok(startOnly[0].includes("เริ่ม 09:01") && startOnly[0].includes("ที่เริ่ม 08:00"));
assert.ok(!startOnly[0].includes("ยาว"));
// "08:00:00" and "08:00" are the same start.
assert.deepEqual(lines(self(), [45], [row({ recurrence: weekly("08:00:00") })]), []);

// 3. Timezones differ.
const tz = lines(self(), [45], [row({ timezone: "Asia/Tokyo" })]);
assert.ok(tz[0].includes("เริ่ม 08:00 (Asia/Bangkok)") && tz[0].includes("ที่เริ่ม 08:00 (Asia/Tokyo)"));

// 4. Continuous on either side.
const contRec: Recurrence = {};
assert.ok(lines(self(), [45], [row({ recurrence: contRec })])[0].includes("ที่ตั้งเวลาแบบ Continuous"));
assert.ok(lines(self({ schedule: schedule("08:00", "Asia/Bangkok", contRec) }), [45], [row()])[0].startsWith("Program นี้ตั้งเวลาแบบ Continuous แต่"));

// 5. Lose, keep, whole-Group pick.
const onAll = ["d1", "d2", "d3"];
assert.deepEqual(lines(self(), [30], [row({ device_ids: onAll, would_be_suppressed: true })]), []);
const kept = lines(self(), [30], [row({ device_ids: onAll, would_suppress: true })]);
assert.ok(kept[0].includes("จอ1, จอ2 ในกลุ่มซิงค์") && !kept[0].includes("จอ3"));
const whole = lines(
  self({ selection: { channelIds: [], groupIds: ["G"] } }),
  [30],
  [row({ publication_id: "B", name: "B", device_ids: ["d3"], would_be_suppressed: true })],
);
assert.ok(whole[0].includes("แต่ จอ3 ในกลุ่มซิงค์"));

// 6. Layout at equal priority: the shared Channel is kept, A still plays on the others.
const layout = lines(self({ isLayout: true }), [30], [row({ device_ids: onAll, blocks: true })]);
assert.ok(layout[0].includes("จอ1, จอ2 ในกลุ่มซิงค์"));

// 7. Equal, flat on both sides, sharing d3: the two merge there, so d2 alone drifts, even at equal lengths (QA TC 7, 10).
const turns = "จอ3 ในกลุ่มซิงค์ SRC Main Pylon เล่น Program นี้สลับกับ Promo A แต่ จอ2 ไม่ได้สลับด้วย จอจะเล่นไม่ตรงจังหวะ";
assert.deepEqual(lines(self(), [30], [row({ device_ids: ["d2", "d3"] })]), [turns]);
assert.deepEqual(lines(self(), [45], [row({ device_ids: ["d2", "d3"] })]), [turns]);
const everyone = self({ selection: { channelIds: [], groupIds: ["G"] } });
assert.ok(lines(everyone, null, [row({ device_ids: ["d3"] })])[0].includes("แต่ จอ1, จอ2 ไม่ได้สลับด้วย"));
// Both on the same members: every screen takes the same turns. An overlap that never shows takes none.
assert.deepEqual(lines(everyone, [30], [row({ device_ids: onAll })]), []);
assert.deepEqual(syncPhaseMismatches(self(), [30], [row({ device_ids: ["d2", "d3"] })], new Set(["A"])), []);

// 8. A 0 s Zone is dropped on both sides.
assert.deepEqual(lines(self(), [45, 0], [row({ zones: [{ loop_duration_ms: 45000 }, { loop_duration_ms: 0 }] })]), []);

// 9. Unknown own length: no length compare, start still compared.
assert.deepEqual(lines(self(), null, [row()]), []);
const unknownLate = lines(self({ schedule: schedule("09:30") }), null, [row()]);
assert.equal(unknownLate.length, 1);
assert.ok(!unknownLate[0].includes("ยาว"));

// 10. Own Zones unequal: same as unknown (Part 1 warns about it).
assert.deepEqual(lines(self(), [30, 20], [row()]), []);

// 11. After 3 lines: "and N more".
const five = ["A", "B", "C", "D", "E"].map((id) => row({ publication_id: id, name: id }));
const many = lines(self(), [30], five);
assert.equal(many.length, 4);
assert.equal(many[3], "และอีก 2 Program");

// 12. A row without the new fields: nothing at all.
const old = row() as Partial<ScheduleConflict>;
delete old.zones;
assert.deepEqual(lines(self(), [30], [old as ScheduleConflict, row({ publication_id: "B", name: "B" })]), []);

// 13. runSyncPhaseCheck.
assert.deepEqual(syncPhaseOtherDeviceIds(channels, { channelIds: ["c3"], groupIds: [] }), ["d1", "d2"]);
assert.deepEqual(syncPhaseOtherDeviceIds(channels, { channelIds: [], groupIds: ["G"] }), []);
const calls: string[][] = [];
const fake = async (payload: { device_ids: string[] }) => {
  calls.push(payload.device_ids);
  return payload.device_ids.includes("d1") ? [row()] : [];
};
const merged = await runSyncPhaseCheck(self(), [row({ device_ids: ["d3"] })], fake as never);
assert.deepEqual(calls, [["d1", "d2"]]);
assert.deepEqual(merged.map((r) => [r.publication_id, r.device_ids]), [["A", ["d3", "d1", "d2"]]]);
calls.length = 0;
await runSyncPhaseCheck(self(), null, fake as never);
assert.deepEqual(calls, [["d3"], ["d1", "d2"]]);
// The Schedule has no end, but the content runs out: Core is asked up to that time.
const ends: (string | null)[] = [];
await runSyncPhaseCheck(self({ endsAt: "2026-12-10T04:30:00Z" }), null, (async (payload: { ends_at: string | null }) => (ends.push(payload.ends_at), [])) as never);
assert.deepEqual(ends, ["2026-12-10T04:30:00Z", "2026-12-10T04:30:00Z"]);
await assert.rejects(runSyncPhaseCheck(self(), [], (async () => Promise.reject(new Error("x"))) as never));
calls.length = 0;
const indep = channels.map((c) => ({ ...c, groups: [{ ...G, playback_mode: "independent" }] }) as ChannelListItem);
assert.deepEqual(await runSyncPhaseCheck(self({ channels: indep }), null, fake as never), []);
assert.deepEqual(calls, []);

// 14. Editor neutral line.
assert.equal(
  syncSplitNeutralLine("Promo A", ["SRC Main Pylon"]),
  "Promo A อยู่ในกลุ่มซิงค์ SRC Main Pylon แค่บางจอ — ถ้าความยาวเปลี่ยน จอในกลุ่มนี้อาจเล่นไม่ตรงจังหวะ",
);

// 15. What a surface shows while waiting.
const done = { status: "done" as const, self: self(), rows: [row()] };
assert.equal(syncPhaseView({ status: "checking" }, [30]), "checking");
assert.equal(syncPhaseView({ status: "failed" }, [30]), "failed");
assert.deepEqual(syncPhaseView({ status: "idle" }, [30]), []);
assert.equal(syncPhaseView(done, undefined), "checking");
assert.equal((syncPhaseView(done, [30]) as string[]).length, 1);
assert.deepEqual(syncPhaseView({ ...done, rows: [] }, undefined), []);
assert.equal(reachesSyncGroup(channels, { channelIds: ["c3"], groupIds: [] }), true);
assert.equal(reachesSyncGroup(indep, { channelIds: ["c3"], groupIds: [] }), false);

// 16. The same line in English; Thai stays the default.
assert.deepEqual(syncPhaseView(done, [30], undefined, (_th, en) => en), [
  "This Program (30 s) airs at the same time as Promo A (45 s) on จอ1, จอ2 in sync Group SRC Main Pylon. The screens will play out of step.",
]);

console.log("sync-phase.check OK");
