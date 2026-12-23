"use client";

import { useState } from "react";
import { ChevronRight, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatShortDate, monthGrid, monthStart } from "../domain/calendar-dates";
import type { CalendarSource } from "../domain/types";
import { MonthGrid } from "./MonthGrid";
import { MonthHeader } from "./MonthHeader";
import { CalButton, layerColor, layersOn, SampleBadge } from "./parts";

export function PopoverPanel({
  today,
  source,
  onPickDay,
  onCreate,
}: {
  today: string;
  source?: CalendarSource;
  onPickDay: (day: string) => void;
  onCreate: () => void;
}) {
  const [month, setMonth] = useState(today);
  const lastDay = monthGrid(month).at(-1)![6];
  // As drawn: the shown month plus the next month's first days at the end of the grid.
  const holidays = source?.holidays.filter((item) => item.date >= monthStart(month) && item.date <= lastDay);
  const events = source?.events.filter((event) => event.date === today).length ?? 0;
  const tasks = source?.tasks.filter((task) => task.date === today).length ?? 0;
  const connected = Boolean(source?.connection);

  return (
    <>
      <MonthHeader month={month} today={today} onChange={setMonth} />
      <MonthGrid month={month} today={today} source={source} onPick={onPickDay} />
      <section className="flex flex-col gap-1.5 border-t border-hairline px-4 py-2.5">
        <div className="flex h-6 items-center justify-between">
          <h3 className="figma-section text-muted-foreground">วันหยุดเดือนนี้</h3>
          {source?.isSample ? <SampleBadge /> : null}
        </div>
        {holidays?.length ? (
          holidays.map((holiday) => (
            <p key={holiday.date} className="figma-body-sm flex items-center">
              <span className="mr-2 size-1.5 rounded-full bg-error" />
              <span className="figma-body-sm figma-snap font-medium! w-14">{formatShortDate(holiday.date)}</span>
              <span className="figma-snap">{holiday.name}</span>
            </p>
          ))
        ) : (
          <p className="figma-body-sm figma-snap text-muted-foreground">
            {source ? "ไม่มีวันหยุด" : "ยังไม่มีข้อมูลวันหยุด"}
          </p>
        )}
      </section>
      <section className="flex items-center gap-2 border-t border-hairline px-4 py-2">
        {connected ? (
          <>
            <p className="figma-body-sm figma-snap font-medium!">
              วันนี้: {events} นัด · {tasks} งาน
            </p>
            <span className="flex gap-1.5" aria-hidden>
              {layersOn(source, today).map((layer) => (
                <span key={layer} className={cn("size-1.5 rounded-full", layerColor(layer))} />
              ))}
            </span>
          </>
        ) : (
          <p className="figma-body-sm figma-snap font-medium! text-muted-foreground">วันนี้: ยังไม่ได้เชื่อมปฏิทิน</p>
        )}
      </section>
      <footer className="flex items-center gap-[26px] border-t border-border px-2 pb-2.5 pt-2">
        <CalButton
          variant="link"
          disabled={!connected}
          title={connected ? undefined : "เชื่อมปฏิทินก่อนจึงจะสร้างการประชุมได้"}
          onClick={onCreate}
        >
          <Plus size={16} strokeWidth={2} className="text-foreground" aria-hidden />
          สร้างการประชุม
        </CalButton>
        <CalButton variant="primary" onClick={() => onPickDay(today)}>
          ดูรายละเอียด
          <ChevronRight size={16} strokeWidth={2} aria-hidden />
        </CalButton>
      </footer>
    </>
  );
}
