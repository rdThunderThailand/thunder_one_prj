"use client";

import { useMemo } from "react";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../delivery-copy";
import { buildDayTimeline, clock, placeInView, tickLeft, type Interval, type TimelineRow } from "../day-timeline";
import { overlapEffect } from "../overlap-outcome";
import type { OverlapReading } from "../overlap-reading";
import { priorities } from "../mock-data";
import { formatDmy } from "../schedule";
import type { Priority, PublicationSchedule, ScheduleConflict } from "../types";
import { PRIORITY_STYLES } from "./now-next/UpNextTimeline";

const ROW_CLASS = "grid grid-cols-[minmax(0,6rem)_minmax(0,1fr)_4.5rem] items-center gap-2 sm:grid-cols-[minmax(0,9rem)_minmax(0,1fr)_4.5rem] sm:gap-3";

/** Step 4 tr("ตารางเวลา", "Schedule"): this Program beside the ones it overlaps, on the first day they meet. Core only
 *  reports overlapping Programs, so the copy never claims to list everything on the screen. */
export function ReviewTimeline({
  name,
  priority,
  schedule,
  conflicts,
  overlaps: reading,
  isChecked,
}: {
  name: string;
  priority: Priority;
  schedule: PublicationSchedule | null;
  conflicts: ScheduleConflict[];
  overlaps: OverlapReading;
  /** False while the overlap check is running or failed. */
  isChecked: boolean;
}) {
  const locale = useAppLocale();
  const tr = trFor(locale);
  const timeline = useMemo(
    () => (schedule ? buildDayTimeline({ name: name || trFor(locale)("Program นี้", "This Program"), priority, schedule }, conflicts, undefined, reading.mootIds, trFor(locale)) : null),
    [name, priority, schedule, conflicts, reading, locale],
  );

  if (!timeline) {
    return (
      <div>
        <h2 className="text-base font-semibold text-foreground">{tr("ตารางเวลา", "Schedule")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{tr("ตั้งเวลาในขั้น 3 ก่อน จึงจะเห็นตารางเวลา", "Set the time in step 3 to see the schedule")}</p>
      </div>
    );
  }

  const { self, others, view, ticks, overlaps } = timeline;
  const lineOf = ({ kind, hours }: (typeof overlaps)[number]) => {
    const text = overlapEffect(reading.groups.find((group) => group.kind === kind) ?? { kind, place: null, by: null }, { isAll: false, hours }, tr);
    return kind === "loses" ? text : tr(`${hours} ${text}`, `${hours}: ${text}`);
  };
  const day = tr(`วันที่ ${formatDmy(timeline.date)}`, `On ${formatDmy(timeline.date)}`);

  return (
    <div className="min-w-0">
      <h2 className="text-base font-semibold text-foreground">{tr("ตารางเวลา", "Schedule")}</h2>
      <p className="mt-0.5 text-sm text-muted-foreground">
        {others.length > 0 ? tr(`${day} เทียบกับ Program ที่เวลาทับกัน`, `${day}, next to the Programs it overlaps`) : isChecked && conflicts.length === 0 ? tr(`${day} ไม่มี Program อื่นที่เวลาทับกัน`, `${day}, no other Program overlaps`) : day}
      </p>
      <div className="mt-3 rounded-xl border border-border px-4 py-2 text-sm">
        <div className={`${ROW_CLASS} py-2 text-xs text-muted-foreground`}>
          <span>{tr("ชื่อ Program", "Program")}</span>
          <div className="@container relative h-4">
            {ticks.map((tick, index) => (
              <span
                key={tick}
                className={`absolute ${index === 0 ? "" : tick === view.to ? "-translate-x-full" : "-translate-x-1/2"} ${index > 0 && index < ticks.length - 1 ? "hidden @[9rem]:inline" : ""}`}
                style={{ left: tickLeft(tick, view) }}
              >
                {clock(tick)}
              </span>
            ))}
          </div>
          <span>{tr("ความสำคัญ", "Priority")}</span>
        </div>
        {[self, ...others].map((row) => (
          <Row
            key={row.id}
            row={row}
            isSelf={row === self}
            own={self.interval}
            view={view}
            ticks={ticks}
          />
        ))}
      </div>
      {overlaps.map((overlap) => (
        <p
          key={`${overlap.kind}-${overlap.hours}`}
          className="mt-3 text-sm text-foreground"
        >
          {lineOf(overlap)}
        </p>
      ))}
    </div>
  );
}

function Row({ row, isSelf, own, view, ticks }: { row: TimelineRow; isSelf: boolean; own: Interval; view: Interval; ticks: number[] }) {
  return (
    <div className={`${ROW_CLASS} border-t border-border`}>
      <div className="min-w-0 py-2">
        <p
          className={`line-clamp-2 break-words font-semibold ${isSelf ? "text-primary" : "text-foreground"}`}
          title={row.name}
        >
          {row.name}
        </p>
        <p className="text-xs text-muted-foreground">{row.hours}</p>
      </div>
      <div
        aria-hidden
        className="relative h-full min-h-12"
      >
        <span
          className="absolute inset-y-0 bg-accent"
          style={placeInView(own, view)}
        />
        {ticks.map((tick) => (
          <span
            key={tick}
            className="absolute inset-y-0 w-px bg-border"
            style={{ left: tickLeft(tick, view) }}
          />
        ))}
        <span
          className={`absolute top-1/2 h-5 min-w-1 -translate-y-1/2 rounded ${isSelf ? "bg-primary" : "bg-muted-foreground/60"}`}
          style={placeInView(row.interval, view)}
        />
      </div>
      <PriorityPill priority={row.priority} />
    </div>
  );
}

function PriorityPill({ priority }: { priority: Priority }) {
  const tr = trFor(useAppLocale());
  const style = PRIORITY_STYLES[priority];
  const level = priorities.find((item) => item.id === priority);
  return (
    <span className={`inline-flex items-center gap-1.5 justify-self-start rounded-full border px-2 py-0.5 text-xs font-semibold ${style.block}`}>
      <span className={`h-2 w-2 rounded-full ${style.dot}`} />
      {level ? tr(level.label, level.labelEn) : style.label}
    </span>
  );
}
