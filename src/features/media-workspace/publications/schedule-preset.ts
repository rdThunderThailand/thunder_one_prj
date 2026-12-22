import { DEFAULT_TIMEZONE, END_OF_DAY, shiftYmd, utcToZonedParts, zonedToUtcIso } from "./schedule.ts";
import { hasAiringLeft } from "./schedule-airing.ts";
import type { AppLocale } from "@/lib/app-locale";
import type { Tr } from "./delivery-copy.ts";
import type { PublicationSchedule } from "./types/index.ts";

/**
 * Edit Schedule modal (frames 08-12, plan §2 FE-E): the operator's view of a schedule as presets,
 * mapped both ways to the stored shape. Presets are never stored — the highlight is derived.
 */

export type SchedulePreset =
  | "everyday"
  | "weekdays"
  | "weekends"
  | "custom-days"
  | "date-range"
  | "monthly"
  | "one-time"
  | "continuous";

/**
 * `weekly` also carries Every day / Weekdays / Weekends / Date range (7 days + an end date) and `monthly`
 * shares its start / end / daily window. `one-time` and `continuous` are both the stored one-off `{}`
 * (ADR 0082 §4): one-time is a single day with a daily window; continuous runs from a start moment to an
 * optional end moment with no daily window.
 */
export type ScheduleDraft = {
  mode: "weekly" | "dates" | "monthly" | "one-time" | "continuous";
  days: number[];
  dates: string[];
  /** Monthly: days of the month, 1-31. A month without a chosen day is skipped. */
  monthDays: number[];
  /** "YYYY-MM-DD" in `timezone`. Weekly / monthly: first day it may air. One-time: the day. Continuous: the start day. */
  startDate: string;
  /** Weekly / monthly: last day, inclusive. Continuous: the end day. "" = no end. */
  endDate: string;
  dailyStart: string;
  dailyEnd: string;
  allDay: boolean;
  /** Continuous only: clock times of the start and end moments. */
  startTime: string;
  endTime: string;
  timezone: string;
};

export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAY_SET = [1, 2, 3, 4, 5];
const WEEKEND_SET = [0, 6];
export const MAX_DATES = 366;

const sameSet = (a: readonly number[], b: readonly number[]) =>
  a.length === b.length && b.every((v) => a.includes(v));

/** Right now in `timezone`: `date` "YYYY-MM-DD", `time` "HH:MM". */
export const nowIn = (timezone: string) => utcToZonedParts(new Date().toISOString(), timezone);

/** "YYYY-MM-DD" of right now in `timezone`. */
export const todayIn = (timezone: string) => nowIn(timezone).date;

/** A new Program: Every day, from today, all day, no end (ADR 0082 §5). Airs from activation. */
export function defaultScheduleDraft(today: string = todayIn(DEFAULT_TIMEZONE), timezone: string = DEFAULT_TIMEZONE): ScheduleDraft {
  return { ...applyPreset(scheduleToDraft(null, today, timezone), "everyday", today), allDay: true };
}

export function presetOf(draft: ScheduleDraft): SchedulePreset | null {
  if (draft.mode === "dates") return "custom-days";
  if (draft.mode === "monthly") return "monthly";
  if (draft.mode === "one-time") return "one-time";
  if (draft.mode === "continuous") return "continuous";
  if (sameSet(draft.days, ALL_DAYS)) return draft.endDate ? "date-range" : "everyday";
  if (sameSet(draft.days, WEEKDAY_SET)) return "weekdays";
  if (sameSet(draft.days, WEEKEND_SET)) return "weekends";
  return null;
}

export function applyPreset(draft: ScheduleDraft, preset: SchedulePreset, today: string): ScheduleDraft {
  const startDate = draft.startDate || today;
  const base = { ...draft, startDate };
  switch (preset) {
    case "everyday":
      return { ...base, mode: "weekly", days: ALL_DAYS, endDate: "" };
    case "weekdays":
      return { ...base, mode: "weekly", days: WEEKDAY_SET };
    case "weekends":
      return { ...base, mode: "weekly", days: WEEKEND_SET };
    case "date-range":
      return { ...base, mode: "weekly", days: ALL_DAYS, endDate: draft.endDate || shiftYmd(startDate, 30) };
    case "custom-days":
      return { ...base, mode: "dates" };
    case "monthly":
      return { ...base, mode: "monthly", monthDays: draft.monthDays.length > 0 ? draft.monthDays : [Number(startDate.slice(8))] };
    case "one-time":
      return { ...base, mode: "one-time", endDate: "" };
    case "continuous":
      return { ...base, mode: "continuous", endDate: "" };
  }
}

export function scheduleToDraft(schedule: PublicationSchedule | null, today: string, timezone: string): ScheduleDraft {
  const empty: ScheduleDraft = {
    mode: "weekly",
    days: ALL_DAYS,
    dates: [],
    monthDays: [],
    startDate: today,
    endDate: "",
    dailyStart: "09:00",
    dailyEnd: "18:00",
    allDay: false,
    startTime: "00:00",
    endTime: "00:00",
    timezone,
  };
  if (!schedule) return empty;

  const zone = schedule.timezone || timezone;
  const start = utcToZonedParts(schedule.starts_at, zone);
  const end = schedule.ends_at ? utcToZonedParts(schedule.ends_at, zone) : null;
  const rec = schedule.recurrence;
  // draftToSchedule stores the end as the midnight after the last day; read it back inclusively.
  const inclusiveEnd = () => (end ? (end.time === "00:00" ? shiftYmd(end.date, -1) : end.date) : "");
  const withWindow = (dailyStart: string, dailyEnd: string) => ({
    ...empty,
    timezone: zone,
    startDate: start.date,
    dailyStart,
    dailyEnd,
    allDay: dailyStart === "00:00" && dailyEnd === END_OF_DAY,
  });

  if (!("freq" in rec)) {
    if (end && end.date === start.date) return { ...withWindow(start.time, end.time), mode: "one-time" };
    // A one-off ending at the next midnight is the modal's own all-day one-time shape.
    if (end && end.time === "00:00" && end.date === shiftYmd(start.date, 1) && start.time === "00:00") {
      return { ...withWindow("00:00", END_OF_DAY), mode: "one-time" };
    }
    return {
      ...withWindow("00:00", END_OF_DAY),
      mode: "continuous",
      startTime: start.time,
      endDate: end?.date ?? "",
      endTime: end?.time ?? "00:00",
    };
  }
  if (rec.freq === "monthly") {
    return { ...withWindow(rec.daily_start, rec.daily_end), mode: "monthly", monthDays: [...rec.month_days], endDate: inclusiveEnd() };
  }
  if (rec.freq === "dates") {
    return { ...withWindow(rec.daily_start, rec.daily_end), mode: "dates", dates: [...rec.dates] };
  }
  return { ...withWindow(rec.daily_start, rec.daily_end), mode: "weekly", days: [...rec.days], endDate: inclusiveEnd() };
}

export type DraftErrors = Partial<Record<"days" | "dates" | "monthDays" | "startDate" | "endDate" | "time", string>>;

// The wizard is Thai only; the Edit page's schedule modal passes its own `tr`.
const thai: Tr = (th) => th;

const pastStart = (tr: Tr) => tr("วันเริ่มต้องเป็นวันนี้หรือหลังจากวันนี้", "The start date must be today or later");

function validateContinuous(draft: ScheduleDraft, today: string, nowTime: string, isStartLocked: boolean, tr: Tr): DraftErrors {
  const errors: DraftErrors = {};
  if (!draft.startDate) errors.startDate = tr("กรุณาเลือกวันเริ่ม", "Choose a start date");
  else if (!isStartLocked && draft.startDate < today) errors.startDate = pastStart(tr);
  if (!draft.endDate) return errors;
  const startKey = `${draft.startDate} ${draft.startTime}`;
  const endKey = `${draft.endDate} ${draft.endTime}`;
  if (endKey <= startKey) errors.endDate = tr("วันและเวลาสิ้นสุดต้องอยู่หลังวันและเวลาเริ่ม", "The end must be after the start");
  else if (endKey <= `${today} ${nowTime}`) errors.endDate = tr("วันและเวลาสิ้นสุดผ่านไปแล้ว", "The end date and time have already passed");
  return errors;
}

/**
 * `today` ("YYYY-MM-DD" in the draft's zone) rejects a schedule that could never air again;
 * `nowTime` ("HH:MM", same zone) also catches an end earlier today (#222). A start before today is
 * rejected unless `isStartLocked` — a Live Program keeps its past start and edits only its end (ADR 0090).
 */
export function validateDraft(draft: ScheduleDraft, today: string, nowTime = "00:00", isStartLocked = false, tr: Tr = thai): DraftErrors {
  const errors: DraftErrors = {};
  if (draft.mode === "continuous") return validateContinuous(draft, today, nowTime, isStartLocked, tr);
  const stored = toStoredSchedule(draft);
  const now = new Date(zonedToUtcIso(today, nowTime, draft.timezone));
  if (!draft.allDay && !(draft.dailyStart < draft.dailyEnd)) errors.time = tr("เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่ม", "The end time must be after the start time");
  if (draft.mode === "weekly" || draft.mode === "monthly") {
    if (draft.mode === "weekly" && draft.days.length === 0) errors.days = tr("กรุณาเลือกวันในสัปดาห์อย่างน้อย 1 วัน", "Choose at least 1 day of the week");
    if (draft.mode === "monthly" && draft.monthDays.length === 0) errors.monthDays = tr("กรุณาเลือกวันที่ในเดือนอย่างน้อย 1 วัน", "Choose at least 1 day of the month");
    if (!draft.startDate) errors.startDate = tr("กรุณาเลือกวันเริ่ม", "Choose a start date");
    else if (!isStartLocked && draft.startDate < today) errors.startDate = pastStart(tr);
    if (draft.endDate && draft.endDate < draft.startDate) errors.endDate = tr("วันสิ้นสุดต้องเป็นวันเริ่มหรือหลังจากวันเริ่ม", "The end date must be on or after the start date");
    else if (draft.endDate && draft.endDate < today) errors.endDate = tr("วันสิ้นสุดผ่านไปแล้ว", "The end date has already passed");
  }
  if (draft.mode === "dates") {
    if (draft.dates.length === 0) errors.dates = tr("กรุณาเลือกวันที่อย่างน้อย 1 วัน", "Choose at least 1 date");
    if (draft.dates.length > MAX_DATES) errors.dates = tr(`เลือกวันที่ได้สูงสุด ${MAX_DATES} วัน`, `Choose up to ${MAX_DATES} dates`);
    if (draft.dates.length > 0 && draft.dates.every((d) => d < today)) errors.dates = tr("กรุณาเลือกวันนี้หรือวันหลังจากวันนี้อย่างน้อย 1 วัน", "Choose at least 1 date that is today or later");
  }
  if (draft.mode === "one-time" && !draft.startDate) errors.startDate = tr("กรุณาเลือกวันที่", "Choose a date");
  else if (draft.mode === "one-time" && draft.startDate < today) errors.startDate = tr("กรุณาเลือกวันนี้หรือวันหลังจากวันนี้", "Choose today or a later date");
  else if (draft.mode === "one-time" && stored !== null && !hasAiringLeft(stored, now)) {
    errors.time = tr("ช่วงเวลาเล่นของวันนี้ผ่านไปแล้ว", "Today's airing time has already passed");
  }
  if (draft.mode !== "one-time" && Object.keys(errors).length === 0 && stored !== null && !hasAiringLeft(stored, now)) {
    errors[draft.mode === "dates" ? "dates" : "endDate"] = tr("ช่วงเวลาเล่นสุดท้ายผ่านไปแล้ว กรุณาแก้วันหรือเวลาสิ้นสุด", "The last airing time has already passed. Change the end date or time.");
  }
  return errors;
}

/** `validateDraft` against the current moment in the draft's own zone. */
export function validateDraftNow(draft: ScheduleDraft, isStartLocked = false, tr: Tr = thai): DraftErrors {
  const now = nowIn(draft.timezone);
  return validateDraft(draft, now.date, now.time, isStartLocked, tr);
}

export const isDraftValid = (draft: ScheduleDraft) => Object.keys(validateDraftNow(draft)).length === 0;

function dailyWindow(draft: ScheduleDraft): { start: string; end: string } {
  return draft.allDay ? { start: "00:00", end: END_OF_DAY } : { start: draft.dailyStart, end: draft.dailyEnd };
}

/** The stored shape. Call only on a draft with no `validateDraft` errors. */
export function draftToSchedule(draft: ScheduleDraft): PublicationSchedule {
  if (draft.mode === "continuous") {
    return {
      starts_at: zonedToUtcIso(draft.startDate, draft.startTime, draft.timezone),
      ends_at: draft.endDate ? zonedToUtcIso(draft.endDate, draft.endTime, draft.timezone) : null,
      timezone: draft.timezone,
      recurrence: {},
    };
  }
  const { start, end } = dailyWindow(draft);
  const zone = draft.timezone;
  // All day closes at the next midnight, as Thunder_Core does for 00:00-23:59 (ADR 0014).
  const closeOn = (ymd: string) => (draft.allDay ? zonedToUtcIso(shiftYmd(ymd, 1), "00:00", zone) : zonedToUtcIso(ymd, end, zone));

  if (draft.mode === "one-time") {
    return { starts_at: zonedToUtcIso(draft.startDate, start, zone), ends_at: closeOn(draft.startDate), timezone: zone, recurrence: {} };
  }
  if (draft.mode === "dates") {
    const dates = [...new Set(draft.dates)].sort();
    return {
      starts_at: zonedToUtcIso(dates[0], start, zone),
      ends_at: closeOn(dates[dates.length - 1]),
      timezone: zone,
      recurrence: { freq: "dates", dates, daily_start: start, daily_end: end },
    };
  }
  const range = {
    starts_at: zonedToUtcIso(draft.startDate, "00:00", zone),
    ends_at: draft.endDate ? zonedToUtcIso(shiftYmd(draft.endDate, 1), "00:00", zone) : null,
    timezone: zone,
  };
  if (draft.mode === "monthly") {
    const monthDays = [...new Set(draft.monthDays)].sort((a, b) => a - b);
    return { ...range, recurrence: { freq: "monthly", month_days: monthDays, daily_start: start, daily_end: end } };
  }
  return {
    ...range,
    recurrence: { freq: "weekly", days: [...draft.days].sort((a, b) => a - b), daily_start: start, daily_end: end },
  };
}

/**
 * The stored shape of a draft the module in schedule-airing.ts can read, or null while it is too
 * incomplete to convert (no start date, or custom dates with no dates). Never throws for drafts the editor can produce (times are always HH:MM) (ADR 0128 §2).
 */
export function toStoredSchedule(draft: ScheduleDraft): PublicationSchedule | null {
  if (draft.mode === "dates" ? draft.dates.length === 0 : !draft.startDate) return null;
  return draftToSchedule(draft);
}

/** "5 hours 29 minutes" / "5 ชั่วโมง 29 นาที": whole minutes, never a rounded decimal (#340). */
function durationLabel(totalMinutes: number, locale: AppLocale): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (locale === "th") return `${hours} ชั่วโมง ${minutes} นาที`;
  return `${hours} ${hours === 1 ? "hour" : "hours"} ${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
}

export function windowLabel(draft: ScheduleDraft, locale: AppLocale): string {
  if (draft.allDay) return locale === "th" ? "ทั้งวัน (00:00 – 24:00)" : "All day (00:00 – 24:00)";
  const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  // A daily end of 23:59 runs through the end of the day (ADR 0012, #240), so it counts to 24:00.
  const end = draft.dailyEnd === END_OF_DAY ? 24 * 60 : minutes(draft.dailyEnd);
  return `${draft.dailyStart} – ${draft.dailyEnd} (${durationLabel(end - minutes(draft.dailyStart), locale)})`;
}
