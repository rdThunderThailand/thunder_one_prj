"use client";

import { useEffect, useState } from "react";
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
import { checkScheduleConflicts } from "../../services/publications-api";
import { reachesSyncGroup, runSyncPhaseCheck, type SyncPhaseRows } from "../../sync-phase";
import type { TargetSelection } from "../../target-picker";
import type { Priority, PublicationSchedule, ScheduleConflict } from "../../types";
import type { ProgramContent } from "../../program-edit";
import { SplitSyncGroupNotice } from "../SplitSyncGroupNotice";
import { SyncPhaseNotice } from "../SyncPhaseNotice";
import { useProgramZoneDurations } from "./useProgramZoneDurations";

type ConflictState = { status: "checking" } | { status: "failed" } | { status: "done"; list: ScheduleConflict[] };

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
  checkConflicts: () => Promise<ScheduleConflict[]>;
  removedTargets: string[];
  contentNotes: string[];
  channels: readonly ChannelListItem[];
  selection: TargetSelection;
  publishError: string | null;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const [conflicts, setConflicts] = useState<ConflictState>({ status: "checking" });
  const [phase, setPhase] = useState<SyncPhaseRows>({ status: "idle" });
  const layoutZones = useProgramZoneDurations(content);

  useEffect(() => {
    let alive = true;
    checkConflicts()
      .then((list) => {
        if (!alive) return undefined;
        setConflicts({ status: "done", list });
        if (!schedule) return undefined;
        // After the conflict list, so a failed first call shows its own line and no second one.
        const self = { publicationId, channels, selection, schedule, priority, isLayout: content.type === "composition" };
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
        <DialogTitle>{isFirstPublish ? "Publish Program?" : "Publish changes?"}</DialogTitle>
        <DialogDescription>
          {isFirstPublish
            ? "This publishes the Program. Screens start playing it on their next poll."
            : "This updates the published Program. Every change is published together, and screens switch to the new version on their next poll."}
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-3 text-sm">
        {removedTargets.length > 0 && (
          <p className="rounded-lg bg-warning-muted px-3 py-2 text-warning">
            Will remove {removedTargets.length} target{removedTargets.length > 1 ? "s" : ""}:{" "}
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
          <p className="text-muted-foreground">Checking schedule conflicts…</p>
        )}
        {conflicts.status === "failed" && (
          <p className="text-muted-foreground">
            Could not check schedule conflicts. You can still publish.
          </p>
        )}
        {conflicts.status === "done" && conflicts.list.length > 0 && (
          <ul className="flex flex-col gap-1.5 rounded-lg bg-warning-muted px-3 py-2 text-warning">
            {conflicts.list.map((c) => (
              <li key={c.publication_id}>
                Overlaps “{c.name}” ({c.priority})
                {c.blocks && " — cannot share a screen with this Program"}
                {!c.blocks && c.would_be_suppressed && " — this Program would be suppressed"}
                {!c.blocks && c.would_suppress && " — this Program would take over"}
              </li>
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
          Cancel
        </Button>
        <Button
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? "Publishing…" : "Publish"}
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
  checkConflicts: () => Promise<ScheduleConflict[]>;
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
