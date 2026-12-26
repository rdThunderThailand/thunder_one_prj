import { END_OF_DAY, formatDmy, utcToZonedParts, DEFAULT_TIMEZONE } from "./schedule.ts";
import { hasAiringLeft, lastAiring, scheduleEdges, upcomingDays } from "./schedule-airing.ts";
import { toStoredSchedule, validateDraftNow, type ScheduleDraft } from "./schedule-preset.ts";
import { LOSES_FIX, shortNames } from "./overlap-outcome.ts";
import type { LostScreens } from "./overlap-reading.ts";
import { countText, scheduleText } from "./program-text.ts";
import type { ContentEnd } from "./content-end.ts";
import { canPlayYouTubeLive } from "../channels/player-capabilities.ts";
import type { ChannelListItem } from "../channels/types/index.ts";
import type { EligibilityCheck } from "./publish-eligibility.ts";
import type { PublicationSchedule } from "./types/index.ts";
import { thai, type Tr } from "./delivery-copy.ts";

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
export function publishCaution(
  next: NextAiring | null,
  { total, offline, lost }: ScreenReach,
  contentEnd?: ContentEnd | null,
  tr: Tr = thai,
): PublishCaution | null {
  const fix: PublishFix = { step: 3, label: tr("ไปแก้เวลา", "Fix the schedule") };
  if (contentEnd?.isBeforeStart) {
    return {
      title: tr("เผยแพร่ได้ แต่จะไม่มีสื่อให้เล่น", "You can publish, but there will be nothing to play"),
      detail: tr(
        `สื่อทุกชิ้นจะถูกนำออก ${contentEnd.at} ก่อน Program เริ่มเล่น ให้เริ่มเร็วขึ้น หรือแก้เวลานำออกใน Playlist`,
        `All media is removed on ${contentEnd.at}, before the Program starts. Start it earlier, or change the remove time in the Playlist.`,
      ),
      fix,
    };
  }
  const isOfflineNow = next?.isNow === true && offline.length > 0;
  if (lost) {
    const offlineNote = isOfflineNow ? tr(` และมี ${offline.length} จอออฟไลน์อยู่`, ` Offline right now: ${countText(offline.length, "screen", tr)}.`) : "";
    return { ...lostCaution(lost, total, offlineNote, tr), fix };
  }
  if (!isOfflineNow) return null;
  if (offline.length >= total) {
    const names = shortNames(offline, "จอ", tr);
    return {
      title: tr("เผยแพร่ได้ แต่จอออฟไลน์อยู่", "You can publish, but the screens are offline"),
      detail: tr(`${names} จะเริ่มเล่นเมื่อกลับมาออนไลน์ ไม่ต้องเผยแพร่ใหม่`, `${names} will start when back online. No need to publish again.`),
    };
  }
  return {
    title: tr(
      `เผยแพร่ได้ เริ่มเล่นทันที ${total - offline.length} จาก ${total} จอ`,
      `You can publish. ${total - offline.length} of ${total} screens will start right away`,
    ),
    detail: tr(
      `อีก ${offline.length} จอออฟไลน์อยู่ จะเริ่มเล่นเมื่อกลับมาออนไลน์ ไม่ต้องเผยแพร่ใหม่`,
      `The other ${offline.length} will start when back online. No need to publish again.`,
    ),
  };
}

function lostCaution(lost: LostScreens, total: number, offlineNote: string, tr: Tr): Pick<PublishCaution, "title" | "detail"> {
  const names = shortNames(lost.by, "Program", tr);
  const by = `${names} ความสำคัญสูงกว่า`;
  const end = `${tr(...LOSES_FIX)}${offlineNote}`;
  const when = lost.hours && !lost.isAll ? tr(` ${lost.hours}`, `: ${lost.hours}`) : tr("ช่วงที่เวลาทับกัน", " while the times overlap");
  if (lost.screens.length < total) {
    const screens = shortNames(lost.screens, "จอ", tr);
    return {
      title: tr(
        `เผยแพร่ได้ แต่ ${lost.screens.length} จาก ${total} จอจะไม่ได้เล่น${when}`,
        `You can publish, but ${lost.screens.length} of ${total} screens will not play it${when}`,
      ),
      detail: `${tr(`${by}บน ${screens}`, `Higher priority on ${screens}: ${names}.`)} ${end}`,
    };
  }
  if (lost.isAll) {
    return {
      title: tr("เผยแพร่ได้ แต่ Program นี้จะไม่ได้เล่นเลย", "You can publish, but this Program will not play at all"),
      detail: `${tr(`${by} และเล่นเต็มช่วงเวลาที่ตั้งไว้`, `Higher priority for all of the time you set: ${names}.`)} ${end}`,
    };
  }
  if (lost.hours) {
    return {
      title: tr(`เผยแพร่ได้ แต่ ${lost.hours} จะไม่ได้เล่น`, `You can publish, but it will not play at this time: ${lost.hours}`),
      detail: `${tr(`${by}ในช่วงนั้น เวลาอื่นเล่นตามปกติ`, `Higher priority at that time: ${names}. It plays as usual at other times.`)} ${end}`,
    };
  }
  return {
    title: tr(`เผยแพร่ได้ แต่จะไม่ได้เล่น${when}`, `You can publish, but it will not play${when}`),
    detail: `${tr(by, `Higher priority: ${names}.`)} ${end}`,
  };
}

export type PublishStepText = { title: string; detail: string; notes?: string[] };

const insteadText = (lost: LostScreens, tr: Tr): string => {
  const screens = shortNames(lost.screens, "จอ", tr);
  const programs = shortNames(lost.by, "Program", tr);
  return tr(`${screens} เล่น ${programs} แทน`, `${screens} will play ${programs} instead`);
};

function startStep(next: NextAiring, where: string, { total, offline, lost }: ScreenReach, tr: Tr): PublishStepText {
  const instead = lost && insteadText(lost, tr);
  if (lost && instead && next.isNow && lost.isNow && lost.screens.length >= total) {
    return { title: tr("ช่วงที่เวลาทับกัน ยังไม่เล่น", "Does not play yet while the times overlap"), detail: instead };
  }

  const except = lost?.hours && !lost.isAll ? tr(`ยกเว้น ${lost.hours}`, `Except ${lost.hours}:`) : tr("ยกเว้นช่วงที่เวลาทับกัน", "Except while the times overlap:");
  const exception = instead ? [`${except} ${instead}`] : [];
  if (!next.isNow) {
    const names = shortNames(offline, "จอ", tr);
    const offlineNote = tr(
      `ตอนนี้ออฟไลน์อยู่: ${names} ถ้าถึงเวลาแล้วยังไม่กลับมา จะเริ่มเล่นเมื่อออนไลน์`,
      `Offline right now: ${names}. If still offline at that time, they start once back online.`,
    );
    return { title: tr(`${next.date} ${next.time} เริ่มเล่น`, `${next.date} ${next.time}: starts playing`), detail: where, notes: [...(offline.length > 0 ? [offlineNote] : []), ...exception] };
  }
  if (offline.length === 0) return { title: tr("เริ่มเล่นทันที", "Starts right away"), detail: where, notes: exception };
  if (offline.length >= total) return { title: tr("เริ่มเล่นเมื่อจอกลับมาออนไลน์", "Starts when the screens are back online"), detail: where, notes: exception };
  return {
    title: tr(`เริ่มเล่นทันที ${total - offline.length} จาก ${total} จอ`, `Starts right away on ${total - offline.length} of ${total} screens`),
    detail: where,
    notes: [`${tr("รอออนไลน์", "Waiting to be online")}: ${shortNames(offline, "จอ", tr)}`, ...exception],
  };
}

function lastStep(schedule: PublicationSchedule, contentEnd: ContentEnd | null | undefined, tr: Tr): PublishStepText {
  const stopsAt = (at: string) => tr(`${at} หยุดเล่น`, `${at}: stops playing`);
  if (contentEnd) {
    return {
      title: stopsAt(contentEnd.at),
      detail: tr("สื่อทุกชิ้นถูกนำออกหมด แล้ว Program จะจบเอง", "All media has been removed by then, so the Program ends by itself."),
    };
  }
  const last = lastAiring(schedule);
  if (!last) {
    return {
      title: tr("ไม่มีวันจบ", "No end date"),
      detail: tr("เล่นตามตารางนี้ไปจนกว่าจะหยุด Program เอง", "Plays on this schedule until you end the Program."),
    };
  }
  return {
    title: stopsAt(`${formatDmy(last.date)} ${last.time}`),
    detail: tr("จอกลับไปเล่น Program อื่นตามตาราง", "The screens go back to their other scheduled Programs."),
  };
}

/** The three things that happen after Publish, in order. */
export function afterPublishSteps(
  schedule: PublicationSchedule,
  program: { targetLabel: string; isMuted: boolean | null; reach: ScreenReach; contentEnd?: ContentEnd | null },
  now: Date = new Date(),
  tr: Tr = thai,
): PublishStepText[] {
  const next = nextAiring(schedule, now);
  if (!next) return [];
  const { title, hours } = scheduleText(schedule, null, tr);
  const sound = program.isMuted === null ? "" : program.isMuted ? tr(" แบบปิดเสียง", ", sound off") : tr(" แบบมีเสียง", ", sound on");
  const where = `${tr("บน", "On")} ${program.targetLabel}${sound}`;
  const isRepeating = "freq" in schedule.recurrence;
  const sent = next.isNow
    ? {
        title: tr("ส่ง Program ให้จอ", "The Program is sent to the screens"),
        detail: tr('ขึ้นสถานะ "Publishing" จนกว่าจอจะเริ่มเล่น แล้วเป็น "Live"', 'Its status is "Publishing" until the screens start playing, then "Live".'),
      }
    : { title: tr("ตั้งเวลาไว้ให้จอ", "The Program is scheduled on the screens"), detail: tr('Program ขึ้นสถานะ "Scheduled"', 'Its status is "Scheduled".') };
  const { contentEnd } = program;
  if (contentEnd?.isBeforeStart) {
    return [
      sent,
      {
        title: tr("ไม่มีสื่อให้เล่น", "Nothing to play"),
        detail: tr(`สื่อทุกชิ้นจะถูกนำออก ${contentEnd.at} ก่อน Program เริ่มเล่น`, `All media is removed on ${contentEnd.at}, before the Program starts.`),
      },
    ];
  }
  const { lost, total } = program.reach;
  if (lost?.isAll && lost.screens.length >= total) {
    return [
      sent,
      {
        title:
          !isRepeating && hours
            ? tr(`${next.date} ${hours} ไม่ได้เล่น`, `${next.date} ${hours}: does not play`)
            : tr("ไม่ได้เล่นตามเวลาที่ตั้งไว้", "Does not play at the time you set"),
        detail: insteadText(lost, tr),
      },
    ];
  }
  return [
    sent,
    startStep(next, isRepeating ? `${where} · ${title} ${hours}` : where, program.reach, tr),
    lastStep(schedule, contentEnd, tr),
  ];
}

/** The reached Channels Core refuses when a Program plays a YouTube live (Core ADR 0020 §8): one is enough to stop
 *  the whole Program. No Player, or an older Core that sends no capabilities, refuses nothing here. */
export function cannotPlayYouTubeLive(reached: readonly ChannelListItem[]): string[] {
  return reached
    .filter((channel) => channel.player?.capabilities && !canPlayYouTubeLive(channel.player.capabilities))
    .map((channel) => channel.name);
}

export function cannotPlayReason(names: readonly string[], tr: Tr = thai): string {
  const shown = shortNames(names, "จอ", tr);
  return tr(
    `${shown} เล่น YouTube live ไม่ได้ ต้องอัปเดต player ก่อน หรือเลือกจออื่น`,
    `${shown} cannot play YouTube live. Update the player first, or choose other screens.`,
  );
}

export function emptyGroupReason(names: readonly string[], tr: Tr = thai): string {
  const shown = shortNames(names, "Group", tr);
  return tr(`Group ${shown} ยังไม่มีจอ`, `No screens yet in Group ${shown}`);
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
}, tr: Tr = thai): PublishBlocker | null {
  const { checks, basicInfoErrors, cannotPlay, emptyGroups, schedule, now } = params;
  const statusOf = (id: EligibilityCheck["id"]) => checks.find((check) => check.id === id)?.status;
  const content = statusOf("content");
  const toContent: PublishFix = { step: 1, label: tr("ไปเลือกสื่อ", "Choose content") };
  const toScreens: PublishFix = { step: 3, label: tr("ไปเลือกจอ", "Choose screens") };
  if (content === "fail") return { reason: tr("ยังไม่ได้เลือกสื่อ", "No content chosen yet"), fix: toContent };
  if (content === "unknown") {
    return { reason: tr("ไม่พบสื่อที่เลือกไว้ อาจถูกลบไปแล้ว", "The chosen content was not found. It may have been deleted."), fix: toContent };
  }
  if (basicInfoErrors.length > 0) return { reason: basicInfoErrors[0], fix: { step: 2, label: tr("ไปแก้ข้อมูล", "Fix the details") } };
  if (statusOf("targets") === "fail") return { reason: tr("ยังไม่ได้เลือก Channel หรือ Channel Group", "No Channel or Channel Group chosen yet"), fix: toScreens };
  if (emptyGroups.length > 0) {
    const empty = emptyGroupReason(emptyGroups, tr);
    return { reason: tr(`${empty} เพิ่มจอเข้า Group ก่อน หรือเลือกจออื่น`, `${empty}. Add a screen to the Group first, or choose other screens.`), fix: toScreens };
  }
  if (cannotPlay.length > 0) return { reason: cannotPlayReason(cannotPlay, tr), fix: toScreens };
  if (statusOf("schedule") !== "fail") return null;
  const stored = toStoredSchedule(schedule);
  const isPast = stored !== null && !hasAiringLeft(stored, now);
  return {
    reason: isPast
      ? tr("เวลาที่ตั้งไว้ผ่านไปแล้ว", "The time you set has already passed")
      : (Object.values(validateDraftNow(schedule, false, tr))[0] ?? tr("เวลาที่ตั้งไว้ยังใช้ไม่ได้", "The schedule is not valid yet")),
    fix: { step: 3, label: tr("ไปแก้เวลา", "Fix the schedule") },
  };
}
