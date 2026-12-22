"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../delivery-copy";
import type { ContentEnd } from "../content-end";
import { countText, scheduleText, timezoneText } from "../program-text";
import { draftToSchedule, scheduleToDraft, todayIn, validateDraftNow } from "../schedule-preset";
import { SYNC_PHASE_FAILED, syncPhaseMismatches, type SyncPhaseRows } from "../sync-phase";
import type { OverlapReading } from "../overlap-reading";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";
import { EditScheduleModal } from "./edit/EditScheduleModal";
import { OverlapNotice, ScheduleFacts } from "./WizardParts";

export interface ScheduleStepProps {
  overlaps: OverlapReading;
  checkingConflicts?: boolean;
  conflictsError?: string | null;
  showErrors?: boolean;
  /** ADR 0135 Part 2; absent = nothing shown. */
  syncPhase?: SyncPhaseRows;
  /** This Program's Zone lengths from the step's stage preview; null while unknown. */
  ownZoneSeconds?: readonly number[] | null;
  /** When the media runs out by itself, as the rail says it (ADR 0139). */
  contentEnd?: ContentEnd | null;
}

/** Step 3 "เล่นเมื่อไหร่" box: a read-only summary of the draft's schedule. The preset list, fields and
 *  preview live in the Edit Schedule modal, the same dialog the Edit page uses (ADR 0083); the
 *  overlapping Programs are listed on step 4. */
export function ScheduleStep({
  overlaps,
  checkingConflicts = false,
  conflictsError = null,
  showErrors = false,
  syncPhase = { status: "idle" },
  ownZoneSeconds = null,
  contentEnd = null,
}: ScheduleStepProps) {
  const tr = trFor(useAppLocale());
  const schedule = usePublicationDraftStore((s) => s.schedule);
  const setSchedule = usePublicationDraftStore((s) => s.setSchedule);
  const programName = usePublicationDraftStore((s) => s.basicInfo.name);
  const [today] = useState(() => todayIn(schedule.timezone));
  const [editing, setEditing] = useState(false);

  const messages = Object.values(validateDraftNow(schedule, false, tr));
  const isInvalid = messages.length > 0;

  const phaseCount =
    syncPhase.status === "done"
      ? syncPhaseMismatches(syncPhase.self, ownZoneSeconds, syncPhase.rows, overlaps.mootIds).length
      : 0;

  return (
    <div className="flex flex-col gap-4">
      {isInvalid ? (
        <ul className={`list-disc space-y-1 pl-5 text-sm ${showErrors ? "text-error" : "text-muted-foreground"}`}>
          {messages.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      ) : (
        <ScheduleFacts
          text={scheduleText(draftToSchedule(schedule), contentEnd, tr)}
          timezone={timezoneText(schedule.timezone, tr)}
        />
      )}

      <Button
        variant={isInvalid && showErrors ? "default" : "outline"}
        onClick={() => setEditing(true)}
      >
        {tr("แก้เวลา", "Edit schedule")}
      </Button>

      {checkingConflicts ? (
        <p className="text-sm text-muted-foreground">{tr("กำลังตรวจว่าเวลาทับกับ Program อื่นหรือไม่…", "Checking whether other Programs overlap…")}</p>
      ) : conflictsError ? (
        <p className="text-sm text-muted-foreground">{tr("ตรวจไม่ได้ว่าเวลาทับกับ Program อื่นหรือไม่ ยังเผยแพร่ได้", "Could not check whether other Programs overlap. You can still publish.")}</p>
      ) : (
        <OverlapNotice
          overlaps={overlaps}
          ending={tr("ดูรายชื่อได้ในขั้นตรวจสอบ", "See the list in Review.")}
        />
      )}

      {phaseCount > 0 && (
        <div className="rounded-lg border border-warning/30 bg-warning-muted p-3 text-sm text-warning">
          {tr(
            `มี ${phaseCount} Program ที่ทำให้จอในกลุ่มซิงค์เล่นไม่ตรงจังหวะ ดูรายละเอียดได้ในขั้นตรวจสอบ`,
            `${countText(phaseCount, "Program", tr)} can put screens in a sync Group out of step. See the details in Review.`,
          )}
        </div>
      )}
      {syncPhase.status === "failed" && <p className="text-sm text-muted-foreground">{tr(...SYNC_PHASE_FAILED)}</p>}

      {editing && (
        <EditScheduleModal
          schedule={null}
          initialDraft={schedule}
          playlistId={null}
          hidePlaybackPattern
          programName={programName || tr("Program ของคุณ", "Your Program")}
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
