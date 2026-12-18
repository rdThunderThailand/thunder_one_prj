import type { ChannelListItem } from "../channels/types/index.ts";
import type { Tr } from "./delivery-copy.ts";
import { priorityLabel } from "./edit-copy.ts";
import { readOverlaps, type LostScreens } from "./overlap-reading.ts";
import { ALL_DAY } from "./program-text.ts";
import { targetableChannels } from "./target-picker.ts";
import type { PublicationSchedule, ScheduleConflict } from "./types/index.ts";

function losesText(lost: LostScreens | null, screenCount: number, tr: Tr): string {
  const isPartial = lost !== null && lost.screens.length < screenCount;
  const thPlace = isPartial ? `บน ${lost.screens.join(", ")} ` : "";
  const enPlace = isPartial ? ` on ${lost.screens.join(", ")}` : "";
  if (lost?.isAll) return tr(` Program นี้จะไม่ได้เล่น${thPlace || "เลย"}`.trimEnd(), ` — this Program will not play${enPlace || " at all"}`);
  if (lost?.hours) {
    const enHours = lost.hours.replace(ALL_DAY, "all day");
    return tr(` ${lost.hours} Program นี้จะไม่ได้เล่น${thPlace}`.trimEnd(), ` — this Program will not play ${enHours}${enPlace}`);
  }
  return tr(` Program นี้จะไม่ได้เล่น${thPlace}ช่วงที่เวลาทับกัน`, ` — this Program will not play${enPlace} while they overlap`);
}

/** The Edit dialog's line for each overlap still to come, read the way steps 4 and 5 read it (`readOverlaps`). */
export function editOverlapLines(
  conflicts: readonly ScheduleConflict[],
  schedule: PublicationSchedule | null,
  reached: readonly ChannelListItem[],
  tr: Tr,
  now: Date = new Date(),
): { id: string; text: string }[] {
  const screenCount = targetableChannels(reached).length;
  return conflicts.flatMap((conflict) => {
    const { groups, lost } = readOverlaps([conflict], schedule, reached, now);
    if (groups.length === 0) return [];
    const head = tr(`เวลาทับกับ “${conflict.name}” (${priorityLabel(conflict.priority, tr)})`, `Overlaps “${conflict.name}” (${conflict.priority})`);
    const effect = conflict.blocks
      ? tr(" ใช้จอเดียวกับ Program นี้ไม่ได้", " — cannot share a screen with this Program")
      : conflict.would_be_suppressed
        ? losesText(lost, screenCount, tr)
        : conflict.would_suppress
          ? tr(" Program นี้จะได้เล่นแทน", " — this Program would take over")
          : "";
    return [{ id: conflict.publication_id, text: head + effect }];
  });
}
