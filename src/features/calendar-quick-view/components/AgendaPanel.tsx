"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { CalendarDays, ChevronLeft, ChevronRight, ExternalLink, Plus, Settings2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  addDays,
  formatAgendaDay,
  formatLongDate,
  formatShortDate,
  formatWeekday,
  formatWeekRange,
  overlappingIds,
  WEEKDAY_SHORT,
  weekOf,
} from "../domain/calendar-dates";
import type { CalendarLayer, CalendarSource } from "../domain/types";
import { EventRow, TaskRow } from "./AgendaRows";
import { CalButton, layerColor, LAYERS, layersOn, SampleBadge } from "./parts";

const NOT_AVAILABLE = "ยังไม่เปิดให้ใช้งาน";
const NO_CONNECT = "ยังไม่เปิดให้เชื่อมต่อ";

export function AgendaPanel({
  date,
  today,
  source,
  onDateChange,
  onCreate,
}: {
  date: string;
  today: string;
  source?: CalendarSource;
  onDateChange: (date: string) => void;
  onCreate: () => void;
}) {
  const [mode, setMode] = useState<"day" | "week">("day");
  const [hidden, setHidden] = useState<CalendarLayer[]>([]);
  const connection = source?.connection ?? null;
  const step = mode === "week" ? 7 : 1;
  const week = weekOf(date);
  const countedDays = mode === "week" ? week : [date];

  function countOf(layer: CalendarLayer): number | string {
    if (!source) return "—";
    return layer === "task"
      ? source.tasks.filter((task) => countedDays.includes(task.date)).length
      : source.events.filter((event) => event.layer === layer && countedDays.includes(event.date)).length;
  }

  return (
    <>
      <header className="shrink-0 px-5 pb-3 pt-4">
        <div className="flex h-8 items-center gap-2">
          <CalendarDays size={20} strokeWidth={2} aria-hidden />
          <Dialog.Title className="figma-heading flex-1">ปฏิทิน</Dialog.Title>
          {source?.isSample ? <SampleBadge /> : null}
          <Dialog.Close asChild>
            <CalButton variant="ghost" size="icon" aria-label="ปิด">
              <X size={16} strokeWidth={2} aria-hidden />
            </CalButton>
          </Dialog.Close>
        </div>
        <div className="mt-3 flex h-9 items-center gap-1">
          <CalButton variant="outline" className="min-w-12" onClick={() => onDateChange(today)}>
            วันนี้
          </CalButton>
          <CalButton
            variant="ghost"
            size="icon"
            aria-label={mode === "week" ? "สัปดาห์ก่อนหน้า" : "วันก่อนหน้า"}
            onClick={() => onDateChange(addDays(date, -step))}
          >
            <ChevronLeft size={16} strokeWidth={2} aria-hidden />
          </CalButton>
          <p className="figma-collapse min-w-[104px] whitespace-nowrap text-center" aria-live="polite">
            {mode === "week"
              ? formatWeekRange(date)
              : `${formatWeekday(date)} ${formatShortDate(date)} ${formatLongDate(date).slice(-4)}`}
          </p>
          <CalButton
            variant="ghost"
            size="icon"
            aria-label={mode === "week" ? "สัปดาห์ถัดไป" : "วันถัดไป"}
            onClick={() => onDateChange(addDays(date, step))}
          >
            <ChevronRight size={16} strokeWidth={2} aria-hidden />
          </CalButton>
          <div className="ml-3.5 flex h-9 shrink-0 rounded-lg bg-muted p-1" role="group" aria-label="มุมมอง">
            {(["day", "week"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={mode === option}
                onClick={() => setMode(option)}
                className={cn(
                  "figma-label h-7 rounded-md px-3 text-[14px]! leading-[20px]! font-medium! outline-none focus-visible:ring-2 focus-visible:ring-primary",
                  mode === option ? "bg-background text-foreground shadow-panel" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {option === "day" ? "วัน" : "สัปดาห์"}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="grid h-[72px] shrink-0 grid-cols-7 gap-1 border-b border-hairline px-5 pb-[11px]">
        {week.map((day, index) => {
          const selected = day === date;
          return (
            <button
              key={day}
              type="button"
              aria-pressed={selected}
              aria-current={day === today ? "date" : undefined}
              aria-label={`วัน${formatWeekday(day)} ${formatLongDate(day)}`}
              onClick={() => onDateChange(day)}
              className={cn(
                "flex h-[60px] flex-col items-center rounded-[8px] pt-1 outline-none focus-visible:ring-2 focus-visible:ring-primary",
                selected ? "bg-primary text-background" : "hover:bg-muted",
              )}
            >
              <span className={cn("figma-body-sm figma-snap", !selected && "text-muted-foreground")}>{WEEKDAY_SHORT[index]}</span>
              <span className="figma-collapse mt-0.5">{Number(day.slice(8))}</span>
              <span className="mt-px flex h-[5px] gap-[3px]">
                {layersOn(source, day).map((layer) => (
                  <span
                    key={layer}
                    className={cn("size-[5px] rounded-full", selected ? "bg-background" : layerColor(layer))}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex shrink-0 gap-2 border-b border-hairline px-5 pb-3 pt-[13px]" role="group" aria-label="ชั้นข้อมูล">
        {LAYERS.map((layer) => {
          const on = !hidden.includes(layer.id);
          return (
            <button
              key={layer.id}
              type="button"
              aria-pressed={on}
              onClick={() => setHidden(on ? [...hidden, layer.id] : hidden.filter((id) => id !== layer.id))}
              className={cn(
                "figma-body-sm figma-snap-box-thai font-medium! flex h-7 items-center gap-1.5 rounded-full pl-2.5 pr-[11px] outline-none focus-visible:ring-2 focus-visible:ring-primary",
                on ? "bg-muted" : "text-muted-foreground line-through ring-1 ring-inset ring-border",
              )}
            >
              <span className={cn("size-2 rounded-full", layer.color, !on && "opacity-40")} />
              {layer.label}
              <span className="font-normal text-muted-foreground">{countOf(layer.id)}</span>
            </button>
          );
        })}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {source && connection ? (
          <Agenda
            source={source}
            days={mode === "week" ? week : [date, addDays(date, 1)]}
            today={today}
            hidden={hidden}
          />
        ) : (
          <NotConnected isSample={source?.isSample} />
        )}
      </div>

      {connection ? (
        <div className="flex h-[45px] shrink-0 items-center gap-1.5 border-t border-hairline pl-5 pr-3">
          <span className="size-1.5 rounded-full bg-success" />
          <p className="figma-body-sm figma-snap flex-1 text-muted-foreground">
            เชื่อมกับ {connection.provider} · ซิงก์ล่าสุด {connection.syncedAt}
          </p>
          <CalButton variant="link" disabled title={NOT_AVAILABLE}>
            <Settings2 size={16} strokeWidth={2} className="text-foreground" aria-hidden />
            จัดการการเชื่อมต่อ
          </CalButton>
        </div>
      ) : null}

      <footer className="flex h-[69px] shrink-0 items-start gap-[34px] border-t border-border px-5 pt-3">
        <CalButton variant="link" disabled title={NOT_AVAILABLE} className="mt-1">
          เปิดปฏิทินเต็ม
          <ExternalLink size={16} strokeWidth={2} className="text-foreground" aria-hidden />
        </CalButton>
        <CalButton
          variant="primary"
          size="lg"
          disabled={!connection}
          title={connection ? undefined : "เชื่อมปฏิทินก่อนจึงจะสร้างการประชุมได้"}
          onClick={onCreate}
        >
          <Plus size={16} strokeWidth={2} aria-hidden />
          สร้างการประชุม
        </CalButton>
      </footer>
    </>
  );
}

function Agenda({
  source,
  days,
  today,
  hidden,
}: {
  source: CalendarSource;
  days: string[];
  today: string;
  hidden: CalendarLayer[];
}) {
  const overlaps = overlappingIds(source.events);
  const groups = days
    .map((day) => ({
      day,
      items: [
        ...source.events
          .filter((event) => event.date === day && !hidden.includes(event.layer))
          .map((event) => ({ kind: "event" as const, at: event.start, event })),
        ...source.tasks
          .filter((task) => task.date === day && !hidden.includes("task"))
          .map((task) => ({ kind: "task" as const, at: task.due, task })),
      ].sort((a, b) => a.at.localeCompare(b.at)),
    }))
    .filter((group) => group.items.length > 0);

  if (groups.length === 0) {
    return (
      <p className="figma-body flex h-full items-center justify-center text-muted-foreground">
        {hidden.length > 0
          ? "ไม่มีรายการในชั้นข้อมูลที่เลือก"
          : days.length === 2 && days[0] === today
            ? "ไม่มีนัดหมายวันนี้"
            : "ไม่มีนัดหมาย"}
      </p>
    );
  }

  return (
    <div className="w-[418px] max-w-full py-3 pl-5">
      {groups.map((group) => (
        <section key={group.day}>
          <h3 className="figma-section pb-1 pt-2 text-muted-foreground">{formatAgendaDay(group.day, today)}</h3>
          <ul className="divide-y divide-hairline">
            {group.items.map((item) =>
              item.kind === "event" ? (
                <EventRow key={item.event.id} event={item.event} overlaps={overlaps.has(item.event.id)} />
              ) : (
                <TaskRow key={item.task.id} task={item.task} />
              ),
            )}
          </ul>
        </section>
      ))}
    </div>
  );
}

function NotConnected({ isSample }: { isSample?: boolean }) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center px-11 py-8">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted">
        <CalendarDays size={24} strokeWidth={2} aria-hidden />
      </span>
      <h3 className="figma-card-title mt-4">ยังไม่ได้เชื่อมปฏิทิน</h3>
      <p className="figma-body-sm figma-snap mt-1.5 text-center text-muted-foreground">
        เชื่อม Google Calendar หรือ Outlook เพื่อดูปฏิทินส่วนตัวของคุณ
        <br />
        และสร้างหรือตอบรับการประชุมได้จาก ThunderOne
      </p>
      <div className="mt-4 flex w-full flex-col gap-2">
        {["Google Calendar", "Outlook"].map((provider) => (
          <CalButton key={provider} variant="outline" size="lg" disabled title={NO_CONNECT}>
            <CalendarDays size={16} strokeWidth={2} aria-hidden />
            เชื่อม {provider}
          </CalButton>
        ))}
      </div>
      <div className="relative mt-4 w-full text-center text-muted-foreground">
        <p className="figma-body-sm figma-snap whitespace-nowrap">
          ปฏิทินบริษัทและงานที่ครบกำหนดจะแสดงได้หลังเชื่อมต่อ{isSample ? " · ข้อมูลตัวอย่าง" : ""}
        </p>
        <p className="figma-body-sm font-medium! absolute inset-x-0 top-full">{NO_CONNECT}</p>
      </div>
    </div>
  );
}
