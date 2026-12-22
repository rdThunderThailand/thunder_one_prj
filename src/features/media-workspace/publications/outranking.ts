import type { Tr } from "./delivery-copy.ts";
import { airingInterval, intersect, intervalText } from "./day-timeline.ts";
import { shortNames } from "./overlap-outcome.ts";
import { ALL_DAY } from "./program-text.ts";
import { DEFAULT_TIMEZONE, utcToZonedParts } from "./schedule.ts";
import { PRIORITIES, type PublicationSchedule, type ScheduleConflict } from "./types/index.ts";

/** The more important Programs that have this Program's waiting screens right now, and on how many of them. */
export type Outranking = { programs: { name: string; hours: string }[]; screenCount: number };

/** The hours today that `conflict` shares with `schedule`, or null when it is not on at this moment. */
function sharedHoursNow(conflict: ScheduleConflict, schedule: PublicationSchedule, now: Date): string | null {
  if (!conflict.recurrence) return null;
  const zone = schedule.timezone || DEFAULT_TIMEZONE;
  const { date, time } = utcToZonedParts(now.toISOString(), zone);
  const [hour, minute] = time.split(":").map(Number);
  const at = hour * 60 + minute;
  const own = airingInterval(schedule, date, zone);
  const other = airingInterval({ ...conflict, recurrence: conflict.recurrence, timezone: conflict.timezone ?? zone }, date, zone);
  const shared = own && other && intersect(own, other);
  return shared && shared.from <= at && at < shared.to ? intervalText(shared) : null;
}

/** Null when no more important Program is on now, or Core is too old to say which screens and hours it has. */
export function readOutranking(
  conflicts: readonly ScheduleConflict[],
  schedule: PublicationSchedule,
  deviceIds: readonly string[],
  now: Date,
): Outranking | null {
  const airing = conflicts.flatMap((conflict) => {
    const hours = conflict.would_be_suppressed ? sharedHoursNow(conflict, schedule, now) : null;
    return hours ? [{ conflict, hours }] : [];
  });
  const programs = new Map<string, { name: string; hours: string }>();
  let screenCount = 0;
  for (const deviceId of deviceIds) {
    const above = airing.filter(({ conflict }) => conflict.device_ids?.includes(deviceId));
    if (above.length === 0) continue;
    screenCount += 1;
    // Only the most important one plays; the ones between it and this Program wait as well.
    const top = Math.max(...above.map(({ conflict }) => PRIORITIES.indexOf(conflict.priority)));
    for (const { conflict, hours } of above) {
      if (PRIORITIES.indexOf(conflict.priority) === top) programs.set(conflict.publication_id, { name: conflict.name, hours });
    }
  }
  return screenCount > 0 ? { programs: [...programs.values()], screenCount } : null;
}

/** Every waiting screen is taken: the cause is known, so the title says it. Otherwise the rest are still slow. */
export function outrankingText({ programs, screenCount }: Outranking, waitingCount: number, tr: Tr): { title: string; detail: string } {
  const th = shortNames(programs.map(({ name, hours }) => `“${name}” (วันนี้${hours === ALL_DAY ? ALL_DAY : ` ${hours}`})`), "Program");
  const shown = programs.slice(0, 3).map(({ name, hours }) => `“${name}” (today, ${hours === ALL_DAY ? "all day" : hours})`).join(", ");
  const en = programs.length > 3 ? `${shown} and ${programs.length - 3} more` : shown;
  const fix = tr("ถ้าอยากให้ Program นี้ได้เล่น ให้เปลี่ยนเวลาหรือเพิ่มความสำคัญ", "To let this Program play, change its time or raise its priority.");
  const rest = waitingCount - screenCount;
  if (rest === 0) {
    return {
      title: tr("ยังไม่ได้เล่น เพราะมี Program ที่สำคัญกว่า", "Not playing yet: a more important Program is on"),
      detail: `${tr(`ตอนนี้เป็นเวลาของ ${th}`, `It is time for ${en}.`)} ${fix}`,
    };
  }
  return {
    title: tr("ใช้เวลานานกว่าปกติ", "Taking longer than usual"),
    detail: tr(
      `ตอนนี้เป็นเวลาของ Program ที่สำคัญกว่าบน ${screenCount} จอ: ${th} ${fix} · อีก ${rest} จออาจมีไฟล์ใหญ่ หรือเน็ตช้า`,
      `More important Programs are on ${screenCount} of the screens: ${en}. ${fix} The other ${rest} may have large files or a slow network.`,
    ),
  };
}
