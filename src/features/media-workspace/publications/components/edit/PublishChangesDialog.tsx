"use client";

import { useEffect, useState } from "react";
import { useAppLocale } from "@/lib/use-app-locale";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import type { ChannelListItem } from "../../../channels/types";
import { untilContentEnds } from "../../content-end";
import { trFor } from "../../delivery-copy";
import { editOverlapLines } from "../../edit-overlaps";
import { checkScheduleConflicts } from "../../services/publications-api";
import { reachesSyncGroup, runSyncPhaseCheck, type SyncPhaseRows } from "../../sync-phase";
import { reachedChannels, type TargetSelection } from "../../target-picker";
import type { Priority, PublicationSchedule, ScheduleConflict } from "../../types";
import type { ProgramContent } from "../../program-edit";
import { SplitSyncGroupNotice } from "../SplitSyncGroupNotice";
import { SyncPhaseNotice } from "../SyncPhaseNotice";
import { loadContentEndsAt } from "./load-program-stage";
import { useProgramZoneDurations } from "./useProgramZoneDurations";

type ConflictState = { status: "checking" } | { status: "failed" } | { status: "done"; list: ScheduleConflict[]; aired: PublicationSchedule | null };

function ConfirmBody({
  publicationId,
  schedule,
  priority,
  content,
  isFirstPublish,
  checkConflicts,
  removedTargets,
  contentNotes,
  channels,
  selection,
  publishError,
  busy,
  onCancel,
  onConfirm,
}: {
  publicationId: string;
  schedule: PublicationSchedule | null;
  priority: Priority;
  content: ProgramContent;
  isFirstPublish: boolean;
  checkConflicts: (schedule: PublicationSchedule | null) => Promise<ScheduleConflict[]>;
  removedTargets: string[];
  contentNotes: string[];
  channels: readonly ChannelListItem[];
  selection: TargetSelection;
  publishError: string | null;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const tr = trFor(useAppLocale());
  const [conflicts, setConflicts] = useState<ConflictState>({ status: "checking" });
  const [phase, setPhase] = useState<SyncPhaseRows>({ status: "idle" });
  const layoutZones = useProgramZoneDurations(content);
  const overlaps = conflicts.status === "done" ? editOverlapLines(conflicts.list, conflicts.aired, reachedChannels(channels, selection), tr) : [];

  useEffect(() => {
    let alive = true;
    const check = async () => {
      // The Program stops when its content runs out, so later Programs do not overlap it.
      const aired = schedule && untilContentEnds(schedule, await loadContentEndsAt(content));
      return { aired, list: await checkConflicts(aired) };
    };
    check()
      .then(({ aired, list }) => {
        if (!alive) return undefined;
        setConflicts({ status: "done", list, aired });
        if (!schedule || !aired) return undefined;
        // After the conflict list, so a failed first call shows its own line and no second one.
        const self = { publicationId, channels, selection, schedule, endsAt: aired.ends_at, priority, isLayout: content.type === "composition" };
        if (reachesSyncGroup(channels, selection)) setPhase({ status: "checking" });
        return runSyncPhaseCheck(self, list, checkScheduleConflicts)
          .then((rows) => {
            if (alive) setPhase({ status: "done", self, rows });
          })
          .catch(() => {
            if (alive) setPhase({ status: "failed" });
          });
      })
      .catch(() => {
        if (alive) setConflicts({ status: "failed" });
      });
    return () => {
      alive = false;
    };
    // Runs once per open: the dialog body is mounted fresh each time it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <DialogHeader>
        <DialogTitle>{isFirstPublish ? tr("เผยแพร่ Program?", "Publish Program?") : tr("เผยแพร่การแก้ไข?", "Publish changes?")}</DialogTitle>
        <DialogDescription>
          {isFirstPublish
            ? tr("Program จะถูกเผยแพร่ จอจะเริ่มเล่นเมื่อเช็คข้อมูลรอบถัดไป", "This publishes the Program. Screens start playing it on their next poll.")
            : tr(
                "Program ที่เผยแพร่อยู่จะถูกอัปเดต ทุกการแก้ไขจะเผยแพร่พร้อมกัน และจอจะเปลี่ยนเป็นเวอร์ชันใหม่เมื่อเช็คข้อมูลรอบถัดไป",
                "This updates the published Program. Every change is published together, and screens switch to the new version on their next poll.",
              )}
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-3 text-sm">
        {removedTargets.length > 0 && (
          <p className="rounded-lg bg-warning-muted px-3 py-2 text-warning">
            {tr(`จะเอาเป้าหมายออก ${removedTargets.length} รายการ:`, `Will remove ${removedTargets.length} target${removedTargets.length > 1 ? "s" : ""}:`)}{" "}
            {removedTargets.join(", ")}
          </p>
        )}
        {contentNotes.map((note) => (
          <p
            key={note}
            className="rounded-lg bg-muted px-3 py-2 text-muted-foreground"
          >
            {note}
          </p>
        ))}
        <SplitSyncGroupNotice
          channels={channels}
          selection={selection}
          zones={layoutZones}
        />
        {conflicts.status === "checking" && (
          <p className="text-muted-foreground">{tr("กำลังเช็คว่าเวลาทับกับ Program อื่นหรือไม่…", "Checking schedule conflicts…")}</p>
        )}
        {conflicts.status === "failed" && (
          <p className="text-muted-foreground">
            {tr("เช็คเวลาที่ทับกันไม่สำเร็จ ยังเผยแพร่ได้", "Could not check schedule conflicts. You can still publish.")}
          </p>
        )}
        {overlaps.length > 0 && (
          <ul className="flex flex-col gap-1.5 rounded-lg bg-warning-muted px-3 py-2 text-warning">
            {overlaps.map(({ id, text }) => (
              <li key={id}>{text}</li>
            ))}
          </ul>
        )}
        <SyncPhaseNotice
          state={phase}
          zoneSeconds={layoutZones === undefined ? undefined : (layoutZones?.map((zone) => zone.seconds) ?? null)}
        />
        {publishError && (
          <p
            role="alert"
            className="rounded-lg bg-error-muted px-3 py-2 text-error"
          >
            {publishError}
          </p>
        )}
      </div>
      <DialogFooter>
        <Button
          variant="outline"
          onClick={onCancel}
          disabled={busy}
        >
          {tr("ยกเลิก", "Cancel")}
        </Button>
        <Button
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? tr("กำลังเผยแพร่…", "Publishing…") : tr("เผยแพร่", "Publish")}
        </Button>
      </DialogFooter>
    </>
  );
}

export function PublishChangesDialog({
  open,
  onClose,
  ...body
}: {
  open: boolean;
  onClose: () => void;
  publicationId: string;
  schedule: PublicationSchedule | null;
  priority: Priority;
  content: ProgramContent;
  isFirstPublish: boolean;
  checkConflicts: (schedule: PublicationSchedule | null) => Promise<ScheduleConflict[]>;
  removedTargets: string[];
  contentNotes: string[];
  channels: readonly ChannelListItem[];
  selection: TargetSelection;
  publishError: string | null;
  busy: boolean;
  onConfirm: () => void;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !next && !body.busy && onClose()}
    >
      <DialogContent>
        {open && (
          <ConfirmBody
            {...body}
            onCancel={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
