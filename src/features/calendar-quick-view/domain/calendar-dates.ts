/** Pure calendar-day logic. A day is always a yyyy-mm-dd string in Bangkok time; no local time zone is read. */

export const WEEKDAY_SHORT = ["จ", "อ", "พ", "พฤ", "ศ", "ส", "อา"] as const;
const WEEKDAY_LONG = ["จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์", "อาทิตย์"] as const;
const MONTH_LONG = [
  "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
  "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม",
] as const;
const MONTH_SHORT = [
  "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
  "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค.",
] as const;

const DAY_MS = 86_400_000;
const BANGKOK_OFFSET_MS = 7 * 3_600_000;

function toMs(day: string): number {
  const [year, month, date] = day.split("-").map(Number);
  return Date.UTC(year, month - 1, date);
}

function fromMs(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function parts(day: string) {
  const [year, month, date] = day.split("-").map(Number);
  return { year, month: month - 1, date };
}

/** Bangkok has no daylight saving, so a fixed +7 h offset is exact. */
export function bangkokDay(now: Date): string {
  return fromMs(now.getTime() + BANGKOK_OFFSET_MS);
}

export function addDays(day: string, count: number): string {
  return fromMs(toMs(day) + count * DAY_MS);
}

/** 0 = Monday … 6 = Sunday. */
export function weekdayIndex(day: string): number {
  return (new Date(toMs(day)).getUTCDay() + 6) % 7;
}

export function isWeekend(day: string): boolean {
  return weekdayIndex(day) >= 5;
}

/** First day of the month `offset` months from the one holding `day`. */
export function monthStart(day: string, offset = 0): string {
  const { year, month } = parts(day);
  return fromMs(Date.UTC(year, month + offset, 1));
}

export function isSameMonth(a: string, b: string): boolean {
  return a.slice(0, 7) === b.slice(0, 7);
}

/** The seven days, Monday first, of the week holding `day`. */
export function weekOf(day: string): string[] {
  const monday = addDays(day, -weekdayIndex(day));
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}

/** Every week that touches the month of `day`, Monday first (4 to 6 rows). */
export function monthGrid(day: string): string[][] {
  const nextMonth = monthStart(day, 1);
  const weeks: string[][] = [];
  for (let week = weekOf(monthStart(day)); week[0] < nextMonth; week = weekOf(addDays(week[0], 7))) {
    weeks.push(week);
  }
  return weeks;
}

/** "ธันวาคม 2569" */
export function formatMonth(day: string): string {
  const { year, month } = parts(day);
  return `${MONTH_LONG[month]} ${year + 543}`;
}

/** "16 ธันวาคม 2569" */
export function formatLongDate(day: string): string {
  return `${parts(day).date} ${formatMonth(day)}`;
}

/** "16 ธ.ค." */
export function formatShortDate(day: string): string {
  const { month, date } = parts(day);
  return `${date} ${MONTH_SHORT[month]}`;
}

export function formatWeekday(day: string): string {
  return WEEKDAY_LONG[weekdayIndex(day)];
}

/** "14–20 ธ.ค. 2569", or "28 ธ.ค.–3 ม.ค. 2570" across months. */
export function formatWeekRange(day: string): string {
  const week = weekOf(day);
  const last = week[6];
  const first = isSameMonth(week[0], last) ? `${parts(week[0]).date}–` : `${formatShortDate(week[0])}–`;
  return `${first}${formatShortDate(last)} ${parts(last).year + 543}`;
}

/** "วันนี้ · พุธ 16 ธ.ค.", with the relative word only for today and tomorrow. */
export function formatAgendaDay(day: string, today: string): string {
  const relative = day === today ? "วันนี้ · " : day === addDays(today, 1) ? "พรุ่งนี้ · " : "";
  return `${relative}${formatWeekday(day)} ${formatShortDate(day)}`;
}

interface TimedItem {
  id: string;
  date: string;
  /** HH:mm */
  start: string;
  /** HH:mm */
  end: string;
}

/** Ids of the items that share time with another one. Items that only touch (10:00 end, 10:00 start) do not. */
export function overlappingIds(items: readonly TimedItem[]): Set<string> {
  const ids = new Set<string>();
  for (const [index, a] of items.entries()) {
    for (const b of items.slice(index + 1)) {
      if (a.date === b.date && a.start < b.end && b.start < a.end) {
        ids.add(a.id);
        ids.add(b.id);
      }
    }
  }
  return ids;
}
