import { END_OF_DAY, formatDmy, utcToZonedParts, DEFAULT_TIMEZONE } from "./schedule.ts";
import { hasAiringLeft, lastAiring, scheduleEdges, upcomingDays } from "./schedule-airing.ts";
import { toStoredSchedule, validateDraftNow, type ScheduleDraft } from "./schedule-preset.ts";
import { scheduleText } from "./program-text.ts";
import { canPlayYouTubeLive } from "../channels/player-capabilities.ts";
import type { ChannelListItem } from "../channels/types/index.ts";
import type { EligibilityCheck } from "./publish-eligibility.ts";
import type { PublicationSchedule } from "./types/index.ts";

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

export type PublishStepText = { title: string; detail: string };

/** The three things that happen after Publish, in order. */
export function afterPublishSteps(
  schedule: PublicationSchedule,
  program: { targetLabel: string; isMuted: boolean | null },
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
      ? { title: "ส่ง Program ให้จอ", detail: 'Program ขึ้นสถานะ "Live"' }
      : { title: "ตั้งเวลาไว้ให้จอ", detail: 'Program ขึ้นสถานะ "Scheduled"' },
    {
      title: next.isNow ? "เริ่มเล่นทันที" : `${next.date} ${next.time} เริ่มเล่น`,
      detail: isRepeating ? `${where} · ${title} ${hours}` : where,
    },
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

export function cannotPlayReason(names: readonly string[]): string {
  const more = names.length > NAMES_SHOWN ? ` และอีก ${names.length - NAMES_SHOWN} จอ` : "";
  return `${names.slice(0, NAMES_SHOWN).join(", ")}${more} เล่น YouTube live ไม่ได้ ต้องอัปเดต player ก่อน หรือเลือกจออื่น`;
}

export type PublishBlocker = { reason: string; fix: { step: 1 | 2 | 3; label: string } };

/** The first thing that stops Publish, in the order an operator fixes it, with the step that fixes it. */
export function publishBlocker(params: {
  checks: readonly EligibilityCheck[];
  /** Messages of the Prepare Content step (name, type). */
  basicInfoErrors: readonly string[];
  /** Names of the Channels that cannot play this Program's YouTube live. */
  cannotPlay: readonly string[];
  schedule: ScheduleDraft;
  now?: Date;
}): PublishBlocker | null {
  const { checks, basicInfoErrors, cannotPlay, schedule, now } = params;
  const statusOf = (id: EligibilityCheck["id"]) => checks.find((check) => check.id === id)?.status;
  const content = statusOf("content");
  if (content === "fail") return { reason: "ยังไม่ได้เลือกสื่อ", fix: { step: 1, label: "ไปเลือกสื่อ" } };
  if (content === "unknown") return { reason: "ไม่พบสื่อที่เลือกไว้ อาจถูกลบไปแล้ว", fix: { step: 1, label: "ไปเลือกสื่อ" } };
  if (basicInfoErrors.length > 0) return { reason: basicInfoErrors[0], fix: { step: 2, label: "ไปแก้ข้อมูล" } };
  if (statusOf("targets") === "fail") return { reason: "ยังไม่ได้เลือก Channel หรือ Channel Group", fix: { step: 3, label: "ไปเลือกจอ" } };
  if (cannotPlay.length > 0) return { reason: cannotPlayReason(cannotPlay), fix: { step: 3, label: "ไปเลือกจอ" } };
  if (statusOf("schedule") !== "fail") return null;
  const stored = toStoredSchedule(schedule);
  const isPast = stored !== null && !hasAiringLeft(stored, now);
  return {
    reason: isPast ? "เวลาที่ตั้งไว้ผ่านไปแล้ว" : (Object.values(validateDraftNow(schedule))[0] ?? "เวลาที่ตั้งไว้ยังใช้ไม่ได้"),
    fix: { step: 3, label: "ไปแก้เวลา" },
  };
}
