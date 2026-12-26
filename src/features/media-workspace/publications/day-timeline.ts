import { DEFAULT_TIMEZONE, END_OF_DAY, shiftYmd, utcToZonedParts, zonedToUtcIso } from "./schedule.ts";
import { airsOn, upcomingDays } from "./schedule-airing.ts";
import { thai, type Tr } from "./delivery-copy.ts";
import { hoursText } from "./program-text.ts";
import { overlapKind, type OverlapKind } from "./overlap-outcome.ts";
import type { Priority, PublicationSchedule, ScheduleConflict } from "./types/index.ts";

const DAY = 24 * 60;
const HOUR = 60;
const MINUTE_MS = 60_000;
// shortcut: an overlap that first happens after this many airing days is not drawn, raise it if operators miss one
const DAYS_SEARCHED = 31;
const MAX_TICKS = 3;

/** Minutes from the day's midnight. */
export type Interval = { from: number; to: number };

export type TimelineRow = { id: string; name: string; priority: Priority; hours: string; interval: Interval };

export type DayTimeline = {
  date: string;
  self: TimelineRow;
  others: TimelineRow[];
  /** The visible part of the day, zoomed to this Program's window. */
  view: Interval;
  ticks: number[];
  overlaps: { kind: OverlapKind; hours: string }[];
};

export function clock(minutes: number): string {
  if (minutes >= DAY) return END_OF_DAY;
  return `${String(Math.floor(minutes / HOUR)).padStart(2, "0")}:${String(Math.floor(minutes % HOUR)).padStart(2, "0")}`;
}

export const intervalText = ({ from, to }: Interval, tr: Tr = thai) => hoursText(clock(from), clock(to), tr);

export function intersect(a: Interval, b: Interval): Interval | null {
  const from = Math.max(a.from, b.from);
  const to = Math.min(a.to, b.to);
  return from < to ? { from, to } : null;
}

/** When `schedule` airs on local day `ymd` of `zone`, or null when it does not. */
export function airingInterval(schedule: PublicationSchedule, ymd: string, zone: string): Interval | null {
  const midnight = Date.parse(zonedToUtcIso(ymd, "00:00", zone));
  const toDay = (startMs: number, endMs: number) =>
    intersect({ from: (startMs - midnight) / MINUTE_MS, to: (endMs - midnight) / MINUTE_MS }, { from: 0, to: DAY });

  const rule = schedule.recurrence;
  if (!("freq" in rule)) return toDay(Date.parse(schedule.starts_at), schedule.ends_at ? Date.parse(schedule.ends_at) : Infinity);

  const ownZone = schedule.timezone || DEFAULT_TIMEZONE;
  // Another zone's window can fall on the neighbouring local day.
  for (const offset of ownZone === zone ? [0] : [-1, 0, 1]) {
    const day = shiftYmd(ymd, offset);
    if (!airsOn(schedule, day)) continue;
    const end = rule.daily_end === END_OF_DAY ? zonedToUtcIso(shiftYmd(day, 1), "00:00", ownZone) : zonedToUtcIso(day, rule.daily_end, ownZone);
    // The last day can stop before its window does: media that runs out at 12:01 ends the Program there.
    const lastMs = schedule.ends_at ? Date.parse(schedule.ends_at) : Infinity;
    const interval = toDay(Date.parse(zonedToUtcIso(day, rule.daily_start, ownZone)), Math.min(Date.parse(end), lastMs));
    if (interval) return interval;
  }
  return null;
}

export function mergeIntervals(intervals: readonly Interval[]): Interval[] {
  const merged: Interval[] = [];
  for (const next of [...intervals].sort((a, b) => a.from - b.from)) {
    const last = merged.at(-1);
    if (last && next.from <= last.to) last.to = Math.max(last.to, next.to);
    else merged.push({ ...next });
  }
  return merged;
}

function ticksOf(view: Interval): number[] {
  const step = [1, 2, 3, 4, 6, 8].map((hours) => hours * HOUR).find((size) => (view.to - view.from) / size <= MAX_TICKS) ?? 8 * HOUR;
  const ticks: number[] = [];
  for (let at = view.from; at <= view.to; at += step) ticks.push(at);
  return ticks;
}

/**
 * The first airing day that has an overlap, or the first airing day when none has. Only Programs that
 * overlap this one are known (POST /media/publications/conflicts), so only those are drawn beside it.
 * `mootIds`: overlaps that are drawn but have no effect to tell (`readOverlaps`).
 */
export function buildDayTimeline(
  self: { name: string; priority: Priority; schedule: PublicationSchedule },
  conflicts: readonly ScheduleConflict[],
  now: Date = new Date(),
  mootIds: ReadonlySet<string> = new Set(),
  tr: Tr = thai,
): DayTimeline | null {
  const zone = self.schedule.timezone || DEFAULT_TIMEZONE;
  const today = utcToZonedParts(now.toISOString(), zone).date;
  const start = utcToZonedParts(self.schedule.starts_at, zone).date;
  // A Core that omits `recurrence` gives no hours to draw.
  const drawable = conflicts.flatMap((conflict) =>
    conflict.recurrence ? [{ conflict, schedule: { ...conflict, recurrence: conflict.recurrence, timezone: conflict.timezone ?? zone } }] : [],
  );

  const read = (date: string) => {
    const own = airingInterval(self.schedule, date, zone);
    if (!own) return null;
    const hits = drawable.flatMap(({ conflict, schedule }) => {
      const interval = airingInterval(schedule, date, zone);
      const overlap = interval && intersect(own, interval);
      return interval && overlap ? [{ conflict, interval, overlap }] : [];
    });
    return { date, own, hits };
  };

  const days = upcomingDays(self.schedule, start > today ? start : today, DAYS_SEARCHED);
  let chosen: ReturnType<typeof read> = null;
  for (const date of days) {
    const day = read(date);
    if (day && (!chosen || day.hits.length > 0)) chosen = day;
    if (drawable.length === 0 || chosen?.hits.length) break;
  }
  if (!chosen) return null;

  const { date, own, hits } = chosen;
  const view = {
    from: Math.max(0, Math.floor((own.from - 1) / HOUR) * HOUR),
    to: Math.min(DAY, Math.ceil((own.to + 1) / HOUR) * HOUR),
  };
  const telling = hits.filter(({ conflict }) => !mootIds.has(conflict.publication_id));
  const kinds = [...new Set(telling.map(({ conflict }) => overlapKind(conflict)))];
  return {
    date,
    self: { id: "self", name: self.name, priority: self.priority, hours: intervalText(own, tr), interval: own },
    others: hits
      .map(({ conflict, interval }) => ({
        id: conflict.publication_id,
        name: conflict.name,
        priority: conflict.priority,
        hours: intervalText(interval, tr),
        interval,
      }))
      .sort((a, b) => a.interval.from - b.interval.from || a.name.localeCompare(b.name)),
    view,
    ticks: ticksOf(view),
    overlaps: kinds.map((kind) => ({
      kind,
      hours: mergeIntervals(telling.filter(({ conflict }) => overlapKind(conflict) === kind).map(({ overlap }) => overlap))
        .map((part) => intervalText(part, tr))
        .join(", "),
    })),
  };
}

/** Where a tick sits in the zoomed view. */
export function tickLeft(minute: number, view: Interval): string {
  return `${((minute - view.from) / (view.to - view.from)) * 100}%`;
}

/** Where an interval sits inside the zoomed view, cut at its edges. */
export function placeInView(interval: Interval, view: Interval): { left: string; width: string } {
  const visible = intersect(interval, view) ?? { from: view.from, to: view.from };
  const span = view.to - view.from;
  return { left: `${((visible.from - view.from) / span) * 100}%`, width: `${((visible.to - visible.from) / span) * 100}%` };
}
