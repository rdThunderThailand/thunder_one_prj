import type { AppLocale } from "@/lib/app-locale";
import type { Tr } from "./delivery-copy.ts";
import { WEEKDAYS } from "./schedule.ts";
import { describeSchedule, type ScheduleSummary } from "./schedule-airing.ts";
import type { PublicationSchedule } from "./types/index.ts";

// Thai wording for the English strings describeSchedule and WEEKDAYS produce, for the Edit page's schedule surfaces.

const WEEKDAY_TH = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];

/** A weekday's short label; `value` is 0 = Sunday, as in WEEKDAYS. */
export const weekdayLabel = (day: { value: number; label: string }, tr: Tr): string => tr(WEEKDAY_TH[day.value], day.label);

const TITLES_TH: Record<string, string> = {
  "Every day": "ทุกวัน",
  Weekly: "รายสัปดาห์",
  "One time": "ครั้งเดียว",
  Continuous: "ต่อเนื่อง",
  "All day": "ทั้งวัน",
};

/** "Day 1, 15" -> "วันที่ 1, 15"; "2 custom dates" -> "2 วันที่กำหนดเอง". Anything else is looked up in TITLES_TH. */
export function scheduleWord(text: string, tr: Tr): string {
  const custom = /^(\d+) custom dates?$/.exec(text);
  if (custom) return tr(`${custom[1]} วันที่กำหนดเอง`, text);
  if (text.startsWith("Day ")) return tr(`วันที่ ${text.slice(4)}`, text);
  return TITLES_TH[text] ? tr(TITLES_TH[text], text) : text;
}

/** describeSchedule with its English words routed through `tr`; English is returned unchanged. */
export function describeScheduleTr(schedule: PublicationSchedule, tr: Tr): ScheduleSummary {
  const summary = describeSchedule(schedule);
  return {
    ...summary,
    title: scheduleWord(summary.title, tr),
    hours: scheduleWord(summary.hours, tr),
    range: summary.range.replace("From ", tr("ตั้งแต่ ", "From ")).replace("No end date", tr("ไม่มีวันจบ", "No end date")),
  };
}

const MONTH_FORMAT: Record<AppLocale, Intl.DateTimeFormat> = {
  en: new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }),
  th: new Intl.DateTimeFormat("th-TH-u-ca-gregory", { month: "long", year: "numeric", timeZone: "UTC" }),
};

/** "December 2026" / "ธันวาคม 2026" for a "YYYY-MM-DD" month start. */
export const monthLabel = (month: string, locale: AppLocale): string => MONTH_FORMAT[locale].format(new Date(`${month}T00:00:00Z`));

/** Calendar column headers, Monday first. */
export const weekHeaders = (tr: Tr): string[] => [...WEEKDAYS.slice(1), WEEKDAYS[0]].map((day) => weekdayLabel(day, tr));
