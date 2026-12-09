"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { WEEKDAYS } from "../schedule";
import { describeSchedule } from "../schedule-airing";
import { draftToSchedule, scheduleToDraft, todayIn, validateDraftNow } from "../schedule-preset";
import { SYNC_PHASE_FAILED, syncPhaseMismatches, type SyncPhaseRows } from "../sync-phase";
import type { ScheduleConflict } from "../types";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";
import { EditScheduleModal } from "./edit/EditScheduleModal";

export interface ScheduleStepProps {
  conflicts?: ScheduleConflict[];
  checkingConflicts?: boolean;
  conflictsError?: string | null;
  showErrors?: boolean;
  /** ADR 0135 Part 2; absent = nothing shown. */
  syncPhase?: SyncPhaseRows;
  /** This Program's Zone lengths from the step's stage preview; null while unknown. */
  ownZoneSeconds?: readonly number[] | null;
}

/** Frame 3 "2. When to Play" box: a read-only summary of the draft's schedule. The preset list,
 *  fields and preview live in the Edit Schedule modal, the same dialog the Edit page uses
 *  (ADR 0083); the conflict detail lives on Frame 4. */
export function ScheduleStep({
  conflicts = [],
  checkingConflicts = false,
  conflictsError = null,
  showErrors = false,
  syncPhase = { status: "idle" },
  ownZoneSeconds = null,
}: ScheduleStepProps) {
  const schedule = usePublicationDraftStore((s) => s.schedule);
  const setSchedule = usePublicationDraftStore((s) => s.setSchedule);
  const programName = usePublicationDraftStore((s) => s.basicInfo.name);
  const [today] = useState(() => todayIn(schedule.timezone));
  const [editing, setEditing] = useState(false);

  const messages = Object.values(validateDraftNow(schedule));
  const isInvalid = messages.length > 0;
  const stored = isInvalid ? null : draftToSchedule(schedule);
  const summary = stored ? describeSchedule(stored) : null;
  const days = summary?.days.length
    ? WEEKDAYS.filter((day) => summary.days.includes(day.value)).map((day) => day.label).join(", ")
    : null;

  const phaseCount =
    syncPhase.status === "done"
      ? syncPhaseMismatches(syncPhase.self, ownZoneSeconds, syncPhase.rows).length
      : 0;

  return (
    <div className="flex flex-col gap-4">
      {summary ? (
        <dl className="flex flex-col gap-2 text-sm">
          <SummaryRow label="Schedule">{summary.title}</SummaryRow>
          {days && <SummaryRow label="Days">{days}</SummaryRow>}
          {summary.hours && <SummaryRow label="Hours">{summary.hours}</SummaryRow>}
          <SummaryRow label="Dates">{summary.range}</SummaryRow>
          <SummaryRow label="Timezone">{schedule.timezone}</SummaryRow>
        </dl>
      ) : (
        <ul className={`list-disc space-y-1 pl-5 text-xs ${showErrors ? "text-error" : "text-muted-foreground"}`}>
          {messages.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}

      <Button
        variant={isInvalid && showErrors ? "default" : "outline"}
        onClick={() => setEditing(true)}
      >
        Edit schedule
      </Button>

      {(checkingConflicts || conflictsError || conflicts.length > 0) && (
        <div
          className={`rounded-lg border p-3 text-xs ${
            conflictsError
              ? "border-error/30 bg-error-muted text-error"
              : "border-warning/30 bg-warning-muted text-warning"
          }`}
        >
          {checkingConflicts
            ? "กำลังตรวจสอบความขัดแย้งของตารางเผยแพร่…"
            : conflictsError
            ? `ตรวจสอบความขัดแย้งไม่สำเร็จ: ${conflictsError} — เผยแพร่ได้ตามปกติ`
            : `พบ ${conflicts.length} publication ที่ priority ทับซ้อน — ดูรายละเอียดในขั้นตอน Review`}
        </div>
      )}

      {phaseCount > 0 && (
        <div className="rounded-lg border border-warning/30 bg-warning-muted p-3 text-xs text-warning">
          {`พบ ${phaseCount} Program ที่ทำให้จอในกลุ่มซิงค์เล่นไม่ตรงจังหวะ — ดูรายละเอียดในขั้นตอน Review`}
        </div>
      )}
      {syncPhase.status === "failed" && <p className="text-sm text-muted-foreground">{SYNC_PHASE_FAILED}</p>}

      {editing && (
        <EditScheduleModal
          schedule={null}
          initialDraft={schedule}
          playlistId={null}
          hidePlaybackPattern
          programName={programName || "Your Program"}
          onClose={() => setEditing(false)}
          // Back through the stored shape, as a Save → re-open does, so a same-day Continuous
          // reads One-time here exactly as it will everywhere else (ADR 0083 §3).
          onApply={(next) => {
            setSchedule(scheduleToDraft(next, today, schedule.timezone));
            setEditing(false);
          }}
        />
      )}
    </div>
  );
}

function SummaryRow({ label, children }: { label: string; children: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-medium text-foreground">{children}</dd>
    </div>
  );
}
