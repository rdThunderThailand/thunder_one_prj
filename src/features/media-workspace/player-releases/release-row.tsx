"use client";

import { useRef, useState } from "react";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/lovable/dropdown-menu";
import { MoreIcon } from "@/components/ui/icons";
import { admitPlayerRelease, deletePlayerRelease, revokePlayerRelease } from "./actions";
import { thaiError, type SupportLine } from "./device-detail";
import { formatThaiTime } from "./device-state";
import type { Release } from "./fleet";
import { ReleaseDetails } from "./release-details";
import { ReleaseEditDialog, type EditableField } from "./release-edit-dialog";
import { releaseStatus, STATUS_LABELS } from "./release-filter";
import { ReleaseNote } from "./release-note";
import { SupportMark } from "./support-mark";

type Result = { data: unknown } | { error: string };

const BADGE = { not_approved: "neutral", approved: "success", withdrawn: "danger" } as const;
const CONFIRM = {
  delete: { title: "ลบ", detail: "ไฟล์จะถูกลบและอัปโหลดเลขเวอร์ชันนี้ใหม่ได้ กู้คืนไม่ได้", action: "ลบเวอร์ชัน", busy: "กำลังลบ…" },
  withdraw: {
    title: "ถอน",
    detail: "เครื่องจะหยุดติดตั้งเวอร์ชันนี้และทิ้งไฟล์ที่กำลังดาวน์โหลด ถ้าตั้งเวอร์ชันนี้ไว้ในแท็บอัปเดตอัตโนมัติ ระบบจะเอาออกให้ เครื่องที่ติดตั้งไปแล้วยังใช้ต่อได้ ย้อนกลับไม่ได้",
    action: "ถอนเวอร์ชัน",
    busy: "กำลังถอน…",
  },
} as const;

/** One version. Busy and error state live here so the buttons, the menu and the status cell agree. */
export function ReleaseRow({ release, facts, group, onUpdateDevices, onSetForGroup }: {
  release: Release;
  /** Counts over every device, or null when the devices could not be loaded. */
  facts: { running: number; ready: number; support: SupportLine[] } | null;
  /** Set when this is the update group's version. */
  group: { isPaused: boolean } | null;
  onUpdateDevices: (releaseId: string) => void;
  onSetForGroup: (releaseId: string) => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<"" | "approve" | "confirm">("");
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState<keyof typeof CONFIRM | null>(null);
  const [editing, setEditing] = useState<EditableField | null>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const [isShowingFiles, setIsShowingFiles] = useState(false);
  const status = releaseStatus(release);
  const admittedId = release.admitted?.id;

  async function run(kind: "approve" | "confirm", action: () => Promise<Result>) {
    setBusy(kind);
    setError("");
    const result = await action();
    setBusy("");
    setConfirming(null);
    if ("error" in result) setError(thaiError(result.error));
    else router.refresh();
  }

  function confirm() {
    if (confirming === "delete") void run("confirm", () => deletePlayerRelease(release.id));
    else if (admittedId) void run("confirm", () => revokePlayerRelease(admittedId));
  }

  const badges = (
    <>
      <Badge variant={BADGE[status]}>{STATUS_LABELS[status]}</Badge>
      {group && <Badge variant={group.isPaused ? "warning" : "info"}>{group.isPaused ? "ตั้งไว้ให้กลุ่ม พักอยู่" : "ตั้งไว้ให้กลุ่ม"}</Badge>}
    </>
  );

  return (
    <tr className="border-b border-border align-top last:border-0">
      <td className="p-3">
        <ReleaseDetails release={release} badges={badges} isOpen={isShowingFiles} onOpenChange={setIsShowingFiles} />
        <span className="block text-xs text-muted-foreground">{release.display_name}</span>
        <span className="block text-xs text-muted-foreground">{formatThaiTime(release.created_at)}</span>
        <ReleaseNote text={release.description} className="mt-1 line-clamp-3 w-72" />
      </td>
      <td className="p-3">
        {facts && facts.support.length > 0 ? (
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {facts.support.map((line) => (
              <li key={line.key}>
                <SupportMark line={line} isNamed />
              </li>
            ))}
          </ul>
        ) : <span className="text-muted-foreground">{facts ? "ยังไม่มีเครื่องรายงาน" : "—"}</span>}
      </td>
      <td className="p-3">
        <div className="grid justify-items-start gap-1">
          <div className="flex flex-wrap items-center gap-2">{badges}</div>
          {facts && facts.running > 0 && <span className="text-xs text-muted-foreground">ใช้อยู่ {facts.running} เครื่อง</span>}
          {busy === "approve" && <p role="status" className="text-sm text-muted-foreground">กำลังตรวจไฟล์…</p>}
          {error && <p role="alert" className="text-sm text-error">{error}</p>}
        </div>
      </td>
      <td className="p-3">
        <div className="flex items-center justify-end gap-2">
          {status === "not_approved" && (
            <Button variant="outline" disabled={busy !== ""} onClick={() => void run("approve", () => admitPlayerRelease(release.id))}>อนุมัติ</Button>
          )}
          {status === "approved" && admittedId && facts && facts.ready > 0 && (
            <Button variant="outline" className="whitespace-nowrap" disabled={busy !== ""} onClick={() => onUpdateDevices(admittedId)}>อัปเดต {facts.ready} เครื่อง</Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button ref={menuButton} variant="outline" size="icon" aria-label={`เมนูของเวอร์ชัน ${release.version}`} disabled={busy !== ""}>
                <MoreIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {status === "approved" && admittedId && (
                <DropdownMenuItem onSelect={() => onSetForGroup(admittedId)}>ตั้งให้กลุ่มอัปเดต</DropdownMenuItem>
              )}
              <DropdownMenuItem onSelect={() => setIsShowingFiles(true)}>ดูและดาวน์โหลดไฟล์</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setEditing("name")}>เปลี่ยนชื่อ</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setEditing("description")}>แก้รายละเอียด</DropdownMenuItem>
              {status !== "withdrawn" && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-error focus:text-error" onSelect={() => setConfirming(status === "approved" ? "withdraw" : "delete")}>
                    {CONFIRM[status === "approved" ? "withdraw" : "delete"].action}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {editing && <ReleaseEditDialog release={release} field={editing} openedFrom={menuButton} onClose={() => setEditing(null)} />}
        <AlertDialog open={confirming !== null} onOpenChange={(next) => { if (busy === "" && !next) setConfirming(null); }}>
          {confirming && (
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{CONFIRM[confirming].title} {release.display_name} {release.version}?</AlertDialogTitle>
                <AlertDialogDescription>{CONFIRM[confirming].detail}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={busy !== ""}>ยกเลิก</AlertDialogCancel>
                <AlertDialogAction
                  disabled={busy !== ""}
                  onClick={(event) => {
                    event.preventDefault();
                    confirm();
                  }}
                  className="bg-error hover:bg-error"
                >
                  {busy === "confirm" ? CONFIRM[confirming].busy : CONFIRM[confirming].action}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          )}
        </AlertDialog>
      </td>
    </tr>
  );
}
