/**
 * Runnable check for what step 5 promises before Publish:
 *
 *     node src/features/media-workspace/publications/publish-outcome.check.mts
 */
import assert from "node:assert/strict";
import { afterPublishSteps, cannotPlayReason, cannotPlayYouTubeLive, nextAiring, publishBlocker } from "./publish-outcome.ts";
import { defaultScheduleDraft } from "./schedule-preset.ts";
import type { ChannelListItem } from "../channels/types/index.ts";
import type { EligibilityCheck, EligibilityStatus } from "./publish-eligibility.ts";
import type { PublicationSchedule } from "./types/index.ts";

const TZ = "Asia/Bangkok"; // UTC+7, no DST
const at = (ymd: string, time: string) => new Date(`${ymd}T${time}:00+07:00`);
const once: PublicationSchedule = { starts_at: at("2026-12-16", "10:00").toISOString(), ends_at: at("2026-12-16", "10:10").toISOString(), timezone: TZ, recurrence: {} };
const weekdays: PublicationSchedule = {
  starts_at: at("2026-12-14", "00:00").toISOString(),
  ends_at: null,
  timezone: TZ,
  recurrence: { freq: "weekly", days: [1, 2, 3, 4, 5], daily_start: "10:00", daily_end: "18:00" },
};

assert.deepEqual(nextAiring(once, at("2026-12-15", "17:00")), { date: "16/12/2026", time: "10:00", isNow: false });
assert.equal(nextAiring(once, at("2026-12-16", "10:05"))?.isNow, true);
assert.equal(nextAiring(once, at("2026-12-16", "10:10")), null);
// Inside today's window, before it, after it, and over a weekend (18/12 is a Friday).
assert.deepEqual(nextAiring(weekdays, at("2026-12-15", "12:00")), { date: "15/12/2026", time: "10:00", isNow: true });
assert.deepEqual(nextAiring(weekdays, at("2026-12-15", "09:00")), { date: "15/12/2026", time: "10:00", isNow: false });
assert.deepEqual(nextAiring(weekdays, at("2026-12-15", "18:00")), { date: "16/12/2026", time: "10:00", isNow: false });
assert.deepEqual(nextAiring(weekdays, at("2026-12-18", "19:00")), { date: "21/12/2026", time: "10:00", isNow: false });

const titles = (schedule: PublicationSchedule, now: Date) => afterPublishSteps(schedule, { targetLabel: "จอหน้าร้าน 2", isMuted: true }, now).map((step) => step.title);
assert.deepEqual(titles(once, at("2026-12-15", "17:00")), ["ตั้งเวลาไว้ให้จอ", "16/12/2026 10:00 เริ่มเล่น", "16/12/2026 10:10 หยุดเล่น"]);
assert.deepEqual(titles(weekdays, at("2026-12-15", "12:00")), ["ส่ง Program ให้จอ", "เริ่มเล่นทันที", "ไม่มีวันจบ"]);
assert.equal(afterPublishSteps(once, { targetLabel: "จอหน้าร้าน 2", isMuted: true }, at("2026-12-15", "17:00"))[1].detail, "บน จอหน้าร้าน 2 แบบปิดเสียง");
assert.equal(afterPublishSteps(weekdays, { targetLabel: "3 Channel", isMuted: null }, at("2026-12-15", "09:00"))[1].detail, "บน 3 Channel · ทุกวันจันทร์ – ศุกร์ 10:00 – 18:00");

const checks = (patch: Partial<Record<EligibilityCheck["id"], EligibilityStatus>> = {}): EligibilityCheck[] =>
  (["content", "targets", "schedule", "policy", "conflicts"] as const).map((id) => ({ id, status: patch[id] ?? "pass" }));
const schedule = defaultScheduleDraft("2026-12-16");
const now = at("2026-12-15", "12:00");
const blocker = (patch: Parameters<typeof checks>[0], basicInfoErrors: string[] = [], draft = schedule) =>
  publishBlocker({ checks: checks(patch), basicInfoErrors, cannotPlay: [], schedule: draft, now });
assert.equal(blocker({}), null);

// One Channel whose Player has not reported web_v1 stops the whole Program (Core ADR 0020 §8).
const channel = (name: string, player: { capabilities?: Record<string, unknown> } | null) => ({ name, player }) as ChannelListItem;
assert.deepEqual(
  cannotPlayYouTubeLive([
    channel("new", { capabilities: { web_v1: true } }),
    channel("old", { capabilities: {} }),
    channel("off", { capabilities: { web_v1: false } }),
    channel("older Core", {}),
    channel("no Player", null),
  ]),
  ["old", "off"],
);
assert.ok(cannotPlayReason(["a", "b", "c", "d", "e"]).startsWith("a, b, c และอีก 2 จอ เล่น YouTube live ไม่ได้"));
const oldPlayer = publishBlocker({ checks: checks({}), basicInfoErrors: [], cannotPlay: ["old"], schedule: defaultScheduleDraft() });
assert.deepEqual([oldPlayer?.fix.step, oldPlayer?.reason], [3, cannotPlayReason(["old"])]);
assert.equal(blocker({ conflicts: "fail", policy: "unknown" }), null); // an overlap never blocks (ADR 0068)
assert.equal(blocker({ content: "fail", targets: "fail" })?.fix.step, 1);
assert.deepEqual(blocker({}, ["กรุณากรอกชื่อ Program"]), { reason: "กรุณากรอกชื่อ Program", fix: { step: 2, label: "ไปแก้ข้อมูล" } });
assert.deepEqual(blocker({ targets: "fail" }), { reason: "ยังไม่ได้เลือก Channel หรือ Channel Group", fix: { step: 3, label: "ไปเลือกจอ" } });
const past = { ...schedule, mode: "one-time" as const, startDate: "2026-12-01", allDay: true };
assert.deepEqual(blocker({ schedule: "fail" }, [], past), { reason: "เวลาที่ตั้งไว้ผ่านไปแล้ว", fix: { step: 3, label: "ไปแก้เวลา" } });

console.log("publish-outcome.check OK");
