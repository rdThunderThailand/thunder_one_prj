import type { ReactNode } from "react";
import { CalendarIcon, ClockIcon } from "@/components/ui/icons";
import { overlapGroups } from "../overlap-outcome";
import type { ScheduleText } from "../program-text";
import type { ScheduleConflict } from "../types";

// Small pieces steps 3, 4 and 5 of the Create wizard share.

export function StepHeading({ step, title, subtitle, action }: { step: number; title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-foreground">{`ขั้น ${step} — ${title}`}</h1>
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
    <div className="rounded-lg border border-warning/30 bg-warning-muted p-3 text-sm text-warning">
      <p className="font-semibold">{title}</p>
      {children}
    </div>
  );
}

/** What the screens do while other Programs run at the same time. An overlap never stops Publish (ADR 0068). */
export function OverlapNotice({ conflicts, ending }: { conflicts: ScheduleConflict[]; ending: string }) {
  const groups = overlapGroups(conflicts);
  if (groups.length === 0) return null;
  return (
    <WarningBox title={`มี ${conflicts.length} Program ในเวลาเดียวกัน`}>
      {groups.map((group) => (
        <p
          key={group.kind}
          className="mt-0.5"
        >
          {groups.length > 1 ? `${group.conflicts.length} Program: ${group.effect}` : group.effect}
        </p>
      ))}
      <p className="mt-0.5">{ending}</p>
    </WarningBox>
  );
}
