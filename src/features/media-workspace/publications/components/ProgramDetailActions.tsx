"use client";

import { useState } from "react";
import Link from "next/link";
import type { AppLocale } from "@/lib/app-locale";
import { MoreIcon } from "@/components/ui/icons";
import { Button, buttonClasses, buttonVariants } from "@/components/ui/Button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/lovable/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/lovable/dropdown-menu";
import { detailCopy } from "../detail-copy";
import { CONFIRM_COPY, CONFIRM_COPY_TH } from "./edit/confirm-copy";

/** What the stored status allows (ADR 0138 decision 9): a Draft is edited or deleted, a published Program is edited,
 *  duplicated or ended, an ended one only duplicated. */
export type ActionKind = "draft" | "active" | "ended";

export function ProgramDetailActions({
  kind,
  editHref,
  previewHref,
  locale,
  isBusy,
  onDuplicate,
  onEnd,
  onDelete,
}: {
  kind: ActionKind;
  editHref: string;
  previewHref: string | null;
  locale: AppLocale;
  isBusy: boolean;
  onDuplicate: () => void;
  onEnd: () => void;
  onDelete: () => void;
}) {
  const copy = detailCopy(locale);
  const confirmCopy = locale === "th" ? CONFIRM_COPY_TH : CONFIRM_COPY;
  const [pending, setPending] = useState<"end" | "delete" | null>(null);

  return (
    <div className="flex items-center gap-2">
      {previewHref && (
        <Link
          href={previewHref}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClasses("secondary")}
        >
          {copy.preview}
        </Link>
      )}
      {kind !== "ended" && (
        <Link
          href={editHref}
          className={buttonClasses("primary")}
        >
          {kind === "draft" ? copy.editDraft : copy.edit}
        </Link>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            disabled={isBusy}
            aria-label={copy.moreActions}
          >
            <MoreIcon className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {kind !== "draft" && <DropdownMenuItem onSelect={onDuplicate}>{copy.duplicate}</DropdownMenuItem>}
          {kind === "active" && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-error focus:text-error"
                onSelect={() => setPending("end")}
              >
                {copy.end}
              </DropdownMenuItem>
            </>
          )}
          {kind === "draft" && (
            <DropdownMenuItem
              className="text-error focus:text-error"
              onSelect={() => setPending("delete")}
            >
              {copy.delete}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog
        open={pending !== null}
        onOpenChange={(open) => !open && setPending(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{pending && confirmCopy[pending].title}</AlertDialogTitle>
            <AlertDialogDescription>{pending && confirmCopy[pending].body}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{copy.cancel}</AlertDialogCancel>
            <AlertDialogAction
              className={buttonVariants({ variant: "destructive" })}
              onClick={() => {
                const action = pending;
                setPending(null);
                if (action === "end") onEnd();
                if (action === "delete") onDelete();
              }}
            >
              {pending && confirmCopy[pending].action}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
