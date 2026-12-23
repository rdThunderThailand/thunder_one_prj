import { END_OF_DAY, formatDmy, utcToZonedParts, DEFAULT_TIMEZONE } from "./schedule.ts";
import { hasAiringLeft, lastAiring, scheduleEdges, upcomingDays } from "./schedule-airing.ts";
import { toStoredSchedule, validateDraftNow, type ScheduleDraft } from "./schedule-preset.ts";
import { LOSES_FIX, shortNames } from "./overlap-outcome.ts";
import type { LostScreens } from "./overlap-reading.ts";
import { scheduleText } from "./program-text.ts";
import type { ContentEnd } from "./content-end.ts";
import { canPlayYouTubeLive } from "../channels/player-capabilities.ts";
import type { ChannelListItem } from "../channels/types/index.ts";
import type { EligibilityCheck } from "./publish-eligibility.ts";
import type { PublicationSchedule } from "./types/index.ts";
import type { Tr } from "./delivery-copy.ts";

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
  /** The Channels where a more important Program runs at the same time; null when none. */
  lost: LostScreens | null;
};

export type PublishFix = { step: 1 | 2 | 3; label: string };
export type PublishCaution = { title: string; detail: string; fix?: PublishFix };

/** Publish is allowed, but not every screen plays as scheduled; null when they all do. Screens offline before a
 *  later start only get a note in `startStep`: they may be back by then. */
export function publishCaution(next: NextAiring | null, { total, offline, lost }: ScreenReach, contentEnd?: ContentEnd | null): PublishCaution | null {
  if (contentEnd?.isBeforeStart) {
    return {
      title: "เผยแพร่ได้ แต่จะไม่มีสื่อให้เล่น",
      detail: `สื่อทุกชิ้นจะถูกนำออก ${contentEnd.at} ก่อน Program เริ่มเล่น ให้เริ่มเร็วขึ้น หรือแก้เวลานำออกใน Playlist`,
      fix: { step: 3, label: "ไปแก้เวลา" },
    };
  }
  const isOfflineNow = next?.isNow === true && offline.length > 0;
  if (lost) {
    const offlineNote = isOfflineNow ? ` และมี ${offline.length} จอออฟไลน์อยู่` : "";
    return { ...lostCaution(lost, total, offlineNote), fix: { step: 3, label: "ไปแก้เวลา" } };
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

function lostCaution(lost: LostScreens, total: number, offlineNote: string): Pick<PublishCaution, "title" | "detail"> {
  const by = `${shortNames(lost.by, "Program")} ความสำคัญสูงกว่า`;
  const end = `${LOSES_FIX}${offlineNote}`;
  const when = lost.hours && !lost.isAll ? ` ${lost.hours}` : "ช่วงที่เวลาทับกัน";
  if (lost.screens.length < total) {
    return {
      title: `เผยแพร่ได้ แต่ ${lost.screens.length} จาก ${total} จอจะไม่ได้เล่น${when}`,
      detail: `${by}บน ${shortNames(lost.screens, "จอ")} ${end}`,
    };
  }
  if (lost.isAll) return { title: "เผยแพร่ได้ แต่ Program นี้จะไม่ได้เล่นเลย", detail: `${by} และเล่นเต็มช่วงเวลาที่ตั้งไว้ ${end}` };
  if (lost.hours) return { title: `เผยแพร่ได้ แต่ ${lost.hours} จะไม่ได้เล่น`, detail: `${by}ในช่วงนั้น เวลาอื่นเล่นตามปกติ ${end}` };
  return { title: `เผยแพร่ได้ แต่จะไม่ได้เล่น${when}`, detail: `${by} ${end}` };
}

export type PublishStepText = { title: string; detail: string; notes?: string[] };

function startStep(next: NextAiring, where: string, { total, offline, lost }: ScreenReach): PublishStepText {
  const instead = lost && `${shortNames(lost.screens, "จอ")} เล่น ${shortNames(lost.by, "Program")} แทน`;
  if (lost && instead && next.isNow && lost.isNow && lost.screens.length >= total) return { title: "ช่วงที่เวลาทับกัน ยังไม่เล่น", detail: instead };

  const exception = instead ? [`ยกเว้น${lost.hours && !lost.isAll ? ` ${lost.hours}` : "ช่วงที่เวลาทับกัน"} ${instead}`] : [];
  if (!next.isNow) {
    const offlineNote = offline.length > 0 ? [`ตอนนี้ออฟไลน์อยู่: ${shortNames(offline, "จอ")} ถ้าถึงเวลาแล้วยังไม่กลับมา จะเริ่มเล่นเมื่อออนไลน์`] : [];
    return { title: `${next.date} ${next.time} เริ่มเล่น`, detail: where, notes: [...offlineNote, ...exception] };
  }
  if (offline.length === 0) return { title: "เริ่มเล่นทันที", detail: where, notes: exception };
  if (offline.length >= total) return { title: "เริ่มเล่นเมื่อจอกลับมาออนไลน์", detail: where, notes: exception };
  return {
    title: `เริ่มเล่นทันที ${total - offline.length} จาก ${total} จอ`,
    detail: where,
    notes: [`รอออนไลน์: ${shortNames(offline, "จอ")}`, ...exception],
  };
}

function lastStep(schedule: PublicationSchedule, contentEnd?: ContentEnd | null): PublishStepText {
  if (contentEnd) return { title: `${contentEnd.at} หยุดเล่น`, detail: "สื่อทุกชิ้นถูกนำออกหมด แล้ว Program จะจบเอง" };
  const last = lastAiring(schedule);
  if (!last) return { title: "ไม่มีวันจบ", detail: "เล่นตามตารางนี้ไปจนกว่าจะหยุด Program เอง" };
  return { title: `${formatDmy(last.date)} ${last.time} หยุดเล่น`, detail: "จอกลับไปเล่น Program อื่นตามตาราง" };
}

/** The three things that happen after Publish, in order. */
export function afterPublishSteps(
  schedule: PublicationSchedule,
  program: { targetLabel: string; isMuted: boolean | null; reach: ScreenReach; contentEnd?: ContentEnd | null },
  now: Date = new Date(),
): PublishStepText[] {
  const next = nextAiring(schedule, now);
  if (!next) return [];
  const { title, hours } = scheduleText(schedule);
  const sound = program.isMuted === null ? "" : program.isMuted ? " แบบปิดเสียง" : " แบบมีเสียง";
  const where = `บน ${program.targetLabel}${sound}`;
  const isRepeating = "freq" in schedule.recurrence;
  const sent = next.isNow
    ? { title: "ส่ง Program ให้จอ", detail: 'ขึ้นสถานะ "Publishing" จนกว่าจอจะเริ่มเล่น แล้วเป็น "Live"' }
    : { title: "ตั้งเวลาไว้ให้จอ", detail: 'Program ขึ้นสถานะ "Scheduled"' };
  const { contentEnd } = program;
  if (contentEnd?.isBeforeStart) return [sent, { title: "ไม่มีสื่อให้เล่น", detail: `สื่อทุกชิ้นจะถูกนำออก ${contentEnd.at} ก่อน Program เริ่มเล่น` }];
  const { lost, total } = program.reach;
  if (lost?.isAll && lost.screens.length >= total) {
    return [
      sent,
      {
        title: !isRepeating && hours ? `${next.date} ${hours} ไม่ได้เล่น` : "ไม่ได้เล่นตามเวลาที่ตั้งไว้",
        detail: `${shortNames(lost.screens, "จอ")} เล่น ${shortNames(lost.by, "Program")} แทน`,
      },
    ];
  }
  return [
    sent,
    startStep(next, isRepeating ? `${where} · ${title} ${hours}` : where, program.reach),
    lastStep(schedule, contentEnd),
  ];
}

/** The reached Channels Core refuses when a Program plays a YouTube live (Core ADR 0020 §8): one is enough to stop
 *  the whole Program. No Player, or an older Core that sends no capabilities, refuses nothing here. */
export function cannotPlayYouTubeLive(reached: readonly ChannelListItem[]): string[] {
  return reached
    .filter((channel) => channel.player?.capabilities && !canPlayYouTubeLive(channel.player.capabilities))
    .map((channel) => channel.name);
}

/** Thai when `tr` is omitted (the wizard); the Edit page passes its own. */
export function cannotPlayReason(names: readonly string[], tr: Tr = (th) => th): string {
  const shown = names.slice(0, 3).join(", ");
  const en = names.length > 3 ? `${shown} and ${names.length - 3} more` : shown;
  return tr(
    `${shortNames(names, "จอ")} เล่น YouTube live ไม่ได้ ต้องอัปเดต player ก่อน หรือเลือกจออื่น`,
    `${en} cannot play YouTube live. Update the player first, or choose other screens.`,
  );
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
