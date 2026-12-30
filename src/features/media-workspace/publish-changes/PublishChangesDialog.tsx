"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { CheckIcon } from "@/components/ui/icons";
import { classifyApiError } from "@/lib/api/api-error";
import { useAppLocale } from "@/lib/use-app-locale";
import type { MediaAsset } from "@/types/domain";
import { useLiveAssets } from "../assets/use-live-assets";
import { trFor } from "../publications/delivery-copy";
import { AffectedSyncSplitNotice } from "./AffectedSyncSplitNotice";
import type { AffectedProgram, PublishChangesResult } from "./publish-changes-api";
import { publishedInLabel } from "./published-in-label";
import { isUnready, unreadyFiles } from "./unready-files";
import { UnreadyFilesNotice } from "./UnreadyFilesNotice";

type Phase =
  | { kind: "confirm" }
  | { kind: "publishing" }
  | { kind: "done"; result: PublishChangesResult }
  | { kind: "failed"; programName: string | null; reason: string };

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function formatSchedule(program: AffectedProgram) {
  const format = (value: string) =>
    new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
  if (!program.startsAt && !program.endsAt) return "Not scheduled";
  if (!program.startsAt) return `Until ${format(program.endsAt!)}`;
  if (!program.endsAt) return `From ${format(program.startsAt)}`;
  return `${format(program.startsAt)} – ${format(program.endsAt)}`;
}

/** Publish Changes confirm → publishing → updated / failed (ADR 0078 §8); `onConfirm` omitted makes it
 *  the read-only "Published in N Programs" list (§9). Mount it only while open so every open starts fresh. */
export function PublishChangesDialog({
  contentLabel,
  items,
  library,
  programs,
  onConfirm,
  hasRemoveOnNote = false,
  fixAction,
  onGoToFile,
  onPublished,
  onClose,
}: {
  contentLabel: "playlist" | "layout";
  /** What the draft plays now, because Publish Changes saves it first. */
  items: Parameters<typeof unreadyFiles>[0];
  library: MediaAsset[];
  programs: AffectedProgram[];
  onConfirm?: () => Promise<PublishChangesResult>;
  /** Opened by a Save that moved a Playlist item's Remove on time (ADR 0139 §6). */
  hasRemoveOnNote?: boolean;
  /** Shown beside Close when a publish fails and the editor can point at what to fix (CU-14ynqxzqht6). */
  fixAction?: { label: string; run: () => void };
  onGoToFile?: (assetId: string) => void;
  onPublished: () => void;
  onClose: () => void;
}) {
  const tr = trFor(useAppLocale());
  const [phase, setPhase] = useState<Phase>({ kind: "confirm" });
  const isPublishing = phase.kind === "publishing";
  // The draft cannot change behind the dialog, so the files are picked once and only their state moves.
  const [files] = useState(() => (onConfirm ? unreadyFiles(items, library, Date.now()) : []));
  const { assets: liveFiles, transcodes } = useLiveAssets(files, phase.kind === "confirm");

  const confirm = () => {
    if (!onConfirm) return;
    setPhase({ kind: "publishing" });
    onConfirm()
      .then((result) => {
        setPhase({ kind: "done", result });
        onPublished();
      })
      .catch((err: unknown) => {
        const failure = classifyApiError(err, "Publish ไม่สำเร็จ ยังไม่มีการเปลี่ยนแปลงกับ Program ใดเลย");
        setPhase({
          kind: "failed",
          programName: failure.reason === "program-refused" ? (failure.names?.[0] ?? null) : null,
          reason: failure.message,
        });
      });
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !isPublishing) onClose(); }}>
      <DialogContent className="max-w-lg">
        {phase.kind === "confirm" && (
          <>
            <DialogHeader>
              <DialogTitle>{onConfirm ? "Publish Changes" : publishedInLabel(programs.length, tr)}</DialogTitle>
              <DialogDescription>
                {onConfirm
                  ? `This ${contentLabel} is published in ${plural(programs.length, "program")}. Changes will be applied to the following programs and their assigned channels.`
                  : tr("ไม่รวม Program ที่เป็น Draft", "Draft Programs are not included.")}
              </DialogDescription>
            </DialogHeader>
            {hasRemoveOnNote && (
              <p className="text-sm text-muted-foreground">จอจะรู้เวลานำออกหลังกด Publish Changes</p>
            )}
            <ul className="max-h-72 space-y-2 overflow-y-auto">
              {programs.map((program) => (
                <li key={program.id} className="rounded-lg border border-border bg-card px-3 py-2">
                  <p className="truncate text-sm font-semibold text-foreground">{program.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {plural(program.channelCount, "channel")} · {formatSchedule(program)}
                  </p>
                  {program.viaComposition && (
                    <p className="text-xs text-muted-foreground">via {program.viaComposition.name}</p>
                  )}
                </li>
              ))}
            </ul>
            <UnreadyFilesNotice files={liveFiles} transcodes={transcodes} onGoToFile={onGoToFile} />
            {onConfirm && <AffectedSyncSplitNotice programs={programs} hasRemoveOn={hasRemoveOnNote} />}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                {onConfirm ? "Cancel" : "Close"}
              </Button>
              {onConfirm && (
                <Button type="button" onClick={confirm} disabled={liveFiles.some(isUnready)}>
                  Publish Changes
                </Button>
              )}
            </DialogFooter>
          </>
        )}
        {phase.kind === "publishing" && (
          <div role="status" className="flex flex-col items-center gap-3 py-6 text-center">
            <span className="h-10 w-10 animate-spin rounded-full border-4 border-accent border-t-primary" aria-hidden="true" />
            <DialogTitle>Publishing…</DialogTitle>
            <DialogDescription>
              Updating {contentLabel} and sending to {plural(programs.length, "program")}.
            </DialogDescription>
          </div>
        )}
        {phase.kind === "done" && (
          <>
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-success-muted text-success">
                <CheckIcon className="h-6 w-6" />
              </span>
              <DialogTitle className="text-success">Updated</DialogTitle>
              <DialogDescription>
                Changes have been applied to {plural(phase.result.programCount, "program")} ({plural(phase.result.channelCount, "channel")}).
              </DialogDescription>
            </div>
            <DialogFooter>
              <Button type="button" onClick={onClose}>Close</Button>
            </DialogFooter>
          </>
        )}
        {phase.kind === "failed" && (
          <>
            <DialogHeader>
              <DialogTitle className="text-error">Publish failed</DialogTitle>
              <DialogDescription>
                {phase.programName ? `Program “${phase.programName}” — ` : ""}
                {phase.reason}
              </DialogDescription>
              <p className="text-xs text-muted-foreground">Nothing was changed on any program.</p>
            </DialogHeader>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>Close</Button>
              {fixAction && <Button type="button" onClick={fixAction.run}>{fixAction.label}</Button>}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
