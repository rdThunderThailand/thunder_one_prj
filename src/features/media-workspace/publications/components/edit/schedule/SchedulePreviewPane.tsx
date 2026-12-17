"use client";

import { useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor, type Tr } from "../../../delivery-copy";
import { TIMEZONES, WEEKDAYS, formatDmy, formatMonthDays, shiftYmd, ymdDow } from "../../../schedule";
import { airsOn, upcomingDays } from "../../../schedule-airing";
import { scheduleWord, weekdayLabel } from "../../../schedule-copy";
import { toStoredSchedule, windowLabel, type ScheduleDraft } from "../../../schedule-preset";

const LIST_LIMIT = 10;
const dayLabel = (ymd: string, tr: Tr) => `${weekdayLabel(WEEKDAYS[ymdDow(ymd)], tr)} ${formatDmy(ymd)}`;
const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const mondayOf = (ymd: string) => shiftYmd(ymd, -((ymdDow(ymd) + 6) % 7));

function daysLine(draft: ScheduleDraft, tr: Tr): { label: string; value: string } {
  if (draft.mode === "continuous") {
    const from = `${draft.startDate ? formatDmy(draft.startDate) : "—"} ${draft.startTime}`;
    const to = draft.endDate ? `${formatDmy(draft.endDate)} ${draft.endTime}` : tr("ไม่มีวันจบ", "no end");
    return { label: tr("ต่อเนื่อง", "Continuous"), value: `${from} → ${to}` };
  }
  if (draft.mode === "one-time") return { label: tr("วันที่", "Date"), value: draft.startDate ? dayLabel(draft.startDate, tr) : "—" };
  if (draft.mode === "dates") {
    const count = draft.dates.length;
    return {
      label: tr("วันที่เลือก", "Dates"),
      value: `${tr(`${count} วัน`, `${count} date${count === 1 ? "" : "s"}`)}: ${draft.dates.map((d) => formatDmy(d)).join(", ")}`,
    };
  }
  const range = `${draft.startDate ? formatDmy(draft.startDate) : "—"} → ${draft.endDate ? formatDmy(draft.endDate) : tr("ไม่มีวันจบ", "no end date")}`;
  if (draft.mode === "monthly") return { label: tr("รายเดือน", "Monthly"), value: `${scheduleWord(formatMonthDays(draft.monthDays), tr)} · ${range}` };
  const labels = WEEKDAYS.filter((d) => draft.days.includes(d.value)).map((d) => weekdayLabel(d, tr));
  return { label: tr("วัน", "Days"), value: `${labels.join(", ")} (${tr(`${labels.length} วัน/สัปดาห์`, `${labels.length} days/week`)}) · ${range}` };
}

/** Frames 08-12 right column: upcoming airings as a list or a week grid, and the summary. */
export function SchedulePreviewPane({ draft, today, programName }: { draft: ScheduleDraft; today: string; programName: string }) {
  const locale = useAppLocale();
  const tr = trFor(locale);
  const [view, setView] = useState<"list" | "week">("list");
  const stored = toStoredSchedule(draft);
  const [weekOf, setWeekOf] = useState(() => mondayOf((stored ? upcomingDays(stored, today, 1)[0] : undefined) ?? today));
  const daily = draft.allDay ? { start: "00:00", end: "24:00" } : { start: draft.dailyStart, end: draft.dailyEnd };
  const upcoming = stored ? upcomingDays(stored, today, LIST_LIMIT) : [];
  const zone = TIMEZONES.find((z) => z.id === draft.timezone)?.label ?? draft.timezone;
  const days = daysLine(draft, tr);
  const isContinuous = draft.mode === "continuous";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">{tr("ตัวอย่างเวลาเล่น", "Schedule Preview")}</h3>
        <div className="flex rounded-md border border-border p-0.5 text-xs">
          {(["list", "week"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={view === v ? "rounded bg-primary/10 px-2 py-1 font-medium text-primary" : "px-2 py-1 text-muted-foreground"}
            >
              {v === "list" ? tr("มุมมองรายการ", "List view") : tr("มุมมองสัปดาห์", "Week view")}
            </button>
          ))}
        </div>
      </div>

      {view === "list" && (
        <ul className="flex flex-col gap-1.5">
          {upcoming.map((ymd) => (
            <li
              key={ymd}
              className="flex items-center gap-3 text-xs"
            >
              <span className="w-28 shrink-0 text-muted-foreground">{dayLabel(ymd, tr)}</span>
              <span className="shrink-0 rounded bg-muted px-2 py-1 text-foreground">
                {isContinuous ? tr("ทั้งวัน", "All day") : `${daily.start} – ${daily.end}`}
              </span>
              <span className="truncate rounded bg-primary/10 px-2 py-1 font-medium text-primary">{programName}</span>
            </li>
          ))}
          {upcoming.length === 0 && <li className="py-6 text-center text-xs text-muted-foreground">{tr("ยังไม่มีรอบเล่นที่จะถึง", "No upcoming airings.")}</li>}
        </ul>
      )}

      {view === "week" && (
        <div>
          <div className="mb-2 flex items-center justify-between text-xs">
            <button
              type="button"
              aria-label={tr("สัปดาห์ก่อนหน้า", "Previous week")}
              className="rounded p-1 text-muted-foreground hover:bg-muted"
              onClick={() => setWeekOf(shiftYmd(weekOf, -7))}
            >
              <ChevronLeftIcon className="h-4 w-4" />
            </button>
            <span className="font-medium text-foreground">
              {formatDmy(weekOf)} – {formatDmy(shiftYmd(weekOf, 6))}
            </span>
            <button
              type="button"
              aria-label={tr("สัปดาห์ถัดไป", "Next week")}
              className="rounded p-1 text-muted-foreground hover:bg-muted"
              onClick={() => setWeekOf(shiftYmd(weekOf, 7))}
            >
              <ChevronRightIcon className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: 7 }, (_, i) => shiftYmd(weekOf, i)).map((ymd) => {
              const isOn = stored ? airsOn(stored, ymd) : false;
              const top = (minutes(daily.start) / 1440) * 100;
              const height = ((minutes(daily.end) - minutes(daily.start)) / 1440) * 100;
              return (
                <div
                  key={ymd}
                  className="flex flex-col items-center gap-1"
                >
                  <span className="text-xs text-muted-foreground">{weekdayLabel(WEEKDAYS[ymdDow(ymd)], tr)}</span>
                  <span className="text-xs font-medium text-foreground">{Number(ymd.slice(8))}</span>
                  <div className="relative h-40 w-full rounded bg-muted">
                    {isOn && (
                      <div
                        className="absolute inset-x-0.5 rounded bg-primary/20 ring-1 ring-primary/40"
                        style={isContinuous ? { top: 0, height: "100%" } : { top: `${top}%`, height: `${Math.max(height, 2)}%` }}
                        title={`${programName} ${daily.start} – ${daily.end}`}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-1 flex justify-between text-2xs text-muted-foreground">
            <span>00:00</span>
            <span>12:00</span>
            <span>24:00</span>
          </p>
        </div>
      )}

      <dl className="flex flex-col gap-2 rounded-lg bg-muted/50 p-3 text-xs">
        <p className="text-sm font-semibold text-foreground">{tr("สรุปเวลาเล่น", "Schedule Summary")}</p>
        {[
          [days.label, days.value],
          [tr("ช่วงเวลา", "Time Range"), isContinuous ? tr("ต่อเนื่อง", "Continuous") : windowLabel(draft, locale)],
          [tr("เขตเวลา", "Time Zone"), zone],
        ].map(([label, value]) => (
          <div
            key={label}
            className="grid grid-cols-[6rem_minmax(0,1fr)] gap-2"
          >
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-foreground">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
