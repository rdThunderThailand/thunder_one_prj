/**
 * Runnable check for what step 5 promises before Publish:
 *
 *     node src/features/media-workspace/publications/publish-outcome.check.mts
 */
import assert from "node:assert/strict";
import {
  afterPublishSteps,
  cannotPlayReason,
  cannotPlayYouTubeLive,
  nextAiring,
  publishBlocker,
  publishCaution,
  type ScreenReach,
} from "./publish-outcome.ts";
import { defaultScheduleDraft } from "./schedule-preset.ts";
import type { ChannelListItem } from "../channels/types/index.ts";
import type { LostScreens } from "./overlap-reading.ts";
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

const reach = (patch: Partial<ScreenReach> = {}): ScreenReach => ({ total: 3, offline: [], lost: null, ...patch });
const steps = (schedule: PublicationSchedule, now: Date, patch?: Partial<ScreenReach>) =>
  afterPublishSteps(schedule, { targetLabel: "จอหน้าร้าน 2", isMuted: true, reach: reach(patch) }, now);
const titles = (...args: Parameters<typeof steps>) => steps(...args).map((step) => step.title);
assert.deepEqual(titles(once, at("2026-12-15", "17:00")), ["ตั้งเวลาไว้ให้จอ", "16/12/2026 10:00 เริ่มเล่น", "16/12/2026 10:10 หยุดเล่น"]);
assert.deepEqual(titles(weekdays, at("2026-12-15", "12:00")), ["ส่ง Program ให้จอ", "เริ่มเล่นทันที", "ไม่มีวันจบ"]);
assert.equal(afterPublishSteps(once, { targetLabel: "จอหน้าร้าน 2", isMuted: true, reach: reach() }, at("2026-12-15", "17:00"))[1].detail, "บน จอหน้าร้าน 2 แบบปิดเสียง");
assert.equal(afterPublishSteps(weekdays, { targetLabel: "3 Channel", isMuted: null, reach: reach() }, at("2026-12-15", "09:00"))[1].detail, "บน 3 Channel · ทุกวันจันทร์ – ศุกร์ 10:00 – 18:00");

// Step 5 says "starts now" only for the screens that do (QA 2026-12-16, cases 2, 3, 4, 7).
const open = at("2026-12-15", "12:00");
const before = at("2026-12-15", "09:00");
const caution = (now: Date, patch: Partial<ScreenReach> = {}) => publishCaution(nextAiring(weekdays, now), reach(patch));
assert.equal(caution(open), null);
assert.equal(caution(open, { offline: ["a", "b"] })?.title, "เผยแพร่ได้ เริ่มเล่นทันที 1 จาก 3 จอ");
assert.equal(titles(weekdays, open, { offline: ["a", "b"] })[1], "เริ่มเล่นทันที 1 จาก 3 จอ");
assert.equal(caution(open, { offline: ["a", "b", "c"] })?.title, "เผยแพร่ได้ แต่จอออฟไลน์อยู่");
assert.equal(titles(weekdays, open, { offline: ["a", "b", "c"] })[1], "เริ่มเล่นเมื่อจอกลับมาออนไลน์");
assert.equal(caution(before, { offline: ["a", "b", "c"] }), null); // they may be back by the start
assert.deepEqual(titles(weekdays, before, { offline: ["a"] }), titles(weekdays, before));
// Before the start the offline screens are named, but nothing warns (QA 2026-12-16, TC 2).
assert.deepEqual(steps(weekdays, before, { offline: ["a"] })[1].notes, ["ตอนนี้ออฟไลน์อยู่: a ถ้าถึงเวลาแล้วยังไม่กลับมา จะเริ่มเล่นเมื่อออนไลน์"]);
// Every item has a Remove on time: the Program stops with its content (QA 2026-12-17).
const emptied = (isBeforeStart: boolean) =>
  afterPublishSteps(weekdays, { targetLabel: "a", isMuted: null, reach: reach(), contentEnd: { at: "17/12/2026 12:01", isBeforeStart } }, open).map((step) => step.title);
assert.equal(emptied(false)[2], "17/12/2026 12:01 หยุดเล่น");
assert.deepEqual(emptied(true).slice(1), ["ไม่มีสื่อให้เล่น"]);
// Outranked on every screen wins over offline, before the start too.
const onAll: LostScreens = { screens: ["a", "b", "c"], by: ["Promo"], isAll: false, hours: null, isNow: true };
const lost = { lost: onAll };
assert.equal(caution(open, { offline: ["a"], ...lost })?.fix?.step, 3);
assert.ok(caution(open, { offline: ["a"], ...lost })?.detail.endsWith("และมี 1 จอออฟไลน์อยู่"));
assert.deepEqual(steps(weekdays, open, lost)[1], { title: "ช่วงที่เวลาทับกัน ยังไม่เล่น", detail: "a, b, c เล่น Promo แทน" });
assert.equal(caution(before, lost)?.title, "เผยแพร่ได้ แต่จะไม่ได้เล่นช่วงที่เวลาทับกัน");
assert.equal(titles(weekdays, before, lost)[1], "15/12/2026 10:00 เริ่มเล่น");
// Outranked on one screen of three: the other two still play, so nothing says the whole Program does not.
const lostOne = { lost: { ...onAll, screens: ["c"] } };
assert.equal(caution(open, lostOne)?.title, "เผยแพร่ได้ แต่ 1 จาก 3 จอจะไม่ได้เล่นช่วงที่เวลาทับกัน");
assert.ok(caution(open, lostOne)?.detail.startsWith("Promo ความสำคัญสูงกว่าบน c "));
assert.equal(titles(weekdays, open, lostOne)[1], "เริ่มเล่นทันที");
assert.deepEqual(steps(weekdays, open, { offline: ["a"], ...lostOne })[1].notes, ["รอออนไลน์: a", "ยกเว้นช่วงที่เวลาทับกัน c เล่น Promo แทน"]);

// Lost for part of the time: the hours are named, and before them the screens do play (QA 2026-12-16, TC 21).
const noon = { lost: { ...onAll, hours: "12:00 – 13:00", isNow: false } };
assert.equal(caution(open, noon)?.title, "เผยแพร่ได้ แต่ 12:00 – 13:00 จะไม่ได้เล่น");
assert.ok(caution(open, noon)?.detail.includes("ในช่วงนั้น เวลาอื่นเล่นตามปกติ"));
assert.equal(titles(weekdays, open, noon)[1], "เริ่มเล่นทันที");
assert.deepEqual(steps(weekdays, open, noon)[1].notes, ["ยกเว้น 12:00 – 13:00 a, b, c เล่น Promo แทน"]);
// Lost for all of it: no box says it starts (TC 11).
const never = { lost: { ...onAll, hours: "10:00 – 10:10", isAll: true, isNow: false } };
assert.equal(caution(open, never)?.title, "เผยแพร่ได้ แต่ Program นี้จะไม่ได้เล่นเลย");
assert.deepEqual(titles(once, at("2026-12-15", "17:00"), never), ["ตั้งเวลาไว้ให้จอ", "16/12/2026 10:00 – 10:10 ไม่ได้เล่น"]);
assert.deepEqual(titles(weekdays, open, never), ["ส่ง Program ให้จอ", "ไม่ได้เล่นตามเวลาที่ตั้งไว้"]);
// All of it, on one screen of three: the Program still plays on the others.
assert.equal(titles(once, at("2026-12-15", "17:00"), { lost: { ...never.lost, screens: ["c"] } })[1], "16/12/2026 10:00 เริ่มเล่น");

const checks = (patch: Partial<Record<EligibilityCheck["id"], EligibilityStatus>> = {}): EligibilityCheck[] =>
  (["content", "targets", "schedule", "policy", "conflicts"] as const).map((id) => ({ id, status: patch[id] ?? "pass" }));
const schedule = defaultScheduleDraft("2026-12-16");
const now = at("2026-12-15", "12:00");
const blocker = (patch: Parameters<typeof checks>[0], basicInfoErrors: string[] = [], draft = schedule) =>
  publishBlocker({ checks: checks(patch), basicInfoErrors, cannotPlay: [], emptyGroups: [], schedule: draft, now });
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
assert.ok(cannotPlayReason(["a", "b", "c", "d"], (_, en) => en).startsWith("a, b, c and 1 more cannot play YouTube live."));
const oldPlayer = publishBlocker({ checks: checks({}), basicInfoErrors: [], cannotPlay: ["old"], emptyGroups: [], schedule: defaultScheduleDraft() });
// A Group without a screen stops Publish, as Core does (QA case 5).
const noScreen = publishBlocker({ checks: checks(), basicInfoErrors: [], cannotPlay: [], emptyGroups: ["Lobby"], schedule: defaultScheduleDraft() });
assert.deepEqual([noScreen?.fix.step, noScreen?.reason], [3, "Group Lobby ยังไม่มีจอ เพิ่มจอเข้า Group ก่อน หรือเลือกจออื่น"]);
assert.deepEqual([oldPlayer?.fix.step, oldPlayer?.reason], [3, cannotPlayReason(["old"])]);
assert.equal(blocker({ conflicts: "fail", policy: "unknown" }), null); // an overlap never blocks (ADR 0068)
assert.equal(blocker({ content: "fail", targets: "fail" })?.fix.step, 1);
assert.deepEqual(blocker({}, ["กรุณากรอกชื่อ Program"]), { reason: "กรุณากรอกชื่อ Program", fix: { step: 2, label: "ไปแก้ข้อมูล" } });
assert.deepEqual(blocker({ targets: "fail" }), { reason: "ยังไม่ได้เลือก Channel หรือ Channel Group", fix: { step: 3, label: "ไปเลือกจอ" } });
const past = { ...schedule, mode: "one-time" as const, startDate: "2026-12-01", allDay: true };
assert.deepEqual(blocker({ schedule: "fail" }, [], past), { reason: "เวลาที่ตั้งไว้ผ่านไปแล้ว", fix: { step: 3, label: "ไปแก้เวลา" } });

// No media left by the start: the banner never says "พร้อมเผยแพร่", whatever the screens do.
const emptiedCaution = (isBeforeStart: boolean) => publishCaution(nextAiring(weekdays, before), reach(), { at: "17/12/2026 12:01", isBeforeStart });
assert.equal(emptiedCaution(true)?.title, "เผยแพร่ได้ แต่จะไม่มีสื่อให้เล่น");
assert.equal(emptiedCaution(false), null);

console.log("publish-outcome.check OK");
