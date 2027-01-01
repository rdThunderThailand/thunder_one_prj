import type { ChannelListItem } from "../channels/types/index.ts";
import { airingInterval, intersect, intervalText, mergeIntervals, type Interval } from "./day-timeline.ts";
import { OVERLAP_ORDER, overlapKind, shortNames, type LostTime, type OverlapGroup } from "./overlap-outcome.ts";
import { thai, type Tr } from "./delivery-copy.ts";
import { DEFAULT_TIMEZONE, formatDmy, utcToZonedParts } from "./schedule.ts";
import { upcomingDays } from "./schedule-airing.ts";
import { targetableChannels } from "./target-picker.ts";
import type { PublicationSchedule, ScheduleConflict } from "./types/index.ts";

// shortcut: a Program that airs on more days than this is read by its first ones; `isCertain` guards what is claimed
const DAYS_READ = 31;
const UNKNOWN: Loss = { isAll: false, hours: null, isNow: true };

/** `isNow`: the more important Program is on at this moment. */
export type Loss = LostTime & { isNow: boolean };

/** The screens that drop this Program for a more important one, and which Programs those are. */
export type LostScreens = Loss & { screens: string[]; by: string[] };

export type OverlapReading = {
  groups: OverlapGroup[];
  lost: LostScreens | null;
  /** Overlaps that never show, because a more important Program plays the whole time they last. */
  mootIds: ReadonlySet<string>;
};

/** `passed`: the minutes of the day already gone, 0 on a later day. */
type Day = { date: string; own: Interval; passed: number };
type Read = { schedule: PublicationSchedule; zone: string; days: Day[]; hasEveryDay: boolean };

function readDays(schedule: PublicationSchedule, now: Date): Read {
  const zone = schedule.timezone || DEFAULT_TIMEZONE;
  const { date: today, time } = utcToZonedParts(now.toISOString(), zone);
  const start = utcToZonedParts(schedule.starts_at, zone).date;
  const [hour, minute] = time.split(":").map(Number);
  const dates = upcomingDays(schedule, start > today ? start : today, DAYS_READ + 1);
  const days = dates.slice(0, DAYS_READ).flatMap((date) => {
    const own = airingInterval(schedule, date, zone);
    const passed = date === today ? hour * 60 + minute : 0;
    return own && own.to > passed ? [{ date, own, passed }] : [];
  });
  return { schedule, zone, days, hasEveryDay: dates.length <= DAYS_READ };
}

/** The parts of this Program's time on `day` that any of `conflicts` also airs. */
function sharedTime(day: Day, conflicts: readonly ScheduleConflict[], zone: string): Interval[] {
  return mergeIntervals(
    conflicts.flatMap((conflict) => {
      if (!conflict.recurrence) return [];
      const other = airingInterval({ ...conflict, recurrence: conflict.recurrence, timezone: conflict.timezone ?? zone }, day.date, zone);
      const shared = other && intersect(day.own, other);
      return shared ? [shared] : [];
    }),
  );
}

/** Whether the days read stand for all of them: there are no others, or these Programs keep going as long as this one. */
function isCertain({ schedule, hasEveryDay }: Read, conflicts: readonly ScheduleConflict[]): boolean {
  return (
    hasEveryDay ||
    conflicts.every(
      ({ ends_at, recurrence }) =>
        !(recurrence && "freq" in recurrence && recurrence.freq === "dates") &&
        (ends_at === null || (schedule.ends_at !== null && Date.parse(ends_at) >= Date.parse(schedule.ends_at))),
    )
  );
}

const isInside = (part: Interval, wholes: readonly Interval[]) => wholes.some((whole) => whole.from <= part.from && whole.to >= part.to);

/** How much of the time still to come `conflicts` take; null when what they took is over. */
function readLoss(read: Read | null, conflicts: readonly ScheduleConflict[], tr: Tr): Loss | null {
  if (!read || read.days.length === 0 || conflicts.some((conflict) => !conflict.recurrence)) return UNKNOWN;
  const days = read.days.map((day) => {
    const shared = sharedTime(day, conflicts, read.zone);
    const left = shared.filter((part) => part.to > day.passed);
    return {
      date: day.date,
      left,
      text: left.map((part) => intervalText(part, tr)).join(", "),
      hasPassedPart: left.length < shared.length,
      isAll: isInside({ from: Math.max(day.own.from, day.passed), to: day.own.to }, left),
      isNow: left.some((part) => part.from <= day.passed && day.passed < part.to),
    };
  });
  const lostDays = days.filter((day) => day.left.length > 0);
  if (lostDays.length === 0) return days.some((day) => day.hasPassedPart) && read.hasEveryDay ? null : { ...UNKNOWN, isNow: false };

  const certain = isCertain(read, conflicts);
  // Today can lose less than the other days only because part of it is over.
  const whole = days.length > 1 ? days.filter((day) => !day.hasPassedPart) : days;
  const isSameEveryDay = certain && whole.length > 0 && whole.every((day) => day.text !== "" && day.text === whole[0].text);
  const onlyDay = days.length > 1 && lostDays.length === 1 && read.hasEveryDay ? lostDays[0] : null;
  return {
    isAll: certain && days.every((day) => day.isAll),
    hours: isSameEveryDay ? whole[0].text : onlyDay ? `${formatDmy(onlyDay.date)} ${onlyDay.text}` : null,
    isNow: days[0].isNow,
  };
}

/**
 * What the overlaps Core reports mean for the picked screens: which screens, at what hours, and which overlaps never
 * show. `schedule` null or a Core that omits `device_ids` / `recurrence` claims no screen and no hour.
 */
export function readOverlaps(
  conflicts: readonly ScheduleConflict[],
  schedule: PublicationSchedule | null,
  reached: readonly ChannelListItem[],
  now: Date = new Date(),
  tr: Tr = thai,
): OverlapReading {
  const channels = targetableChannels(reached);
  const read = schedule && readDays(schedule, now);
  const isOn = (conflict: ScheduleConflict, channel: ChannelListItem) =>
    !conflict.device_ids || (!!channel.player && conflict.device_ids.includes(channel.player.id));

  const current = conflicts.filter((conflict) => readLoss(read, [conflict], tr) !== null);
  const losers = current.filter((conflict) => overlapKind(conflict) === "loses");

  const isMoot = (conflict: ScheduleConflict) => {
    const screens = channels.filter((channel) => isOn(conflict, channel));
    if (!read || screens.length === 0 || !conflict.recurrence) return false;
    return screens.every((channel) => {
      const above = losers.filter((loser) => isOn(loser, channel));
      if (above.length === 0 || !isCertain(read, above)) return false;
      const days = read.days.map((day) => ({ shared: sharedTime(day, [conflict], read.zone), lost: sharedTime(day, above, read.zone) }));
      return days.some((day) => day.shared.length > 0) && days.every((day) => day.shared.every((part) => isInside(part, day.lost)));
    });
  };
  const moot = current.filter((conflict) => overlapKind(conflict) !== "loses" && isMoot(conflict));
  const mootIds = new Set(moot.map((conflict) => conflict.publication_id));

  const lostScreens = channels.flatMap((channel) => {
    const above = losers.filter((loser) => isOn(loser, channel));
    const loss = above.length > 0 ? readLoss(read, above, tr) : null;
    return loss ? [{ name: channel.name, loss }] : [];
  });
  const hours = new Set(lostScreens.map(({ loss }) => loss.hours));
  const lost: LostScreens | null =
    lostScreens.length > 0
      ? {
          screens: lostScreens.map(({ name }) => name),
          by: losers.map((loser) => loser.name),
          isAll: lostScreens.every(({ loss }) => loss.isAll),
          hours: hours.size === 1 ? lostScreens[0].loss.hours : null,
          isNow: lostScreens.every(({ loss }) => loss.isNow),
        }
      : null;

  const groups = OVERLAP_ORDER.flatMap((kind): OverlapGroup[] => {
    const own = current.filter((conflict) => overlapKind(conflict) === kind && !mootIds.has(conflict.publication_id));
    if (own.length === 0) return [];
    const names = channels.filter((channel) => own.some((conflict) => isOn(conflict, channel))).map((channel) => channel.name);
    const isPartial = names.length > 0 && names.length < channels.length;
    const hasMoot = kind === "loses" && moot.length > 0;
    return [
      {
        kind,
        conflicts: hasMoot ? [...own, ...moot] : own,
        place: isPartial
          ? `${shortNames(names, "จอ", tr)} (${tr(`${names.length} จาก ${channels.length} จอ`, `${names.length} of ${channels.length} screens`)})`
          : null,
        by: hasMoot ? shortNames(own.map((conflict) => conflict.name), "Program", tr) : null,
      },
    ];
  });
  return { groups, lost, mootIds };
}
