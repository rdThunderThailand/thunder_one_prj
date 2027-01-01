"use client";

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

/** The device panel stays open beside the list, so one click on another device could drop what was typed. */
export function DiscardDialog({ deviceName, onStay, onDiscard }: { deviceName: string; onStay: () => void; onDiscard: () => void }) {
  return (
    <AlertDialog open onOpenChange={(next) => { if (!next) onStay(); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>ทิ้งการแก้ไขที่ยังไม่บันทึก?</AlertDialogTitle>
          <AlertDialogDescription>สิ่งที่แก้ไว้ของ {deviceName} จะหายไป</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>แก้ต่อ</AlertDialogCancel>
          <AlertDialogAction onClick={onDiscard}>ทิ้งการแก้ไข</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
