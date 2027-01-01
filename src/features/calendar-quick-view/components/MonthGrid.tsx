"use client";

import { cn } from "@/lib/utils";
import {
  formatLongDate,
  formatWeekday,
  isSameMonth,
  isWeekend,
  monthGrid,
  WEEKDAY_SHORT,
} from "../domain/calendar-dates";
import type { CalendarSource } from "../domain/types";
import { layerColor, LAYERS, layersOn } from "./parts";

export function MonthGrid({
  month,
  today,
  source,
  onPick,
}: {
  /** Any day of the month to draw. */
  month: string;
  today: string;
  source?: CalendarSource;
  onPick: (day: string) => void;
}) {
  return (
    <div className="px-3 pb-2.5">
      <div className="grid grid-cols-7" aria-hidden>
        {WEEKDAY_SHORT.map((label, index) => (
          <span
            key={label}
            className={cn("figma-body-sm figma-snap py-0.5 text-center", index >= 5 ? "text-error" : "text-muted-foreground")}
          >
            {label}
          </span>
        ))}
      </div>
      {monthGrid(month).map((week) => (
        <div key={week[0]} className="mt-0.5 grid grid-cols-7">
          {week.map((day) => {
            const inMonth = isSameMonth(day, month);
            const isToday = day === today;
            const holiday = source?.holidays.find((item) => item.date === day);
            const layers = layersOn(source, day);
            const note = [
              holiday?.name,
              ...LAYERS.filter((layer) => layers.includes(layer.id)).map((layer) => `มี${layer.label}`),
            ].filter(Boolean);
            return (
              <button
                key={day}
                type="button"
                aria-current={isToday ? "date" : undefined}
                aria-label={[`วัน${formatWeekday(day)} ${formatLongDate(day)}`, ...note].join(", ")}
                title={holiday?.name}
                onClick={() => onPick(day)}
                className="group flex h-[38px] flex-col items-center pt-[2.5px] outline-none"
              >
                <span
                  className={cn(
                    "flex size-7 items-center justify-center rounded-full",
                    "group-focus-visible:ring-2 group-focus-visible:ring-primary group-focus-visible:ring-offset-1",
                    isToday
                      ? "figma-collapse bg-primary text-background"
                      : "figma-body-sm",
                    isToday
                      ? null
                      : !inMonth
                        ? "text-muted-foreground group-hover:bg-muted"
                        : holiday
                          ? "bg-error-muted text-error"
                          : isWeekend(day)
                            ? "text-error group-hover:bg-muted"
                            : "text-foreground group-hover:bg-muted",
                  )}
                >
                  <span className={isToday ? undefined : "figma-snap"}>{Number(day.slice(8))}</span>
                </span>
                <span className="mt-px flex h-1 gap-0.5">
                  {layers.map((layer) => (
                    <span key={layer} className={cn("size-1 rounded-full", layerColor(layer))} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
