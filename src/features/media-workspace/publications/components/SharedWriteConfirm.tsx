"use client";

import { useRef, useState, type ReactNode } from "react";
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
import { useAppLocale } from "@/lib/use-app-locale";

import { trFor } from "../delivery-copy";
import { countText } from "../program-text";

export type SharedSubject = "Playlist" | "Layout";

/** Shown next to Save once the choice differs, whether or not a dialog follows (ADR 0083). */
export function SharedWriteNote({ subject, programCount = null }: { subject: SharedSubject; programCount?: number | null }) {
  const tr = trFor(useAppLocale());
  return (
    <div className="rounded-lg border border-warning/30 bg-warning-muted p-3 text-sm text-warning">
      {programCount !== null && programCount > 0 && <p className="font-semibold">{tr(`${subject} นี้ใช้อยู่ใน ${programCount} Program`, `This ${subject} is used in ${countText(programCount, "Program", tr)}`)}</p>}
      <p>{tr(
          `กดบันทึกแล้วเปลี่ยนที่ ${subject} ทันที ถึงจะทิ้งแบบร่างนี้ก็ไม่ย้อนกลับ Program ที่เผยแพร่อยู่จะเปลี่ยนเมื่อกด "Publish Changes"`,
          `Saving changes the ${subject} right away, and discarding this draft does not undo it. Published Programs change after "Publish Changes".`,
        )}</p>
    </div>
  );
}

/**
 * Confirmation for a write to a Playlist / Layout that other Programs use. `confirm(count)` opens the
 * dialog and resolves with the operator's answer; closing the dialog counts as Cancel. Render `dialog`
 * once next to the control.
 */
export function useSharedWriteConfirm(subject: SharedSubject): {
  confirm: (count: number) => Promise<boolean>;
  dialog: ReactNode;
} {
  const tr = trFor(useAppLocale());
  const [asking, setAsking] = useState<number | null>(null);
  const answer = useRef<((confirmed: boolean) => void) | null>(null);

  const settle = (confirmed: boolean) => {
    answer.current?.(confirmed);
    answer.current = null;
    setAsking(null);
  };

  const confirm = (count: number) =>
    new Promise<boolean>((resolve) => {
      answer.current = resolve;
      setAsking(count);
    });

  const dialog = (
    <AlertDialog open={asking !== null} onOpenChange={(open) => !open && settle(false)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{tr(`เปลี่ยนลำดับการเล่นของ ${subject}?`, `Change the play order of the ${subject}?`)}</AlertDialogTitle>
          <AlertDialogDescription>
            {tr(
              `${subject} นี้ใช้อยู่ใน ${asking} Program ที่เผยแพร่หรือตั้งเวลาไว้ กดบันทึกแล้วเปลี่ยนที่ ${subject} ทันที ถึงจะทิ้งแบบร่างนี้ค่าที่บันทึกก็ยังอยู่ ส่วน Program ที่เผยแพร่อยู่จะเปลี่ยนเมื่อกด "Publish Changes"`,
              `This ${subject} is used in ${countText(asking ?? 0, "Program", tr)}, published or scheduled. Saving changes the ${subject} right away, and discarding this draft does not undo it. Published Programs change after "Publish Changes".`,
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{tr("ยกเลิก", "Cancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={() => settle(true)}>{tr(`บันทึกลง ${subject}`, `Save to the ${subject}`)}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return { confirm, dialog };
}
