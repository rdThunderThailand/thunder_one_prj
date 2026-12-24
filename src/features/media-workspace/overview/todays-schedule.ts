// ADR 0065 §3. Overview's today's-schedule panel is a fold of the Publications list alone —
// `media_publications_list` now carries the Schedule window, its zone, and the target split, so
// the panel resolves no per-Publication detail.
//
// Both halves live here rather than inline in the component because neither is exercisable from
// the browser: no Schedule in either database sits outside `Asia/Bangkok`, and no Publication
// targets Channels and Devices at once. The check file is the only proof those branches work.

import type { PublicationListItem } from "@/features/media-workspace/publications";
import { airsOn } from "../publications/schedule-airing.ts";
import { END_OF_DAY, utcToZonedParts } from "../publications/schedule.ts";

/** ADR 0031 permits a Schedule in any zone; rows written before that default to Bangkok. */
const FALLBACK_TIMEZONE = "Asia/Bangkok";

const ALL_DAY = "All day";

/** When the row airs today, read in the Schedule's own zone: "HH:MM", "All day", or null when it does not. */
export function scheduleTime(row: PublicationListItem, now = new Date()): string | null {
  if (!row.starts_at) return null;
  const timezone = row.timezone ?? FALLBACK_TIMEZONE;
  const today = utcToZonedParts(now.toISOString(), timezone).date;
  const start = utcToZonedParts(row.starts_at, timezone);
  const rule = row.recurrence;
  // A Core that does not send the recurrence yet: only the start is known.
  if (!rule) return start.date === today ? start.time : null;
  if (!airsOn({ starts_at: row.starts_at, ends_at: row.ends_at ?? null, timezone, recurrence: rule }, today)) return null;
  if ("freq" in rule) return rule.daily_start === "00:00" && rule.daily_end >= END_OF_DAY ? ALL_DAY : rule.daily_start;
  if (start.date === today && start.time !== "00:00") return start.time;
  const endsToday = row.ends_at && utcToZonedParts(row.ends_at, timezone).date === today;
  return endsToday ? "00:00" : ALL_DAY;
}

/** How many rows the panel draws; it counts the rest under them. */
export const SCHEDULE_PANEL_ROWS = 6;

/** Publications that air today **in the Schedule's own zone**, earliest first. All-day ones
 *  come last ("A" sorts after digits), so they never push a timed one out of the rows the panel draws. */
export function todaysSchedule(rows: PublicationListItem[], now = new Date()) {
  return rows
    .flatMap((row) => {
      const time = scheduleTime(row, now);
      return time ? [{ row, time }] : [];
    })
    .sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0));
}

/** `X Channels · Y Devices`, the vocabulary the Program cards on the same page already use.
 *  The panel counted every target as a Channel before ADR 0065 §3; this is the correction. */
export function targetSummary(summary: PublicationListItem["target_summary"]) {
  const parts = [];
  if (summary?.channels) parts.push(`${summary.channels} Channels`);
  if (summary?.devices) parts.push(`${summary.devices} Devices`);
  return parts.join(" · ") || "No targets";
}

export function scheduleDotClass(row: PublicationListItem) {
  return row.effective_status === "active" ? "bg-success" : "bg-primary";
}
