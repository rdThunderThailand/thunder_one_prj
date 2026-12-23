"use client";

import { useId, useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as Popover from "@radix-ui/react-popover";
import { CalendarDays, ChevronDown, ChevronLeft, Clock, Search, Sparkles, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatLongDate, formatWeekday } from "../domain/calendar-dates";
import type { CalendarSource, MeetingDraft } from "../domain/types";
import { MonthGrid } from "./MonthGrid";
import { MonthHeader } from "./MonthHeader";
import { Avatar, CalButton, SampleBadge, Tag } from "./parts";

const EQUIPMENT = ["จอ", "ไมค์", "กล้องประชุม"];
const HALF_HOURS = Array.from(
  { length: 48 },
  (_, index) => `${String(Math.floor(index / 2)).padStart(2, "0")}:${index % 2 ? "30" : "00"}`,
);
const FIELD = "w-full rounded-md border border-border bg-card px-3 figma-label text-[14px]! leading-[20px]! font-normal! outline-none";
const FOCUS_WITHIN = "focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-1";
const FOCUS_VISIBLE = "focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1";

export function CreateMeetingPanel({
  date,
  today,
  source,
  onBack,
}: {
  date: string;
  today: string;
  source?: CalendarSource;
  onBack: () => void;
}) {
  const [draft, setDraft] = useState<MeetingDraft>(
    source?.draft ?? {
      title: "",
      date,
      start: "09:00",
      end: "10:00",
      attendees: [],
      type: "online",
      equipment: [],
      calendar: "personal",
      details: "",
    },
  );
  const id = useId();
  const patch = (next: Partial<MeetingDraft>) => setDraft((current) => ({ ...current, ...next }));
  const isCompany = draft.calendar === "company";

  function changeStart(start: string) {
    const end = draft.end > start ? draft.end : HALF_HOURS[HALF_HOURS.indexOf(start) + 1];
    patch({ start, end, conflict: undefined });
  }

  return (
    <>
      <header className="flex h-[61px] shrink-0 items-center gap-2 border-b border-border pl-3 pr-5">
        <CalButton variant="ghost" size="icon" aria-label="กลับไปปฏิทิน" onClick={onBack}>
          <ChevronLeft size={16} strokeWidth={2} aria-hidden />
        </CalButton>
        <Dialog.Title className="figma-heading flex-1">สร้างการประชุม</Dialog.Title>
        {source?.isSample ? <SampleBadge /> : null}
        <Dialog.Close asChild>
          <CalButton variant="ghost" size="icon" aria-label="ปิด">
            <X size={16} strokeWidth={2} aria-hidden />
          </CalButton>
        </Dialog.Close>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pb-2 pt-3 pl-5 *:w-[398px] *:max-w-[calc(100%-10px)] *:shrink-0">
        <Field label="ชื่อการประชุม" htmlFor={`${id}-title`}>
          <input
            id={`${id}-title`}
            value={draft.title}
            onChange={(event) => patch({ title: event.target.value })}
            className={cn(FIELD, FOCUS_VISIBLE, "h-9")}
          />
        </Field>

        <Field label="วันที่">
          <DateField value={draft.date} today={today} onChange={(next) => patch({ date: next, conflict: undefined })} />
        </Field>

        <Field label="เวลาเริ่ม – สิ้นสุด">
          <div className="flex items-center gap-2">
            <TimeField label="เวลาเริ่ม" value={draft.start} options={HALF_HOURS.slice(0, -1)} onChange={changeStart} />
            <span className="figma-body w-[9px] text-center text-muted-foreground">–</span>
            <TimeField
              label="เวลาสิ้นสุด"
              value={draft.end}
              options={HALF_HOURS.filter((time) => time > draft.start)}
              onChange={(end) => patch({ end, conflict: undefined })}
            />
          </div>
        </Field>

        <Field label="ผู้เข้าร่วม">
          {draft.attendees.length > 0 ? (
            <ul className="mb-2 flex flex-wrap gap-1.5">
              {draft.attendees.map((person) => (
                <li key={person.id} className="figma-body-sm figma-snap-box-thai flex h-[26px] items-center gap-1.5 rounded-full bg-muted pl-0.5 pr-2">
                  <Avatar className="size-[18px]">{person.initials}</Avatar>
                  {person.name}
                  <button
                    type="button"
                    aria-label={`นำ ${person.name} ออก`}
                    onClick={() => patch({ attendees: draft.attendees.filter((item) => item.id !== person.id) })}
                    className={cn("rounded-full outline-none", FOCUS_VISIBLE)}
                  >
                    <X size={12} strokeWidth={2} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <div className={cn(FIELD, "flex h-9 items-center gap-2")} title="ยังไม่เปิดให้ค้นหารายชื่อ">
            <Search size={16} strokeWidth={2} className="shrink-0 text-muted-foreground" aria-hidden />
            <input
              disabled
              aria-label="ค้นหาผู้เข้าร่วม (ยังไม่เปิดให้ใช้งาน)"
              placeholder="ค้นหาชื่อหรืออีเมล..."
              className="min-w-0 flex-1 cursor-not-allowed bg-transparent placeholder:text-muted-foreground"
            />
          </div>
        </Field>

        <Field label="ประเภท">
          <div className="flex gap-6" role="radiogroup" aria-label="ประเภท">
            {(["online", "room"] as const).map((type) => (
              <label key={type} className="figma-label flex h-5 cursor-pointer items-center gap-2 text-[14px]! leading-5! font-normal!">
                <input
                  type="radio"
                  name={`${id}-type`}
                  checked={draft.type === type}
                  onChange={() => patch({ type })}
                  className={cn(
                    "size-4 appearance-none rounded-full border border-primary p-0.5 outline-none checked:bg-primary checked:bg-clip-content",
                    FOCUS_VISIBLE,
                  )}
                />
                {type === "online" ? "ออนไลน์" : "ห้องประชุม"}
              </label>
            ))}
          </div>
          {draft.type === "room" ? (
            <BotBooking draft={draft} isSample={source?.isSample} onEquipmentChange={(equipment) => patch({ equipment })} />
          ) : null}
        </Field>

        <Field label="ปฏิทิน" htmlFor={`${id}-calendar`}>
          <div className={cn(FIELD, FOCUS_WITHIN, "relative flex h-9 items-center justify-between")}>
            {isCompany ? "บริษัท (ส่งขออนุมัติ)" : "ส่วนตัว"}
            <ChevronDown size={16} strokeWidth={2} aria-hidden />
            <select
              id={`${id}-calendar`}
              value={draft.calendar}
              onChange={(event) => patch({ calendar: event.target.value === "company" ? "company" : "personal" })}
              className="absolute inset-0 cursor-pointer opacity-0"
            >
              <option value="personal">ส่วนตัว</option>
              <option value="company">บริษัท (ส่งขออนุมัติ)</option>
            </select>
          </div>
          {isCompany ? (
            <p className="figma-body-sm figma-snap mt-1 text-muted-foreground">
              กิจกรรมบริษัทจะเข้าสู่ workflow ผู้บริหารเพื่ออนุมัติก่อนเผยแพร่
            </p>
          ) : null}
        </Field>

        <div>
          <div className="flex h-8 items-center">
            <label htmlFor={`${id}-details`} className="figma-body-sm figma-snap font-medium!">
              รายละเอียด <span className="figma-body-sm ml-0.5 text-muted-foreground">(ไม่บังคับ)</span>
            </label>
            <CalButton variant="ghost" disabled title="ยังไม่เปิดให้ใช้งาน" className="ml-[18px]">
              <Sparkles size={16} strokeWidth={2} aria-hidden />
              ให้ AI ช่วยร่างรายละเอียด
            </CalButton>
          </div>
          <textarea
            id={`${id}-details`}
            value={draft.details}
            onChange={(event) => patch({ details: event.target.value })}
            className={cn(FIELD, FOCUS_VISIBLE, "mt-1 block h-[52px] resize-none pb-0 pt-[7px]")}
          />
        </div>

        {draft.conflict ? (
          <div className="flex h-[62px] items-center gap-2 rounded-[8px] bg-warning-muted px-3">
            <TriangleAlert size={16} strokeWidth={2} className="shrink-0" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="figma-body-sm figma-snap font-medium!">{draft.conflict.message}</p>
              <p className="figma-body-sm figma-snap mt-0.5 text-muted-foreground">
                ช่วงที่ทุกคนว่าง: {draft.conflict.start}–{draft.conflict.end}
                {source?.isSample ? " · ข้อมูลตัวอย่าง" : ""}
              </p>
            </div>
            <CalButton
              variant="outline"
              onClick={() =>
                patch({ start: draft.conflict!.start, end: draft.conflict!.end, conflict: undefined })
              }
            >
              ใช้เวลานี้
            </CalButton>
          </div>
        ) : null}
      </div>

      <footer className="flex h-[69px] shrink-0 items-start gap-2 border-t border-border px-5 pt-3">
        <p id={`${id}-unavailable`} className="figma-body-sm figma-snap mt-2.5 flex-1 text-muted-foreground">
          {isCompany ? "ยังไม่เปิดให้ส่งขออนุมัติ" : "ยังไม่เปิดให้สร้างการประชุม"}
        </p>
        <CalButton variant="outline" size="lg" onClick={onBack}>
          ยกเลิก
        </CalButton>
        <CalButton variant="primary" size="lg" disabled aria-describedby={`${id}-unavailable`}>
          {isCompany ? "ส่งขออนุมัติ" : "สร้าง"}
        </CalButton>
      </footer>
    </>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div>
      {htmlFor ? (
        <label htmlFor={htmlFor} className="figma-body-sm figma-snap font-medium! mb-1 block">
          {label}
        </label>
      ) : (
        <p className="figma-body-sm figma-snap font-medium! mb-1">{label}</p>
      )}
      {children}
    </div>
  );
}

function DateField({
  value,
  today,
  onChange,
}: {
  value: string;
  today: string;
  onChange: (day: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(value);
  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setMonth(value);
        setOpen(next);
      }}
    >
      <Popover.Trigger asChild>
        <CalButton variant="outline" size="md" className="w-full" aria-label={`วันที่ ${formatLongDate(value)}`}>
          <CalendarDays size={16} strokeWidth={2} aria-hidden />
          {formatWeekday(value)} {formatLongDate(value)}
        </CalButton>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          sideOffset={4}
          aria-label="เลือกวันที่"
          className="platform-shell z-overlay w-[312px] rounded-lg border border-border bg-card shadow-panel outline-none"
        >
          <MonthHeader month={month} today={today} onChange={setMonth} />
          <MonthGrid
            month={month}
            today={today}
            onPick={(day) => {
              onChange(day);
              setOpen(false);
            }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function TimeField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (time: string) => void;
}) {
  return (
    <div
      className={cn(
        "figma-label figma-snap-box relative flex h-9 flex-1 items-center justify-center gap-2 rounded-md border border-border bg-card",
        FOCUS_WITHIN,
      )}
    >
      <Clock size={16} strokeWidth={2} aria-hidden />
      {value}
      <ChevronDown size={16} strokeWidth={2} aria-hidden />
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        {options.map((time) => (
          <option key={time} value={time}>
            {time}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Rooms are booked by the bot only: the user states the needs and never picks a room. */
function BotBooking({
  draft,
  isSample,
  onEquipmentChange,
}: {
  draft: MeetingDraft;
  isSample?: boolean;
  onEquipmentChange: (equipment: string[]) => void;
}) {
  return (
    <div className="mt-2 rounded-[8px] bg-muted px-3 py-2">
      <div className="flex h-6 items-center justify-between">
        <h3 className="figma-collapse">ให้บอทจองห้องให้</h3>
        <Tag tone="outline">จองผ่านบอทเท่านั้น</Tag>
      </div>
      <div className="mt-1.5 flex h-[22px] items-center gap-2">
        <span className="figma-body-sm figma-snap text-muted-foreground">จำนวนคน</span>
        <Tag tone="secondary">
          {draft.attendees.length} คน · จากผู้เข้าร่วม
        </Tag>
      </div>
      <div className="mt-1.5 flex h-6 items-center gap-1.5" role="group" aria-label="อุปกรณ์ที่ต้องใช้">
        <span className="figma-body-sm figma-snap text-muted-foreground">อุปกรณ์ที่ต้องใช้</span>
        {EQUIPMENT.map((item) => {
          const selected = draft.equipment.includes(item);
          return (
            <button
              key={item}
              type="button"
              aria-pressed={selected}
              onClick={() =>
                onEquipmentChange(
                  selected ? draft.equipment.filter((other) => other !== item) : [...draft.equipment, item],
                )
              }
              className={cn(
                "figma-label figma-snap-box flex items-center rounded-md px-[11px] outline-none",
                FOCUS_VISIBLE,
                selected ? "h-[22px] bg-primary text-card" : "h-6 border border-border hover:bg-card",
              )}
            >
              {item}
            </button>
          );
        })}
      </div>
      <div className="mt-1.5 flex items-center gap-1.5 border-t border-border pt-1.5">
        <span className={cn("size-1.5 rounded-full", draft.bookedRoom ? "bg-success" : "bg-muted-foreground")} />
        <span className="figma-body-sm figma-snap font-medium! flex-1">
          {draft.bookedRoom ? `จองแล้ว: ${draft.bookedRoom}` : "บอทยังไม่ได้จองห้อง"}
        </span>
        {isSample ? <span className="figma-body-sm figma-snap text-muted-foreground">ข้อมูลตัวอย่าง</span> : null}
      </div>
    </div>
  );
}
