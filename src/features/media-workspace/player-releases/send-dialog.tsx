"use client";

import { useState } from "react";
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
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/lovable/checkbox";
import { compareVersions, runningVersion, type ReleaseOption } from "./device-detail";
import type { FleetDevice } from "./device-state";
import { canJoinGroup, leavingGroup, WARN_ABOVE } from "./send-plan";
import type { FleetTargets } from "./update-state";

const TIMELINE = [
  ["ภายใน 1 ชั่วโมง", "เครื่องที่ออนไลน์เริ่มดาวน์โหลด จอยังเล่นตามปกติ"],
  ["02:00–04:00", "ติดตั้งแล้วเปิด Player ใหม่ จออาจดับชั่วครู่"],
  ["ติดตั้งเสร็จ", "เครื่องยืนยันกลับมา ดูผลได้ที่หน้านี้"],
];

/** Says what a send does before it happens (ADR 0145 decisions 3 and 4). Mounted only while it is open. */
export function SendDialog({ devices, release, targets, progress, onSend, onSeeGroup, onClose }: {
  /** The devices to send to, before narrowing to one Tenant. */
  devices: FleetDevice[];
  release: ReleaseOption;
  targets: FleetTargets;
  /** How many are done, or null when nothing is being sent. */
  progress: number | null;
  onSend: (devices: FleetDevice[], isJoining: boolean) => void;
  onSeeGroup: () => void;
  onClose: () => void;
}) {
  const [tenantId, setTenantId] = useState("");
  const [isKept, setIsKept] = useState(true);
  const tenants = [...Map.groupBy(devices, (device) => device.tenant_id)].map(([id, list]) => ({ id, name: list[0].tenant_name ?? "ไม่มีชื่อ Tenant", count: list.length }));
  const list = tenantId ? devices.filter((device) => device.tenant_id === tenantId) : devices;
  const shownTenants = tenants.filter((tenant) => !tenantId || tenant.id === tenantId);
  const from = [...new Set(list.map((device) => runningVersion(device) ?? "ไม่ทราบ"))].sort(compareVersions);
  const canJoin = canJoinGroup(release.id, targets);
  const isJoining = canJoin && isKept;
  const leaving = leavingGroup(list, isJoining).length;
  const isSending = progress !== null;
  const isBig = list.length > WARN_ABOVE;

  return (
    <AlertDialog open onOpenChange={(next) => { if (!next && !isSending) onClose(); }}>
      <AlertDialogContent className="max-h-[90dvh] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle>อัปเดต {list.length} เครื่องเป็น {release.version}?</AlertDialogTitle>
          <AlertDialogDescription>จากเวอร์ชัน {from.join(", ")}</AlertDialogDescription>
        </AlertDialogHeader>

        <div className="grid gap-4 text-sm">
          <ul className="grid max-h-40 gap-1 overflow-y-auto rounded-lg border border-border p-3">
            {shownTenants.map((tenant) => (
              <li key={tenant.id} className="flex justify-between gap-3">
                <span>{tenant.name}</span>
                <span className="whitespace-nowrap text-muted-foreground">{tenant.count} เครื่อง</span>
              </li>
            ))}
          </ul>

          {devices.length > WARN_ABOVE && (
            <div className={`grid gap-2 rounded-lg border p-3 ${isBig ? "border-warning/30 bg-warning-muted" : "border-border"}`}>
              {isBig ? (
                <div role="alert" className="grid gap-1">
                  <p className="font-semibold">จะส่งพร้อมกันเกิน {WARN_ABOVE} เครื่อง</p>
                  <p>ถ้าเวอร์ชันนี้มีปัญหา ทุกเครื่องจะเจอพร้อมกัน ลองกับ Tenant เดียวก่อนได้</p>
                </div>
              ) : (
                <p className="font-semibold">ส่ง Tenant นี้ก่อน เครื่องอื่นยังไม่ส่ง</p>
              )}
              <select
                aria-label="ส่งให้ Tenant ไหนก่อน"
                value={tenantId}
                disabled={isSending}
                onChange={(event) => setTenantId(event.target.value)}
                className="h-9 rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">ส่งทุก Tenant ({devices.length} เครื่อง)</option>
                {tenants.map((tenant) => <option key={tenant.id} value={tenant.id}>เฉพาะ {tenant.name} ({tenant.count} เครื่อง)</option>)}
              </select>
            </div>
          )}

          <ol className="grid gap-2">
            {TIMELINE.map(([when, what]) => (
              <li key={when} className="grid grid-cols-[7.5rem_1fr] gap-3">
                <span className="font-semibold">{when}</span>
                <span className="text-muted-foreground">{what}</span>
              </li>
            ))}
          </ol>

          {canJoin && (
            <label className="flex items-start gap-3 rounded-lg border border-border p-3">
              <Checkbox className="mt-0.5" checked={isKept} disabled={isSending} onCheckedChange={(next) => setIsKept(next === true)} />
              <span className="grid gap-0.5">
                <span className="font-medium">ให้เครื่องเหล่านี้อยู่ในกลุ่มอัปเดต</span>
                <span className="text-xs text-muted-foreground">ครั้งหน้าพอเปลี่ยนเวอร์ชันของกลุ่ม เครื่องเหล่านี้จะได้ด้วยโดยไม่ต้องเลือกใหม่</span>
              </span>
            </label>
          )}

          {leaving > 0 && (
            <p className="rounded-lg bg-muted p-3">
              {leaving} เครื่องจะเลิกตามกลุ่มอัปเดต และใช้เวอร์ชันที่ส่งครั้งนี้แทน ถ้าต้องการเปลี่ยนทั้งกลุ่ม ไปที่{" "}
              <Button variant="link" className="h-auto p-0 underline" disabled={isSending} onClick={onSeeGroup}>แท็บอัปเดตอัตโนมัติ</Button>
            </p>
          )}
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isSending}>ยกเลิก</AlertDialogCancel>
          <AlertDialogAction
            disabled={isSending}
            onClick={(event) => {
              event.preventDefault();
              onSend(list, isJoining);
            }}
          >
            {isSending ? `กำลังส่ง ${progress} จาก ${list.length}…` : `อัปเดต ${list.length} เครื่อง`}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
