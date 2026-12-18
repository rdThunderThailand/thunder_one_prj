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

export type SharedSubject = "Playlist" | "Layout";

/** Shown next to Save once the choice differs, whether or not a dialog follows (ADR 0083). */
export function SharedWriteNote({ subject, programCount = null }: { subject: SharedSubject; programCount?: number | null }) {
  return (
    <div className="rounded-lg border border-warning/30 bg-warning-muted p-3 text-sm text-warning">
      {programCount !== null && programCount > 0 && <p className="font-semibold">{`${subject} นี้ใช้อยู่ใน ${programCount} Program`}</p>}
      <p>{`กดบันทึกแล้วเปลี่ยนที่ ${subject} ทันที ถึงจะทิ้งแบบร่างนี้ก็ไม่ย้อนกลับ Program ที่เผยแพร่อยู่จะเปลี่ยนเมื่อกด "Publish Changes"`}</p>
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
          <AlertDialogTitle>{`เปลี่ยนลำดับการเล่นของ ${subject}?`}</AlertDialogTitle>
          <AlertDialogDescription>
            {`${subject} นี้ใช้อยู่ใน ${asking} Program ที่เผยแพร่หรือตั้งเวลาไว้ กดบันทึกแล้วเปลี่ยนที่ ${subject} ทันที ถึงจะทิ้งแบบร่างนี้ค่าที่บันทึกก็ยังอยู่ ส่วน Program ที่เผยแพร่อยู่จะเปลี่ยนเมื่อกด "Publish Changes"`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>ยกเลิก</AlertDialogCancel>
          <AlertDialogAction onClick={() => settle(true)}>{`บันทึกลง ${subject}`}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return { confirm, dialog };
}
