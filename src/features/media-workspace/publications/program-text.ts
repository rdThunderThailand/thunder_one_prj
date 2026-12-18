import type { ContentEnd } from "./content-end.ts";
import { DEFAULT_TIMEZONE, END_OF_DAY, formatDmy } from "./schedule.ts";
import { scheduleEdges } from "./schedule-airing.ts";
import { formatDuration } from "../playlists/duration.ts";
import type { PublicationSchedule } from "./types/index.ts";

// The Thai copy of Create steps 3–5: one day line, one time line, and the one-sentence Program summary.

export type ScheduleText = { title: string; dates: string; hours: string | null };

/** A run of the summary sentence; `isStrong` marks the values the operator set. */
export type Phrase = { text: string; isStrong?: boolean };

/** Content types in the words of the Create wizard; a type it cannot create has none. */
export const CONTENT_TYPE_TEXT: Record<string, string | undefined> = {
  image: "ภาพ",
  video: "วิดีโอ",
  web: "YouTube live",
  playlist: "Playlist",
  composition: "Layout",
};

const THAI_DAYS = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];
/** The title of a schedule that airs once. */
export const ONE_TIME = "ครั้งเดียว";
const NO_END = "ไม่มีวันจบ";
export const ALL_DAY = "ทั้งวัน";

function thaiList(items: readonly string[]): string {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} และ ${items[items.length - 1]}`;
}

function weekdaysText(days: readonly number[]): string {
  // Monday first, so Sat–Sun reads as one run.
  const ordered = [...days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  const key = ordered.join("");
  if (key === "1234560") return "ทุกวัน";
  if (key === "12345") return "ทุกวันจันทร์ – ศุกร์";
  if (key === "60") return "ทุกวันเสาร์ – อาทิตย์";
  return `ทุกวัน${thaiList(ordered.map((day) => THAI_DAYS[day]))}`;
}

export function hoursText(start: string, end: string): string {
  return start === "00:00" && end === END_OF_DAY ? ALL_DAY : `${start} – ${end}`;
}

/** "01:13"; the hour shows only when there is one. */
export function lengthText(seconds: number): string {
  return formatDuration(seconds).replace(/^00:/, "");
}

export function timezoneText(timezone: string): string {
  return timezone === DEFAULT_TIMEZONE ? "เวลาไทย" : `เวลา ${timezone}`;
}

function isOneTime(schedule: PublicationSchedule): boolean {
  const { startDate, endDate } = scheduleEdges(schedule);
  return !("freq" in schedule.recurrence) && startDate === endDate;
}

function recurrenceTitle(schedule: PublicationSchedule): string {
  const rule = schedule.recurrence;
  if (!("freq" in rule)) return isOneTime(schedule) ? ONE_TIME : "ต่อเนื่อง";
  if (rule.freq === "weekly") return weekdaysText(rule.days);
  if (rule.freq === "dates") return `${rule.dates.length} วันที่เลือก`;
  return `ทุกวันที่ ${thaiList([...rule.month_days].sort((a, b) => a - b).map(String))} ของเดือน`;
}

/** With no end date, the Program still ends when its media runs out (ADR 0139). */
const openEnd = (contentEnd?: ContentEnd | null): string => (contentEnd ? `จบเมื่อสื่อหมด ${contentEnd.at}` : NO_END);

export function scheduleText(schedule: PublicationSchedule, contentEnd?: ContentEnd | null): ScheduleText {
  const { startDate, startTime, endDate, endTime, windowStart, windowEnd } = scheduleEdges(schedule);
  const title = recurrenceTitle(schedule);
  const from = formatDmy(startDate);
  if ("freq" in schedule.recurrence) {
    const dates = !endDate ? `เริ่ม ${from} ${openEnd(contentEnd)}` : endDate === startDate ? from : `${from} – ${formatDmy(endDate)}`;
    return { title, dates, hours: hoursText(windowStart, windowEnd) };
  }
  if (isOneTime(schedule)) return { title, dates: from, hours: hoursText(startTime, endTime ?? END_OF_DAY) };
  return {
    title,
    dates: endDate ? `${from} ${startTime} – ${formatDmy(endDate)} ${endTime}` : `เริ่ม ${from} ${startTime} ${openEnd(contentEnd)}`,
    hours: null,
  };
}

const plain = (text: string): Phrase => ({ text });
const strong = (text: string): Phrase => ({ text, isStrong: true });

export function schedulePhrases(schedule: PublicationSchedule, contentEnd?: ContentEnd | null): Phrase[] {
  const { startDate, startTime, endDate, endTime } = scheduleEdges(schedule);
  const { title, hours } = scheduleText(schedule);
  const from = formatDmy(startDate);
  const time = hours === ALL_DAY ? [strong(` ${ALL_DAY}`)] : [plain(" เวลา "), strong(hours ?? "")];

  if (hours === null) {
    const end = endDate ? [plain(" ถึง "), strong(`${formatDmy(endDate)} ${endTime}`)] : [strong(` ${openEnd(contentEnd)}`)];
    return [strong(title), plain(" ตั้งแต่ "), strong(`${from} ${startTime}`), ...end];
  }
  if (!("freq" in schedule.recurrence)) return [plain("วันที่ "), strong(from), ...time];
  if (!endDate) return [strong(title), ...time, plain(" เริ่ม "), strong(`${from} ${openEnd(contentEnd)}`)];
  if (endDate === startDate) return [strong(title), ...time, plain(" วันที่ "), strong(from)];
  const isPicked = schedule.recurrence.freq === "dates";
  return [strong(title), ...time, plain(isPicked ? " ระหว่าง " : " ตั้งแต่ "), strong(`${from} ถึง ${formatDmy(endDate)}`)];
}

export type TargetText = {
  /** "จอหน้าร้าน 2", "3 Channel", "Group หน้าร้าน", "1 Group และ 1 Channel"; null when nothing is picked. */
  label: string | null;
  /** Channels the Groups expand to; null when unknown, or when only Channels are picked (the label already counts them). */
  reach: string | null;
};

/** A null Channel name is one that no longer loads; a null `reachedCount` means the Channel list is not in yet. */
export function targetText(
  channelNames: readonly (string | null)[],
  groupNames: readonly string[],
  reachedCount: number | null,
): TargetText {
  const channels = channelNames.length;
  const groups = groupNames.length;
  if (groups === 0) return { label: channels === 0 ? null : (channels === 1 && channelNames[0]) || `${channels} Channel`, reach: null };
  const label = channels > 0 ? `${groups} Group และ ${channels} Channel` : groups === 1 ? `Group ${groupNames[0]}` : `${groups} Group`;
  return { label, reach: reachedCount === null ? null : `${reachedCount} Channel` };
}

export function programSentence(program: {
  content: string | null;
  target: TargetText;
  schedule: PublicationSchedule | null;
  contentEnd?: ContentEnd | null;
  /** Only a YouTube live sets its sound per Program; null leaves it out. */
  isMuted: boolean | null;
}): Phrase[] {
  const { content, target, schedule, contentEnd, isMuted } = program;
  return [
    ...(content ? [plain("เล่น "), strong(content)] : [plain("ยังไม่ได้เลือกสื่อ")]),
    ...(target.label ? [plain(" บน "), strong(target.label), ...(target.reach ? [plain(` (${target.reach})`)] : [])] : [plain(" ยังไม่ได้เลือกจอ")]),
    ...(schedule ? [plain(" "), ...schedulePhrases(schedule, contentEnd)] : [plain(" ยังไม่ได้ตั้งเวลา")]),
    ...(isMuted === null ? [] : [plain(" แบบ"), strong(isMuted ? "ปิดเสียง" : "มีเสียง")]),
  ];
}
