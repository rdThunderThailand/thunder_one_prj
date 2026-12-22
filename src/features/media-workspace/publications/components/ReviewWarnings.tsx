import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { NO_TIME, overlapEffect, overlapFix } from "../overlap-outcome";
import type { OverlapReading } from "../overlap-reading";
import { SYNC_PHASE_CHECKING, SYNC_PHASE_FAILED } from "../sync-phase";

/** Step 4 "ควรดูก่อนเผยแพร่": everything worth a look that does not stop Publish. Renders nothing when there is none. */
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
  const groups = checkingConflicts || conflictsError ? [] : overlaps.groups;
  const phaseWarnings = typeof syncPhaseLines === "string" ? [] : syncPhaseLines;
  const notes = [
    checkingConflicts && "กำลังตรวจว่าเวลาทับกับ Program อื่นหรือไม่…",
    !checkingConflicts && conflictsError && "ตรวจไม่ได้ว่าเวลาทับกับ Program อื่นหรือไม่",
    syncPhaseLines === "checking" && SYNC_PHASE_CHECKING,
    syncPhaseLines === "failed" && SYNC_PHASE_FAILED,
  ].filter((note): note is string => Boolean(note));
  const hasWarning =
    groups.length + phaseWarnings.length + offlineNames.length + geometry.unfitting.length + geometry.unprofiled.length > 0;

  if (!hasWarning && notes.length === 0) return null;

  return (
    <Card className={`flex flex-col gap-3 p-4 text-sm wrap-anywhere ${hasWarning ? "border-warning/30 bg-warning-muted" : ""}`}>
      {hasWarning && (
        <div>
          <h2 className="text-base font-semibold text-foreground">ควรดูก่อนเผยแพร่</h2>
          <p className="text-warning">เรื่องเหล่านี้ไม่ทำให้เผยแพร่ไม่ได้</p>
        </div>
      )}
      {groups.map((group) => (
        <section key={group.kind}>
          <h3 className="font-semibold text-warning">{`มี ${group.conflicts.length} Program เล่นในเวลาเดียวกัน`}</h3>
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
          <p className="mt-1 text-muted-foreground">{`${overlapEffect(group, overlaps.lost ?? NO_TIME)} ${overlapFix(group.kind)}`}</p>
        </section>
      ))}
      {phaseWarnings.map((line) => (
        <Warning
          key={line}
          title="จอในกลุ่มซิงค์"
        >
          {line}
        </Warning>
      ))}
      {offlineNames.length > 0 && (
        <Warning title={`ออฟไลน์ ${offlineNames.length} จอ`}>{`${offlineNames.join(", ")} จะเริ่มเล่นเมื่อกลับมาออนไลน์`}</Warning>
      )}
      {geometry.unfitting.length > 0 && <Warning title="สัดส่วนภาพไม่ตรงกับจอ">{geometry.unfitting.join(", ")}</Warning>}
      {geometry.unprofiled.length > 0 && <Warning title="ไม่รู้ขนาดจอ">{geometry.unprofiled.join(", ")}</Warning>}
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
