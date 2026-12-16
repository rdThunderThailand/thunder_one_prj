// Pure rules for a Playlist item's "Remove on" time (ADR 0139). The time is an absolute instant;
// the editor shows and takes it in Asia/Bangkok.

import { DEFAULT_TIMEZONE, END_OF_DAY, formatDmy, shiftYmd, utcToZonedParts, zonedToUtcIso } from "../publications/schedule.ts";
import type { DraftItem } from "./types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** A due item is already past its time; Core refuses to keep it, so a save drops it first. */
export function isDue(removeAt: string | undefined, now: number): boolean {
  return removeAt !== undefined && Date.parse(removeAt) <= now;
}

export function dropDue(items: DraftItem[], now: number): { items: DraftItem[]; droppedKeys: string[] } {
  const kept = items.filter((item) => !isDue(item.removeAt, now));
  return { items: kept, droppedKeys: items.filter((item) => isDue(item.removeAt, now)).map((item) => item.key) };
}

/** Set, changed or cleared on a row both lists share, or a new row that arrives with a date. A row that
 *  only left the list is not a date change. */
export function hasRemoveOnChange(before: DraftItem[], after: DraftItem[]): boolean {
  const was = new Map(before.map((item) => [item.key, item.removeAt]));
  return after.some((item) => was.get(item.key) !== item.removeAt);
}

/** The latest time in the list when every item has one; `null` otherwise, and for an empty list. */
export function lastRemoveAtWhenAllSet(items: DraftItem[]): string | null {
  if (items.length === 0 || items.some((item) => !item.removeAt)) return null;
  return items.map((item) => item.removeAt!).reduce((a, b) => (Date.parse(a) >= Date.parse(b) ? a : b));
}

export function todayBangkok(now: number): string {
  return utcToZonedParts(new Date(now).toISOString(), DEFAULT_TIMEZONE).date;
}

/** Ticking the box starts 30 days from today at 23:59. */
export function defaultRemoveAt(now: number): string {
  return zonedToUtcIso(shiftYmd(todayBangkok(now), 30), END_OF_DAY, DEFAULT_TIMEZONE);
}

export function removeAtParts(iso: string): { date: string; time: string } {
  return utcToZonedParts(iso, DEFAULT_TIMEZONE);
}

/** `null` when the picked date and time is not after `now`. */
export function futureRemoveAt(date: string, time: string, now: number): string | null {
  const iso = zonedToUtcIso(date, time, DEFAULT_TIMEZONE);
  return Date.parse(iso) > now ? iso : null;
}

/** "31 Dec, 18:00"; the year only when it is not the current one. */
export function formatRemoveShort(iso: string, now: number): string {
  const { date, time } = removeAtParts(iso);
  const [year, month, day] = date.split("-");
  const yearPart = year === todayBangkok(now).slice(0, 4) ? "" : ` ${year}`;
  return `${Number(day)} ${MONTHS[Number(month) - 1]}${yearPart}, ${time}`;
}

/** "31/12/2026 18:00" */
export function formatRemoveFull(iso: string): string {
  const { date, time } = removeAtParts(iso);
  return `${formatDmy(date)} ${time}`;
}
