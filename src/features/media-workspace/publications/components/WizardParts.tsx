import type { ReactNode } from "react";
import { CalendarIcon, CheckCircleIcon, ClockIcon, WarningTriangleIcon } from "@/components/ui/icons";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../delivery-copy";
import type { DraftSummary } from "../hooks/useDraftSummary";
import { NO_TIME, overlapEffect } from "../overlap-outcome";
import type { OverlapReading } from "../overlap-reading";
import { countText, type ScheduleText } from "../program-text";

// Small pieces steps 3, 4 and 5 of the Create wizard share.

export function StepHeading({ step, title, subtitle, action }: { step: number; title: string; subtitle?: string; action?: ReactNode }) {
  const tr = trFor(useAppLocale());
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-foreground">{`${tr("ขั้น", "Step")} ${step} — ${title}`}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function CardHeading({ index, title }: { index: number; title: string }) {
  return (
    <div className="flex items-center gap-2 border-b border-border pb-3">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-primary">
        {index}
      </span>
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
    </div>
  );
}

/** Label / value rows. Pass only the facts there are: a missing one is left out, never shown as a dash. */
export function FactRows({ rows, className = "" }: { rows: { label: string; value: ReactNode }[]; className?: string }) {
  return (
    <dl className={`flex flex-col text-sm ${className}`}>
      {rows.map((row) => (
        <div
          key={row.label}
          className="flex items-start justify-between gap-3 py-2"
        >
          <dt className="shrink-0 text-muted-foreground">{row.label}</dt>
          <dd className="min-w-0 break-words text-right font-medium text-foreground">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ScheduleFacts({ text, timezone }: { text: ScheduleText; timezone: string }) {
  return (
    <div className="flex flex-col gap-3 text-sm text-foreground">
      <p className="text-base font-semibold">{text.title}</p>
      <p className="flex items-start gap-2">
        <CalendarIcon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
        <span>
          {text.dates}
          {!text.hours && <span className="block text-xs text-muted-foreground">{timezone}</span>}
        </span>
      </p>
      {text.hours && (
        <p className="flex items-start gap-2">
          <ClockIcon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          <span>
            {text.hours}
            <span className="block text-xs text-muted-foreground">{timezone}</span>
          </span>
        </p>
      )}
    </div>
  );
}

export function WarningBox({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-warning/30 bg-warning-muted p-3 text-sm wrap-anywhere text-warning">
      <p className="font-semibold">{title}</p>
      {children}
    </div>
  );
}

/** The schedule set in step 3. One that ran out while the page was open is still shown, marked as over. */
export function ScheduleSummary({ summary }: { summary: Pick<DraftSummary, "scheduleText" | "timezoneText" | "endedAt" | "contentEnd"> }) {
  const tr = trFor(useAppLocale());
  if (!summary.scheduleText) return <p className="text-sm text-muted-foreground">{tr("ยังไม่ได้ตั้งเวลา", "No schedule yet")}</p>;
  return (
    <>
      <ScheduleFacts
        text={summary.scheduleText}
        timezone={summary.timezoneText}
      />
      {summary.endedAt && (
        <WarningBox title={tr("ช่วงเวลานี้ผ่านไปแล้ว", "This time is already over")}>
          <p className="mt-0.5">{tr(`จบเมื่อ ${summary.endedAt}`, `Ended ${summary.endedAt}`)}</p>
        </WarningBox>
      )}
      {summary.contentEnd && (
        <WarningBox title={tr("สื่อทุกชิ้นมีเวลานำออก", "Every media item has a Remove on time")}>
          <p className="mt-0.5">
            {summary.contentEnd.isBeforeStart
              ? tr(`สื่อจะหมด ${summary.contentEnd.at} ก่อน Program เริ่มเล่น จอจะไม่มีสื่อให้เล่น`, `The media runs out ${summary.contentEnd.at}, before the Program starts. The screens will have nothing to play.`)
              : tr(`สื่อจะหมด ${summary.contentEnd.at} แล้ว Program จะจบเอง`, `The media runs out ${summary.contentEnd.at}, then the Program ends by itself.`)}
          </p>
        </WarningBox>
      )}
    </>
  );
}

/** What the screens do while other Programs run at the same time. An overlap never stops Publish (ADR 0068). */
export function OverlapNotice({ overlaps, ending }: { overlaps: OverlapReading; ending: string }) {
  const tr = trFor(useAppLocale());
  const { groups, lost } = overlaps;
  if (groups.length === 0) return null;
  const total = groups.reduce((count, group) => count + group.conflicts.length, 0);
  return (
    <WarningBox title={tr(`มี ${total} Program ในเวลาเดียวกัน`, `${countText(total, "Program", tr)} at the same time`)}>
      {groups.map((group) => (
        <p
          key={group.kind}
          className="mt-0.5"
        >
          {`${groups.length > 1 ? `${countText(group.conflicts.length, "Program", tr)}: ` : ""}${overlapEffect(group, lost ?? NO_TIME, tr)}`}
        </p>
      ))}
      <p className="mt-0.5">{ending}</p>
    </WarningBox>
  );
}

/** Step 5's one answer: ready, or what stops it. */
export function Banner({ title, isReady = false, action, children }: { title: string; isReady?: boolean; action?: ReactNode; children: ReactNode }) {
  const Icon = isReady ? CheckCircleIcon : WarningTriangleIcon;
  return (
    <div
      role="status"
      className={`flex flex-wrap items-center gap-4 rounded-2xl border p-5 ${isReady ? "border-success/30 bg-success-muted" : "border-warning/30 bg-warning-muted"}`}
    >
      <Icon className={`h-10 w-10 shrink-0 text-4xl ${isReady ? "text-success" : "text-warning"}`} />
      <div className="min-w-0 flex-1 wrap-anywhere">
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        <p className="text-sm text-foreground">{children}</p>
      </div>
      {action}
    </div>
  );
}
