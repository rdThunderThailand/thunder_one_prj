"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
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
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Label } from "@/components/ui/lovable/label";
import { thaiError } from "./device-detail";
import { formatThaiTime } from "./device-state";
import type { ApprovedRelease } from "./fleet";
import { ReleaseNote } from "./release-note";

type Result = { data: unknown } | { error: string };

/** The version of the update group or of the remaining devices, and pausing it. Saving reaches devices nobody ticked, so it asks first. */
export function TargetForm({ name, current, picker, onPause }: {
  /** Who gets the version, as the confirm dialog says it. */
  name: string;
  current: { release_id: string | null; paused: boolean; policy_revision: number; updated_at: string } | null;
  /** Choosing a version. Absent when a list did not load: then only pausing is offered. */
  picker?: {
    approved: ApprovedRelease[];
    /** Chosen on the versions tab and not saved yet (ADR 0028 §11 amendment 3 item 4). */
    preselected?: string | null;
    /** What saving this version does, with the number of devices. */
    effect: (version: string) => string;
    onSave: (releaseId: string | null) => Promise<Result>;
  };
  onPause: (isPaused: boolean) => Promise<Result>;
}) {
  const router = useRouter();
  const [isSending, setIsSending] = useState(false);
  const [isRefreshing, startRefresh] = useTransition();
  const isBusy = isSending || isRefreshing;
  const [error, setError] = useState("");
  const [isAsking, setIsAsking] = useState(false);
  // Undefined means untouched; an empty string is "no version".
  const [draft, setDraft] = useState(() => picker?.approved.find(({ id }) => id === picker.preselected)?.id);
  const saved = current?.release_id ?? "";
  const value = draft ?? saved;
  const chosen = picker?.approved.find(({ id }) => id === value);
  const version = chosen?.version;

  async function run(action: () => Promise<Result>, isSave: boolean) {
    setIsSending(true);
    setError("");
    const result = await action();
    setIsSending(false);
    setIsAsking(false);
    if ("error" in result) {
      setError(thaiError(result.error));
      return;
    }
    // Together with the fresh data, so the old version never flashes back.
    startRefresh(() => {
      if (isSave) setDraft(undefined);
      router.refresh();
    });
  }

  return (
    <div className="grid justify-items-start gap-3">
      {picker && <Label htmlFor={`target-${name}`}>เวอร์ชันของ{name}</Label>}
      <div className="flex w-full flex-wrap items-center gap-3">
        {picker && (
          <>
            <select
              id={`target-${name}`}
              value={value}
              disabled={isBusy}
              onChange={(event) => setDraft(event.target.value)}
              className="h-10 w-full max-w-md rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="">ไม่มีเวอร์ชัน</option>
              {picker.approved.map((release) => <option key={release.id} value={release.id}>{release.version} · {release.name}</option>)}
            </select>
            <Button disabled={isBusy || value === saved} onClick={() => setIsAsking(true)}>บันทึกเวอร์ชัน</Button>
          </>
        )}
        {current && (
          <Button variant="outline" disabled={isBusy} onClick={() => void run(() => onPause(!current.paused), false)}>
            {current.paused ? "อัปเดตต่อ" : "พักการอัปเดต"}
          </Button>
        )}
        {current?.paused && <Badge variant="warning">พักอยู่</Badge>}
      </div>
      <ReleaseNote text={chosen?.description} />
      {value !== saved && <p role="status" className="text-sm text-muted-foreground">ยังไม่บันทึก กดบันทึกเวอร์ชันเพื่อเริ่มใช้</p>}
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
      {current && <p className="text-xs text-muted-foreground">แก้ครั้งที่ {current.policy_revision} เมื่อ {formatThaiTime(current.updated_at)}</p>}

      <AlertDialog open={isAsking} onOpenChange={(next) => { if (!isSending) setIsAsking(next); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{version ? `ตั้งเวอร์ชันของ${name}เป็น ${version}?` : `ให้${name}ไม่มีเวอร์ชัน?`}</AlertDialogTitle>
            <AlertDialogDescription>
              {version && picker ? picker.effect(version) : "เครื่องจะไม่ได้รับเวอร์ชันใหม่จากส่วนนี้ เครื่องที่ติดตั้งไปแล้วยังใช้ต่อได้"}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSending}>ยกเลิก</AlertDialogCancel>
            <AlertDialogAction
              disabled={isSending}
              onClick={(event) => {
                event.preventDefault();
                if (picker) void run(() => picker.onSave(value || null), true);
              }}
            >
              {isSending ? "กำลังบันทึก…" : "บันทึกเวอร์ชัน"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
