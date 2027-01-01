import { DEFAULT_TIMEZONE, shiftYmd, utcToZonedParts, zonedToUtcIso } from "../publications/schedule.ts";
import { formatClock } from "../publications/now-next-view.ts";
import type { NowNextPriority } from "../publications/now-next.ts";
import type { CalendarPublication, CalendarRow, CalendarSegment } from "./calendar-api.ts";

const DAY_MS = 24 * 60 * 60 * 1000;

// ponytail: fixed +07:00 — Asia/Bangkok has no DST (ADR 0085 §2); derive from display_timezone if another zone is offered.
const OFFSET = "+07:00";
const dayStartMs = (ymd: string, timeZone = DEFAULT_TIMEZONE) => Date.parse(zonedToUtcIso(ymd, "00:00", timeZone));

export const todayYmd = (now: Date = new Date()) => utcToZonedParts(now.toISOString(), DEFAULT_TIMEZONE).date;

/** The offset datetimes `GET /media/calendar` takes: local midnight to the next local midnight. */
export function dayRange(ymd: string): { from: string; to: string } {
  return { from: `${ymd}T00:00:00${OFFSET}`, to: `${shiftYmd(ymd, 1)}T00:00:00${OFFSET}` };
}

/** Left offset and width of a block as a share of the 24 h grid, 0–100. */
export function blockPosition(segment: Pick<CalendarSegment, "opens_at" | "closes_at">, ymd: string): { left: number; width: number } {
  const start = dayStartMs(ymd);
  const opens = Math.max(start, Date.parse(segment.opens_at));
  const closes = Math.min(start + DAY_MS, Date.parse(segment.closes_at));
  return { left: ((opens - start) / DAY_MS) * 100, width: Math.max(0, ((closes - opens) / DAY_MS) * 100) };
}

/** The now line's position, or null when `now` is outside the day. */
export function nowPercent(ymd: string, now: number): number | null {
  const offset = now - dayStartMs(ymd);
  return offset >= 0 && offset < DAY_MS ? (offset / DAY_MS) * 100 : null;
}

export function isNowBlock(segment: CalendarSegment, now: number): boolean {
  return Date.parse(segment.opens_at) <= now && now < Date.parse(segment.closes_at);
}

/** The next block on the same row after this one, or null (ADR 0085 §9). */
export function nextBlock(row: CalendarRow, segment: CalendarSegment): CalendarSegment | null {
  return (
    row.segments
      .filter((other) => Date.parse(other.opens_at) >= Date.parse(segment.closes_at))
      .sort((a, b) => Date.parse(a.opens_at) - Date.parse(b.opens_at))[0] ?? null
  );
}

/** The block a row opens in Quick View: the one airing now, else the next to start, else the last of the day. */
export function defaultBlock(row: CalendarRow, now: number): CalendarSegment | null {
  const sorted = [...row.segments].sort((a, b) => Date.parse(a.opens_at) - Date.parse(b.opens_at));
  return sorted.find((segment) => isNowBlock(segment, now)) ?? sorted.find((segment) => Date.parse(segment.opens_at) > now) ?? sorted.at(-1) ?? null;
}

export type OverriddenLane = {
  id: string;
  name: string;
  priority: NowNextPriority;
  spans: Array<{ opens_at: string; closes_at: string; winners: string[] }>;
};

const RANK: Record<NowNextPriority, number> = { urgent: 4, high: 3, normal: 2, low: 1 };

/** One lane per overridden Program: its spans joined across blocks, touching spans merged, each naming who won. */
export function overriddenLanes(row: CalendarRow): OverriddenLane[] {
  const lanes = new Map<string, OverriddenLane>();
  const ordered = [...row.segments].sort((a, b) => Date.parse(a.opens_at) - Date.parse(b.opens_at));
  for (const segment of ordered) {
    const winners = segment.publications.map((publication) => publication.name);
    for (const item of segment.suppressed) {
      if (!item.spans) continue;
      const lane = lanes.get(item.id) ?? { id: item.id, name: item.name, priority: item.priority, spans: [] };
      lanes.set(item.id, lane);
      for (const span of item.spans) {
        const last = lane.spans.at(-1);
        if (last && Date.parse(last.closes_at) === Date.parse(span.opens_at)) {
          last.closes_at = span.closes_at;
          last.winners = [...new Set([...last.winners, ...winners])];
        } else {
          lane.spans.push({ ...span, winners });
        }
      }
    }
  }
  return [...lanes.values()].sort((a, b) => RANK[b.priority] - RANK[a.priority] || a.name.localeCompare(b.name));
}

/** Where the grid opens, as a share of its width: just before now on today, else 08:00. */
export function initialScrollPercent(ymd: string, now: number): number {
  const current = nowPercent(ymd, now);
  return current === null ? (8 / 24) * 100 : Math.max(0, current - (1 / 24) * 100);
}

/** `HH:MM`; the day's closing midnight reads "24:00" so a block never seems to end before it starts. */
export function clockLabel(iso: string, ymd: string, timeZone = DEFAULT_TIMEZONE): string {
  return Date.parse(iso) >= dayStartMs(ymd, timeZone) + DAY_MS ? "24:00" : formatClock(iso, timeZone);
}

/** "All day" when the range covers the whole day (ADR 0085 Rev.3), else `HH:MM–HH:MM` joined by `separator`. */
export function rangeLabel(opensAt: string, closesAt: string, ymd: string, separator = "–", timeZone = DEFAULT_TIMEZONE, allDay = "All day"): string {
  const start = dayStartMs(ymd, timeZone);
  if (Date.parse(opensAt) <= start && Date.parse(closesAt) >= start + DAY_MS) return allDay;
  return `${clockLabel(opensAt, ymd, timeZone)}${separator}${clockLabel(closesAt, ymd, timeZone)}`;
}

/** A window as Now & Next holds it, not clipped to one day. Only an end at midnight needs the day rules. */
export function windowLabel(opensAt: string, closesAt: string, timeZone: string, separator: string, allDay: string): string {
  if (formatClock(closesAt, timeZone) !== "00:00") return `${formatClock(opensAt, timeZone)}${separator}${formatClock(closesAt, timeZone)}`;
  return rangeLabel(opensAt, closesAt, utcToZonedParts(opensAt, timeZone).date, separator, timeZone, allDay);
}

/** "25 min", "2 h", "2 h 15 min". */
export function formatDuration(ms: number): string {
  const minutes = Math.max(0, Math.round(ms / 60_000));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

/** Edit Program with `returnTo`; a Program whose Schedule has ended opens read-only instead (ADR 0085 §9, ADR 0080 §4). */
export function programAction(publication: CalendarPublication, returnTo: string, now: number): { label: string; href: string } {
  const base = `/media-workspace/program/${publication.id}`;
  if (publication.schedule_ends_at && Date.parse(publication.schedule_ends_at) <= now) return { label: "View Program", href: base };
  return { label: "Edit Program", href: `${base}/edit?returnTo=${encodeURIComponent(returnTo)}` };
}
