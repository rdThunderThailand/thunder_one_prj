"use client";

import Link from "next/link";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { NoAccess } from "@/components/ui/NoAccess";
import type { ClassifiedError } from "@/lib/api/api-error";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../delivery-copy";

/** The draft `?id=` names could not be opened. */
export function DraftResumeFailure({ failure, retrying, onRetry }: { failure: ClassifiedError; retrying: boolean; onRetry: () => void }) {
  const tr = trFor(useAppLocale());
  return (
    <>
      {failure.kind === "forbidden" ? (
        <NoAccess message={failure.message} />
      ) : (
        <Card className="p-6">
          <p className="text-center text-sm text-error">{failure.message}</p>
        </Card>
      )}
      <div className="mt-4 flex justify-center gap-3">
        {failure.kind === "retryable" && (
          <Button variant="primary" onClick={onRetry} disabled={retrying}>
            {retrying ? tr("กำลังโหลด…", "Loading…") : tr("ลองใหม่", "Try again")}
          </Button>
        )}
        <Link href="/media-workspace/program" className={buttonClasses("secondary")}>
          {tr("กลับไปยังรายการ", "Back to the list")}
        </Link>
      </div>
    </>
  );
}

/** Someone else saved this draft first (docs/adr/0003): load theirs, or save over it. */
export function RevisionConflictBanner({ message, busy, onReload, onOverwrite }: {
  message: string;
  busy: boolean;
  onReload: () => void;
  onOverwrite: () => void;
}) {
  const tr = trFor(useAppLocale());
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-warning/30 bg-warning-muted px-4 py-3 text-sm text-warning">
      <span>{message}</span>
      <div className="flex shrink-0 gap-2">
        <Button
          variant="outline"
          className="px-3 py-1.5 text-xs"
          onClick={onReload}
          disabled={busy}
        >
          {busy ? tr("กำลังโหลด…", "Loading…") : tr("โหลดใหม่", "Reload")}
        </Button>
        <Button
          variant="primary"
          className="px-3 py-1.5 text-xs"
          onClick={onOverwrite}
          disabled={busy}
        >
          {busy ? tr("กำลังโหลด…", "Loading…") : tr("บันทึกทับ", "Overwrite")}
        </Button>
      </div>
    </div>
  );
}
