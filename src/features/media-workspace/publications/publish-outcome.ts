import { END_OF_DAY, formatDmy, utcToZonedParts, DEFAULT_TIMEZONE } from "./schedule.ts";
import { hasAiringLeft, lastAiring, scheduleEdges, upcomingDays } from "./schedule-airing.ts";
import { toStoredSchedule, validateDraftNow, type ScheduleDraft } from "./schedule-preset.ts";
import { overlapKind } from "./overlap-outcome.ts";
import { scheduleText } from "./program-text.ts";
import { canPlayYouTubeLive } from "../channels/player-capabilities.ts";
import type { ChannelListItem } from "../channels/types/index.ts";
import type { EligibilityCheck } from "./publish-eligibility.ts";
import type { PublicationSchedule, ScheduleConflict } from "./types/index.ts";

// What step 5 says before the click: when the screens start and stop, or why Publish is refused.

/** "16/12/2026 10:00", and whether the screens are already inside an airing window. */
export type NextAiring = { date: string; time: string; isNow: boolean };

/** The window the screens play first once published at `now`; null when none is left. */
export function nextAiring(schedule: PublicationSchedule, now: Date = new Date()): NextAiring | null {
  if (!hasAiringLeft(schedule, now)) return null;
  const { startDate, startTime } = scheduleEdges(schedule);
  const rule = schedule.recurrence;
  if (!("freq" in rule)) return { date: formatDmy(startDate), time: startTime, isNow: Date.parse(schedule.starts_at) <= now.getTime() };

  const { date: today, time: nowTime } = utcToZonedParts(now.toISOString(), schedule.timezone || DEFAULT_TIMEZONE);
  const isOver = (day: string) => day === today && rule.daily_end !== END_OF_DAY && rule.daily_end <= nowTime;
  const day = upcomingDays(schedule, startDate > today ? startDate : today, 2).find((candidate) => !isOver(candidate));
  return day ? { date: formatDmy(day), time: rule.daily_start, isNow: day === today && rule.daily_start <= nowTime } : null;
}

/** What step 5 knows about the picked screens. `total` 0 = the Channels are not known, so nothing is claimed. */
export type ScreenReach = {
  total: number;
  /** Names of the offline Channels; they start by themselves once back online. */
  offline: readonly string[];
  /** Names of the Channels where a more important Program runs at the same time, and of those Programs. */
  outranked: readonly string[];
  outrankedBy: readonly string[];
};

/** The Channels and Programs of the overlaps this Program loses. A Core without `device_ids` counts for every Channel. */
export function outrankedReach(reached: readonly ChannelListItem[], conflicts: readonly ScheduleConflict[]): Pick<ScreenReach, "outranked" | "outrankedBy"> {
  const lost = conflicts.filter((conflict) => overlapKind(conflict) === "loses");
  const isLost = (channel: ChannelListItem) =>
    lost.some(({ device_ids }) => !device_ids || (!!channel.player && device_ids.includes(channel.player.id)));
  const outranked = reached.filter(isLost).map((channel) => channel.name);
  return { outranked, outrankedBy: outranked.length > 0 ? lost.map((conflict) => conflict.name) : [] };
}

export type PublishFix = { step: 1 | 2 | 3; label: string };
export type PublishCaution = { title: string; detail: string; fix?: PublishFix };

/** Publish is allowed, but not every screen plays as scheduled; null when they all do. Screens offline before a
 *  later start are left to step 4: they may be back by then. */
export function publishCaution(next: NextAiring | null, { total, offline, outranked, outrankedBy }: ScreenReach): PublishCaution | null {
  const isOfflineNow = next?.isNow === true && offline.length > 0;
  if (outrankedBy.length > 0) {
    const isPartial = outranked.length < total;
    const offlineNote = isOfflineNow ? ` และมี ${offline.length} จอออฟไลน์อยู่` : "";
    return {
      title: isPartial
        ? `เผยแพร่ได้ แต่ ${outranked.length} จาก ${total} จอจะไม่ได้เล่นช่วงที่เวลาทับกัน`
        : "เผยแพร่ได้ แต่จะไม่ได้เล่นช่วงที่เวลาทับกัน",
      detail: `${shortNames(outrankedBy, "Program")} ความสำคัญสูงกว่า${isPartial ? `บน ${shortNames(outranked, "จอ")}` : ""} ถ้าอยากให้ Program นี้ได้เล่น ให้เปลี่ยนเวลาหรือเพิ่มความสำคัญ${offlineNote}`,
      fix: { step: 3, label: "ไปแก้เวลา" },
    };
  }
  if (!isOfflineNow) return null;
  if (offline.length >= total) {
    return { title: "เผยแพร่ได้ แต่จอออฟไลน์อยู่", detail: `${shortNames(offline, "จอ")} จะเริ่มเล่นเมื่อกลับมาออนไลน์ ไม่ต้องเผยแพร่ใหม่` };
  }
  return {
    title: `เผยแพร่ได้ เริ่มเล่นทันที ${total - offline.length} จาก ${total} จอ`,
    detail: `อีก ${offline.length} จอออฟไลน์อยู่ จะเริ่มเล่นเมื่อกลับมาออนไลน์ ไม่ต้องเผยแพร่ใหม่`,
  };
}

export type PublishStepText = { title: string; detail: string; notes?: string[] };

function startStep(next: NextAiring, where: string, { total, offline, outranked, outrankedBy }: ScreenReach): PublishStepText {
  const instead = outrankedBy.length > 0 ? `${shortNames(outranked, "จอ")} เล่น ${shortNames(outrankedBy, "Program")} แทน` : null;
  if (next.isNow && instead && outranked.length >= total) return { title: "ช่วงที่เวลาทับกัน ยังไม่เล่น", detail: instead };

  const exception = instead ? [`ยกเว้นช่วงที่เวลาทับกัน ${instead}`] : [];
  if (!next.isNow) return { title: `${next.date} ${next.time} เริ่มเล่น`, detail: where, notes: exception };
  if (offline.length === 0) return { title: "เริ่มเล่นทันที", detail: where, notes: exception };
  if (offline.length >= total) return { title: "เริ่มเล่นเมื่อจอกลับมาออนไลน์", detail: where, notes: exception };
  return {
    title: `เริ่มเล่นทันที ${total - offline.length} จาก ${total} จอ`,
    detail: where,
    notes: [`รอออนไลน์: ${shortNames(offline, "จอ")}`, ...exception],
  };
}

/** The three things that happen after Publish, in order. */
export function afterPublishSteps(
  schedule: PublicationSchedule,
  program: { targetLabel: string; isMuted: boolean | null; reach: ScreenReach },
  now: Date = new Date(),
): PublishStepText[] {
  const next = nextAiring(schedule, now);
  if (!next) return [];
  const last = lastAiring(schedule);
  const { title, hours } = scheduleText(schedule);
  const sound = program.isMuted === null ? "" : program.isMuted ? " แบบปิดเสียง" : " แบบมีเสียง";
  const where = `บน ${program.targetLabel}${sound}`;
  const isRepeating = "freq" in schedule.recurrence;
  return [
    next.isNow
      ? { title: "ส่ง Program ให้จอ", detail: 'ขึ้นสถานะ "Publishing" จนกว่าจอจะเริ่มเล่น แล้วเป็น "Live"' }
      : { title: "ตั้งเวลาไว้ให้จอ", detail: 'Program ขึ้นสถานะ "Scheduled"' },
    startStep(next, isRepeating ? `${where} · ${title} ${hours}` : where, program.reach),
    last
      ? { title: `${formatDmy(last.date)} ${last.time} หยุดเล่น`, detail: "จอกลับไปเล่น Program อื่นตามตาราง" }
      : { title: "ไม่มีวันจบ", detail: "เล่นตามตารางนี้ไปจนกว่าจะหยุด Program เอง" },
  ];
}

/** The reached Channels Core refuses when a Program plays a YouTube live (Core ADR 0020 §8): one is enough to stop
 *  the whole Program. No Player, or an older Core that sends no capabilities, refuses nothing here. */
export function cannotPlayYouTubeLive(reached: readonly ChannelListItem[]): string[] {
  return reached
    .filter((channel) => channel.player?.capabilities && !canPlayYouTubeLive(channel.player.capabilities))
    .map((channel) => channel.name);
}

const NAMES_SHOWN = 3;

function shortNames(names: readonly string[], unit: string): string {
  const more = names.length > NAMES_SHOWN ? ` และอีก ${names.length - NAMES_SHOWN} ${unit}` : "";
  return `${names.slice(0, NAMES_SHOWN).join(", ")}${more}`;
}

export function cannotPlayReason(names: readonly string[]): string {
  return `${shortNames(names, "จอ")} เล่น YouTube live ไม่ได้ ต้องอัปเดต player ก่อน หรือเลือกจออื่น`;
}

export function emptyGroupReason(names: readonly string[]): string {
  return `Group ${shortNames(names, "Group")} ยังไม่มีจอ`;
}

export type PublishBlocker = { reason: string; fix: PublishFix };

/** The first thing that stops Publish, in the order an operator fixes it, with the step that fixes it. */
export function publishBlocker(params: {
  checks: readonly EligibilityCheck[];
  /** Messages of the Prepare Content step (name, type). */
  basicInfoErrors: readonly string[];
  /** Names of the Channels that cannot play this Program's YouTube live. */
  cannotPlay: readonly string[];
  /** Names of the picked Groups when no screen is reached at all. */
  emptyGroups: readonly string[];
  schedule: ScheduleDraft;
  now?: Date;
}): PublishBlocker | null {
  const { checks, basicInfoErrors, cannotPlay, emptyGroups, schedule, now } = params;
  const statusOf = (id: EligibilityCheck["id"]) => checks.find((check) => check.id === id)?.status;
  const content = statusOf("content");
  if (content === "fail") return { reason: "ยังไม่ได้เลือกสื่อ", fix: { step: 1, label: "ไปเลือกสื่อ" } };
  if (content === "unknown") return { reason: "ไม่พบสื่อที่เลือกไว้ อาจถูกลบไปแล้ว", fix: { step: 1, label: "ไปเลือกสื่อ" } };
  if (basicInfoErrors.length > 0) return { reason: basicInfoErrors[0], fix: { step: 2, label: "ไปแก้ข้อมูล" } };
  if (statusOf("targets") === "fail") return { reason: "ยังไม่ได้เลือก Channel หรือ Channel Group", fix: { step: 3, label: "ไปเลือกจอ" } };
  if (emptyGroups.length > 0) {
    return { reason: `${emptyGroupReason(emptyGroups)} เพิ่มจอเข้า Group ก่อน หรือเลือกจออื่น`, fix: { step: 3, label: "ไปเลือกจอ" } };
  }
  if (cannotPlay.length > 0) return { reason: cannotPlayReason(cannotPlay), fix: { step: 3, label: "ไปเลือกจอ" } };
  if (statusOf("schedule") !== "fail") return null;
  const stored = toStoredSchedule(schedule);
  const isPast = stored !== null && !hasAiringLeft(stored, now);
  return {
    reason: isPast ? "เวลาที่ตั้งไว้ผ่านไปแล้ว" : (Object.values(validateDraftNow(schedule))[0] ?? "เวลาที่ตั้งไว้ยังใช้ไม่ได้"),
    fix: { step: 3, label: "ไปแก้เวลา" },
  };
}
