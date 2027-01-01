import type { StagePreview } from "../preview/composition-preview.ts";
import type { Tr } from "./delivery-copy.ts";
import { nextAiring } from "./publish-outcome.ts";
import { DEFAULT_TIMEZONE, formatDmy, utcToZonedParts } from "./schedule.ts";
import type { PublicationSchedule } from "./types/index.ts";

/** When the content runs out by itself (ADR 0139): the latest Remove on time, but only when every item in
 *  every Zone has one. Core ends the Program at that time. */
export function contentEndsAt(zones: StagePreview["zones"]): string | null {
  const times = zones.flatMap((zone) => zone.items.map((item) => item.removeAt ?? null));
  if (times.length === 0) return null;
  return times.reduce((a, b) => (a && b ? (Date.parse(a) >= Date.parse(b) ? a : b) : null));
}

/** "17/12/2026 12:01" in the schedule's time zone, and whether the content is gone before the Program
 *  first airs. */
export type ContentEnd = { at: string; isBeforeStart: boolean };

/** `null` when the content outlasts the schedule, or never runs out. */
export function contentEnd(schedule: PublicationSchedule, endsAt: string | null, now: Date = new Date()): ContentEnd | null {
  if (!endsAt) return null;
  const end = Date.parse(endsAt);
  if (schedule.ends_at !== null && Date.parse(schedule.ends_at) <= end) return null;
  const { date, time } = utcToZonedParts(endsAt, schedule.timezone || DEFAULT_TIMEZONE);
  // A weekly Program can have started and still wait for its first day.
  const next = nextAiring(schedule, now);
  const isBeforeStart = !!next && !next.isNow && `${date} ${time}` <= `${next.date.split("/").reverse().join("-")} ${next.time}`;
  return { at: `${formatDmy(date)} ${time}`, isBeforeStart };
}

/** `schedule` as the screens play it: it stops when the content runs out, and airs nothing when that is before its next
 *  airing. */
export function untilContentEnds(schedule: PublicationSchedule, endsAt: string | null, now: Date = new Date()): PublicationSchedule {
  const end = contentEnd(schedule, endsAt, now);
  if (!end || !endsAt) return schedule;
  // Never before the start: Core refuses a range that ends first.
  const airsNothing = end.isBeforeStart || Date.parse(endsAt) < Date.parse(schedule.starts_at);
  return { ...schedule, ends_at: airsNothing ? schedule.starts_at : endsAt };
}

/** The one line the Programs list and Detail say in place of "no end date". */
export const contentEndLine = (end: ContentEnd, tr: Tr): string => tr(`จบเมื่อสื่อหมด ${end.at}`, `Ends when media runs out, ${end.at}`);
