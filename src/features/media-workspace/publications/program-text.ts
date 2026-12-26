import type { ContentEnd } from "./content-end.ts";
import { DEFAULT_TIMEZONE, END_OF_DAY, formatDmy } from "./schedule.ts";
import { isOneDay, scheduleEdges } from "./schedule-airing.ts";
import { formatDuration } from "../playlists/duration.ts";
import { thai, type Tr } from "./delivery-copy.ts";
import type { PublicationSchedule } from "./types/index.ts";

// The copy of Create steps 3–5: one day line, one time line, and the one-sentence Program summary.

export type ScheduleText = { title: string; dates: string; hours: string | null };

/** A run of the summary sentence; `isStrong` marks the values the operator set. */
export type Phrase = { text: string; isStrong?: boolean };

/** Content types in the words of the Create wizard, Thai then English; a type it cannot create has none. */
const CONTENT_TYPE_TEXT: Record<string, readonly [string, string] | undefined> = {
  image: ["ภาพ", "Image"],
  video: ["วิดีโอ", "Video"],
  web: ["YouTube live", "YouTube live"],
  playlist: ["Playlist", "Playlist"],
  composition: ["Layout", "Layout"],
};

export function contentTypeText(type: string, tr: Tr = thai): string | null {
  const text = CONTENT_TYPE_TEXT[type];
  return text ? tr(...text) : null;
}

const THAI_DAYS = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];
const ENGLISH_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** The title of a schedule that airs once, Thai then English. */
export const ONE_TIME = ["ครั้งเดียว", "One time"] as const;
export const ALL_DAY = "ทั้งวัน";

/** "3 Channel" in Thai, "3 Channels" in English. */
export const countText = (count: number, unit: string, tr: Tr = thai): string => tr(`${count} ${unit}`, `${count} ${unit}${count === 1 ? "" : "s"}`);

function listText(items: readonly string[], tr: Tr): string {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} ${tr("และ", "and")} ${items[items.length - 1]}`;
}

function weekdaysText(days: readonly number[], tr: Tr): string {
  // Monday first, so Sat–Sun reads as one run.
  const ordered = [...days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  const key = ordered.join("");
  if (key === "1234560") return tr("ทุกวัน", "Every day");
  if (key === "12345") return tr("ทุกวันจันทร์ – ศุกร์", "Every Monday – Friday");
  if (key === "60") return tr("ทุกวันเสาร์ – อาทิตย์", "Every Saturday and Sunday");
  return tr(`ทุกวัน${listText(ordered.map((day) => THAI_DAYS[day]), tr)}`, `Every ${listText(ordered.map((day) => ENGLISH_DAYS[day]), tr)}`);
}

export function hoursText(start: string, end: string, tr: Tr = thai): string {
  return start === "00:00" && end === END_OF_DAY ? tr(ALL_DAY, "All day") : `${start} – ${end}`;
}

export const repeatText = (repeat: string | undefined, tr: Tr = thai): string =>
  repeat === "once" ? tr("เล่นครั้งเดียว", "Plays once") : tr("วนซ้ำทั้งหมด", "Repeats all");

/** "01:13"; the hour shows only when there is one. */
export function lengthText(seconds: number): string {
  return formatDuration(seconds).replace(/^00:/, "");
}

export function timezoneText(timezone: string, tr: Tr = thai): string {
  return timezone === DEFAULT_TIMEZONE ? tr("เวลาไทย", "Thailand time") : tr(`เวลา ${timezone}`, `${timezone} time`);
}

function isOneTime(schedule: PublicationSchedule): boolean {
  const { startDate, endDate } = scheduleEdges(schedule);
  return "freq" in schedule.recurrence ? isOneDay(schedule) : startDate === endDate;
}

function recurrenceTitle(schedule: PublicationSchedule, tr: Tr): string {
  const rule = schedule.recurrence;
  if (!("freq" in rule)) return isOneTime(schedule) ? tr(...ONE_TIME) : tr("ต่อเนื่อง", "Continuous");
  if (isOneDay(schedule)) return tr(...ONE_TIME);
  if (rule.freq === "weekly") return weekdaysText(rule.days, tr);
  if (rule.freq === "dates") return tr(`${rule.dates.length} วันที่เลือก`, countText(rule.dates.length, "selected date", tr));
  const monthDays = listText([...rule.month_days].sort((a, b) => a - b).map(String), tr);
  return tr(`ทุกวันที่ ${monthDays} ของเดือน`, `Every month on day ${monthDays}`);
}

/** With no end date, the Program still ends when its media runs out (ADR 0139). */
const openEnd = (contentEnd: ContentEnd | null | undefined, tr: Tr): string =>
  contentEnd ? tr(` จบเมื่อสื่อหมด ${contentEnd.at}`, `, until media runs out on ${contentEnd.at}`) : tr(" ไม่มีวันจบ", ", no end date");

export function scheduleText(schedule: PublicationSchedule, contentEnd?: ContentEnd | null, tr: Tr = thai): ScheduleText {
  const { startDate, startTime, endDate, endTime, windowStart, windowEnd } = scheduleEdges(schedule);
  const title = recurrenceTitle(schedule, tr);
  const from = formatDmy(startDate);
  if ("freq" in schedule.recurrence) {
    const dates = !endDate ? `${tr("เริ่ม", "From")} ${from}${openEnd(contentEnd, tr)}` : endDate === startDate ? from : `${from} – ${formatDmy(endDate)}`;
    return { title, dates, hours: hoursText(windowStart, windowEnd, tr) };
  }
  if (isOneTime(schedule)) return { title, dates: from, hours: hoursText(startTime, endTime ?? END_OF_DAY, tr) };
  return {
    title,
    dates: endDate ? `${from} ${startTime} – ${formatDmy(endDate)} ${endTime}` : `${tr("เริ่ม", "From")} ${from} ${startTime}${openEnd(contentEnd, tr)}`,
    hours: null,
  };
}

const plain = (text: string): Phrase => ({ text });
const strong = (text: string): Phrase => ({ text, isStrong: true });

export function schedulePhrases(schedule: PublicationSchedule, contentEnd?: ContentEnd | null, tr: Tr = thai): Phrase[] {
  const { startDate, startTime, endDate, endTime } = scheduleEdges(schedule);
  const { title, hours } = scheduleText(schedule, null, tr);
  const from = formatDmy(startDate);
  const isAllDay = hours === tr(ALL_DAY, "All day");
  const time = isAllDay ? [plain(tr(" ", ", ")), strong(tr(ALL_DAY, "all day"))] : [plain(tr(" เวลา ", ", ")), strong(hours ?? "")];
  // The English title sits mid-sentence here: "every day", "continuously".
  const lead = strong(tr(title, title === "Continuous" ? "continuously" : title.replace(/^E/, "e")));

  if (hours === null) {
    const end = endDate ? [plain(tr(" ถึง ", " to ")), strong(`${formatDmy(endDate)} ${endTime}`)] : [strong(openEnd(contentEnd, tr))];
    return [lead, plain(tr(" ตั้งแต่ ", " from ")), strong(`${from} ${startTime}`), ...end];
  }
  if (isOneTime(schedule)) return [plain(tr("วันที่ ", "on ")), strong(from), ...time];
  if (!endDate) return [lead, ...time, plain(tr(" เริ่ม ", ", starting ")), strong(`${from}${openEnd(contentEnd, tr)}`)];
  if (endDate === startDate) return [lead, ...time, plain(tr(" วันที่ ", ", on ")), strong(from)];
  const isPicked = schedule.recurrence.freq === "dates";
  const between = isPicked ? tr(" ระหว่าง ", ", between ") : tr(" ตั้งแต่ ", ", from ");
  return [lead, ...time, plain(between), strong(`${from} ${tr("ถึง", isPicked ? "and" : "to")} ${formatDmy(endDate)}`)];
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
  tr: Tr = thai,
): TargetText {
  const channels = channelNames.length;
  const groups = groupNames.length;
  if (groups === 0) return { label: channels === 0 ? null : (channels === 1 && channelNames[0]) || countText(channels, "Channel", tr), reach: null };
  const groupCount = countText(groups, "Group", tr);
  const label = channels > 0 ? `${groupCount} ${tr("และ", "and")} ${countText(channels, "Channel", tr)}` : groups === 1 ? `Group ${groupNames[0]}` : groupCount;
  return { label, reach: reachedCount === null ? null : countText(reachedCount, "Channel", tr) };
}

export function programSentence(program: {
  content: string | null;
  target: TargetText;
  schedule: PublicationSchedule | null;
  contentEnd?: ContentEnd | null;
  /** Only a YouTube live sets its sound per Program; null leaves it out. */
  isMuted: boolean | null;
}, tr: Tr = thai): Phrase[] {
  const { content, target, schedule, contentEnd, isMuted } = program;
  return [
    ...(content ? [plain(tr("เล่น ", "Play ")), strong(content)] : [plain(tr("ยังไม่ได้เลือกสื่อ", "No content chosen yet"))]),
    ...(target.label ? [plain(tr(" บน ", " on ")), strong(target.label), ...(target.reach ? [plain(` (${target.reach})`)] : [])] : [plain(tr(" ยังไม่ได้เลือกจอ", ", no screens chosen yet"))]),
    ...(schedule ? [plain(" "), ...schedulePhrases(schedule, contentEnd, tr)] : [plain(tr(" ยังไม่ได้ตั้งเวลา", ", no schedule yet"))]),
    ...(isMuted === null ? [] : [plain(tr(" แบบ", ", ")), strong(isMuted ? tr("ปิดเสียง", "sound off") : tr("มีเสียง", "sound on"))]),
  ];
}
