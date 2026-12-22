import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../delivery-copy";
import { NO_TIME, overlapEffect, overlapFix } from "../overlap-outcome";
import type { OverlapReading } from "../overlap-reading";
import { countText } from "../program-text";
import { SYNC_PHASE_CHECKING, SYNC_PHASE_FAILED } from "../sync-phase";

/** Step 4 tr("ควรดูก่อนเผยแพร่", "Look at these before you publish"): everything worth a look that does not stop Publish. Renders nothing when there is none. */
export function ReviewWarnings({
  overlaps,
  checkingConflicts,
  conflictsError,
  offlineNames,
  geometry,
  syncPhaseLines,
}: {
  overlaps: OverlapReading;
  checkingConflicts: boolean;
  conflictsError: string | null;
  offlineNames: string[];
  geometry: { unfitting: string[]; unprofiled: string[] };
  /** ADR 0135 Part 2 lines, "checking" while pending, or "failed" when the phase check could not run. */
  syncPhaseLines: string[] | "checking" | "failed";
}) {
  const tr = trFor(useAppLocale());
  const groups = checkingConflicts || conflictsError ? [] : overlaps.groups;
  const phaseWarnings = typeof syncPhaseLines === "string" ? [] : syncPhaseLines;
  const notes = [
    checkingConflicts && tr("กำลังตรวจว่าเวลาทับกับ Program อื่นหรือไม่…", "Checking whether other Programs overlap…"),
    !checkingConflicts && conflictsError && tr("ตรวจไม่ได้ว่าเวลาทับกับ Program อื่นหรือไม่", "Could not check whether other Programs overlap"),
    syncPhaseLines === "checking" && tr(...SYNC_PHASE_CHECKING),
    syncPhaseLines === "failed" && tr(...SYNC_PHASE_FAILED),
  ].filter((note): note is string => Boolean(note));
  const hasWarning =
    groups.length + phaseWarnings.length + offlineNames.length + geometry.unfitting.length + geometry.unprofiled.length > 0;

  if (!hasWarning && notes.length === 0) return null;

  return (
    <Card className={`flex flex-col gap-3 p-4 text-sm wrap-anywhere ${hasWarning ? "border-warning/30 bg-warning-muted" : ""}`}>
      {hasWarning && (
        <div>
          <h2 className="text-base font-semibold text-foreground">{tr("ควรดูก่อนเผยแพร่", "Look at these before you publish")}</h2>
          <p className="text-warning">{tr("เรื่องเหล่านี้ไม่ทำให้เผยแพร่ไม่ได้", "You can still publish")}</p>
        </div>
      )}
      {groups.map((group) => (
        <section key={group.kind}>
          <h3 className="font-semibold text-warning">{tr(`มี ${group.conflicts.length} Program เล่นในเวลาเดียวกัน`, `${countText(group.conflicts.length, "Program", tr)} at the same time`)}</h3>
          <ul className="mt-1">
            {group.conflicts.map((conflict) => (
              <li key={conflict.publication_id}>
                <Link
                  href={`/media-workspace/program/${conflict.publication_id}`}
                  className="inline-flex min-h-8 items-center text-foreground underline underline-offset-2"
                >
                  {conflict.name}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-muted-foreground">{`${overlapEffect(group, overlaps.lost ?? NO_TIME, tr)} ${overlapFix(group.kind, tr)}`}</p>
        </section>
      ))}
      {phaseWarnings.map((line) => (
        <Warning
          key={line}
          title={tr("จอในกลุ่มซิงค์", "Screens in a sync Group")}
        >
          {line}
        </Warning>
      ))}
      {offlineNames.length > 0 && (
        <Warning title={tr(`ออฟไลน์ ${offlineNames.length} จอ`, `${countText(offlineNames.length, "screen", tr)} offline`)}>{tr(`${offlineNames.join(", ")} จะเริ่มเล่นเมื่อกลับมาออนไลน์`, `${offlineNames.join(", ")} will start when back online`)}</Warning>
      )}
      {geometry.unfitting.length > 0 && <Warning title={tr("สัดส่วนภาพไม่ตรงกับจอ", "The picture shape does not match the screen")}>{geometry.unfitting.join(", ")}</Warning>}
      {geometry.unprofiled.length > 0 && <Warning title={tr("ไม่รู้ขนาดจอ", "Screen size unknown")}>{geometry.unprofiled.join(", ")}</Warning>}
      {notes.map((note) => (
        <p
          key={note}
          className="text-muted-foreground"
        >
          {note}
        </p>
      ))}
    </Card>
  );
}

function Warning({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="font-semibold text-warning">{title}</h3>
      <p className="break-words text-muted-foreground">{children}</p>
    </section>
  );
}
