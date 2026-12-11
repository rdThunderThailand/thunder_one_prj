"use client";

import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { CheckCircleIcon, WarningTriangleIcon } from "@/components/ui/icons";
import type { ScheduleConflict } from "../types";
import type { EligibilityCheck, EligibilityStatus } from "../publish-eligibility";
import { summarizePriorityConflicts } from "../publish-eligibility";
import { SYNC_PHASE_CHECKING, SYNC_PHASE_FAILED } from "../sync-phase";

const ROWS: { id: EligibilityCheck["id"]; label: string }[] = [
  { id: "content", label: "Content is ready to play" },
  { id: "targets", label: "Targets are selected" },
  { id: "schedule", label: "Schedule is valid" },
  { id: "policy", label: "Content complies with policy" },
  { id: "conflicts", label: "No higher-priority Publication overrides this" },
];

export function ReviewChecklist({
  checks,
  conflicts,
  checkingConflicts,
  conflictsError,
  geometry,
  geometryStatus,
  offlineNames,
  syncPhaseLines,
}: {
  checks: EligibilityCheck[];
  conflicts: ScheduleConflict[];
  checkingConflicts: boolean;
  conflictsError: string | null;
  geometry: { unfitting: string[]; unprofiled: string[] };
  geometryStatus: EligibilityStatus;
  offlineNames: string[];
  /** ADR 0135 Part 2 lines, "checking" while pending, or "failed" when the phase check could not run. */
  syncPhaseLines: string[] | "checking" | "failed";
}) {
  const priority = summarizePriorityConflicts(conflicts);

  return (
    <div className="flex flex-col gap-4">
      <Card className="p-4">
        <div className="mb-3">
          <div>
            <h2 className="text-ui font-bold text-foreground">Checklist</h2>
            <p className="text-xs text-muted-foreground">รายการตรวจสอบก่อนเผยแพร่</p>
          </div>
        </div>
        <ul className="space-y-2.5">
          {ROWS.map((row) => (
            <CheckRow
              key={row.id}
              label={`${row.label}${row.id === "conflicts" && conflicts.length ? ` (${conflicts.length})` : ""}`}
              status={checks.find((check) => check.id === row.id)?.status ?? "unknown"}
            />
          ))}
          <CheckRow label="Resolution / aspect fits the target" status={geometryStatus} />
        </ul>
      </Card>

      <Card className="border-warning/30 bg-warning-muted p-4 xl:min-h-[162px]">
        <h2 className="text-ui font-bold text-foreground">Conflicts &amp; warnings</h2>
        <div className="mt-3 space-y-3 text-xs">
          {checkingConflicts || conflictsError ? (
            <Warning text={checkingConflicts ? "กำลังตรวจสอบ Priority conflicts" : "ตรวจสอบ Priority conflicts ไม่สำเร็จ — ยัง Publish ได้"} />
          ) : conflicts.length ? (
            <Warning text={priority.higherPriorityCount ? "มี Publication ที่ Priority สูงกว่ากดทับช่วงเวลานี้" : "พบ Publication อื่นในช่วงเวลาเดียวกัน"} />
          ) : (
            <Pass text="No schedule conflicts" />
          )}
          {conflicts.map((conflict) => (
            <Link key={conflict.publication_id} href={`/media-workspace/program/${conflict.publication_id}`} className="block pl-6 text-muted-foreground underline underline-offset-2">
              {conflict.name} ({conflict.priority})
            </Link>
          ))}
          {typeof syncPhaseLines === "string" ? (
            <p className="pl-6 text-sm text-muted-foreground">{syncPhaseLines === "failed" ? SYNC_PHASE_FAILED : SYNC_PHASE_CHECKING}</p>
          ) : (
            syncPhaseLines.map((line) => <Warning key={line} text={line} />)
          )}
          {offlineNames.length ? <Warning text={`Device offline: ${offlineNames.join(", ")} — จะเริ่มเล่นเมื่อกลับมาออนไลน์`} /> : <Pass text="No device issues" />}
          {geometry.unfitting.length > 0 && <Warning text={`Layout shape mismatch: ${geometry.unfitting.join(", ")}`} />}
          {geometry.unprofiled.length > 0 && <Warning text={`Screen size unknown: ${geometry.unprofiled.join(", ")}`} />}
        </div>
      </Card>
    </div>
  );
}

function CheckRow({ label, status }: { label: string; status: EligibilityStatus }) {
  return (
    <li className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
      <span>{label}</span>
      {status === "pass" ? <CheckCircleIcon className="h-4 w-4 shrink-0 text-success" /> : status === "fail" ? <WarningTriangleIcon className="h-4 w-4 shrink-0 text-warning" /> : <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-border" title="Unknown" />}
    </li>
  );
}

function Warning({ text }: { text: string }) {
  return <p className="flex items-start gap-2 text-warning"><WarningTriangleIcon className="h-4 w-4 shrink-0" />{text}</p>;
}

function Pass({ text }: { text: string }) {
  return <p className="flex items-start gap-2 text-muted-foreground"><CheckCircleIcon className="h-4 w-4 shrink-0 text-success" />{text}</p>;
}
