"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/Dialog";
import { TextField } from "@/components/ui/TextField";
import { canvasDraftErrors, canvasRequestFor, draftFromCanvas, parseScreenCanvas, type CanvasOutputDraft } from "../channels/canvas-output";
import { CanvasOutputFields } from "../channels/components/CanvasOutputSection";
import { renameDevice, setDeviceCanvasOutput, setDeviceTarget } from "./actions";
import { HEALTH, isUpdating, thaiError, updateOf, type ReleaseOption } from "./device-detail";
import { formatThaiTime, osOf, registryLabel, resolveVersion, type FleetDevice } from "./device-state";
import { DeviceTokenSection } from "./device-token-section";
import { DeviceUpdateStatus, DeviceVersionSection } from "./device-version-section";

const REFRESH_MS = 30_000;
const thai = (th: string) => th;

/** ADR 0142: one device's information, settings, version and token. Mount it with the device's id as key. */
export function DeviceDetailDialog({ device, devices, releases, canSetCanvas, onClose }: {
  device: FleetDevice;
  devices: FleetDevice[];
  releases: ReleaseOption[] | null;
  canSetCanvas: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const body = useRef<HTMLDivElement>(null);
  const canvas = parseScreenCanvas(device.canvas);
  const savedTarget = device.device_target?.release_id ?? null;
  // Undefined means untouched, so a refresh never overwrites what is being typed.
  const [nameDraft, setNameDraft] = useState<string>();
  const [canvasDraft, setCanvasDraft] = useState<CanvasOutputDraft>();
  const [targetDraft, setTargetDraft] = useState<string | null>();
  const [isSending, setIsSending] = useState(false);
  // Stays busy until the saved values are back, so a saved form never reads as unsaved.
  const [isRefreshing, startRefresh] = useTransition();
  const isSaving = isSending || isRefreshing;
  const [problems, setProblems] = useState<string[]>([]);
  const [isSaved, setIsSaved] = useState(false);

  const name = nameDraft ?? device.name;
  const draft = canvasDraft ?? draftFromCanvas(canvas);
  const target = targetDraft === undefined ? savedTarget : targetDraft;
  const nameError = name.trim() === "" ? "กรอกชื่อ Device" : undefined;
  const canvasErrors = canvasDraftErrors(draft, thai);
  const isNameChanged = name.trim() !== device.name;
  const isCanvasChanged = canvasDraft !== undefined && (Object.keys(canvasErrors).length > 0 || canvasRequestFor(canvas, draft).kind !== "none");
  const isTargetChanged = target !== savedTarget;
  const isDirty = isNameChanged || isCanvasChanged || isTargetChanged;
  const canSave = isDirty && !nameError && Object.keys(canvasErrors).length === 0;

  const update = updateOf(device);
  const isMoving = isUpdating(update);
  useEffect(() => {
    if (!isMoving) return;
    // shortcut: this refetches the whole device list, add a one-device read when the fleet grows
    const timer = setInterval(() => { if (!document.hidden) router.refresh(); }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [isMoving, router]);

  // Three separate calls: what succeeded stays saved, and what failed stays in the form with its reason.
  async function save() {
    setIsSending(true);
    setProblems([]);
    setIsSaved(false);
    const failed: string[] = [];
    if (isNameChanged) {
      const result = await renameDevice(device.id, device.tenant_id, name.trim());
      if ("error" in result) failed.push(`ชื่อ: ${thaiError(result.error)}`);
    }
    if (isCanvasChanged) {
      const result = await setDeviceCanvasOutput(device.id, device.tenant_id, canvasRequestFor(canvas, draft));
      if ("error" in result) failed.push(`ตำแหน่ง Canvas: ${thaiError(result.error)}`);
    }
    if (isTargetChanged) await applyTarget(target, failed);
    setIsSending(false);
    setProblems(failed);
    setIsSaved(failed.length === 0);
    // The update status is at the top, above the version list.
    if (isTargetChanged) body.current?.scrollTo({ top: 0 });
    startRefresh(() => router.refresh());
  }

  async function applyTarget(releaseId: string | null, failed: string[]) {
    const result = await setDeviceTarget(device.id, releaseId);
    if ("error" in result) failed.push(`เวอร์ชัน: ${thaiError(result.error)}`);
  }

  // Core re-arms the offer when the same version is set again.
  async function retry() {
    setIsSending(true);
    const failed: string[] = [];
    await applyTarget(savedTarget, failed);
    setIsSending(false);
    setProblems(failed);
    startRefresh(() => router.refresh());
  }

  const resolved = resolveVersion(device);
  const health = HEALTH[device.health];
  return (
    <Dialog open onOpenChange={(next) => { if (!next && !isSaving) onClose(); }}>
      <DialogContent className="max-h-[90dvh] grid-rows-[auto_minmax(0,1fr)_auto] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="pr-8 leading-snug">{device.name}</DialogTitle>
          <DialogDescription>{device.tenant_name ?? "ไม่ทราบ Tenant"}</DialogDescription>
        </DialogHeader>

        <div ref={body} className="grid content-start gap-6 overflow-y-auto px-1">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
            <Info label="สถานะ">
              <Badge variant={health.variant}>{health.label}</Badge>
              <span className="ml-2 text-xs text-muted-foreground">{formatThaiTime(device.last_heartbeat_at)}</span>
            </Info>
            <Info label="เวอร์ชันที่ใช้อยู่">{resolved?.version ?? "ไม่ทราบ"}</Info>
            <Info label="Channel ที่ใช้อยู่">{device.active_channel?.name ?? "—"}</Info>
            <Info label="ระบบปฏิบัติการ">{osOf(device) ?? "—"}</Info>
            <Info label="กลุ่มอัปเดต">{device.ring ? "อยู่ในกลุ่มอัปเดต" : "—"}</Info>
            <Info label="เช็คอัปเดตล่าสุด">{formatThaiTime(device.last_check?.checked_at)}</Info>
            <Info label="การลงทะเบียน">{registryLabel(device.registry_status)}</Info>
            <Info label="จอที่ Player รายงาน">{canvas ? `${canvas.displays.length} จอ` : "—"}</Info>
          </dl>

          <DeviceUpdateStatus device={device} />
          {update?.canRetry && (
            <Button variant="outline" className="-mt-4 justify-self-start" disabled={isSaving} onClick={() => void retry()}>
              ลองอัปเดตอีกครั้ง
            </Button>
          )}

          <TextField
            label="ชื่อ Device"
            name="device-name"
            maxLength={255}
            value={name}
            error={nameError}
            disabled={isSaving}
            onChange={(event) => setNameDraft(event.target.value)}
          />

          {canvas && (
            <div className="grid gap-2">
              <CanvasOutputFields
                canvas={canvas}
                draft={draft}
                errors={canvasErrors}
                isNewPlayer={false}
                canvasSize={null}
                disabled={isSaving || !canSetCanvas}
                onChange={setCanvasDraft}
                tr={thai}
              />
              {!canSetCanvas && <p className="text-xs text-muted-foreground">แก้ตำแหน่ง Canvas ไม่ได้ เพราะ Thunder One ไม่ได้ให้บริการ Tenant นี้</p>}
            </div>
          )}

          <DeviceVersionSection
            device={device}
            devices={devices}
            releases={releases}
            selected={target}
            isDisabled={isSaving}
            onSelect={setTargetDraft}
          />

          <DeviceTokenSection assetId={device.id} />
        </div>

        <div className="grid gap-2">
          {problems.length > 0 && (
            <ul role="alert" className="text-sm text-error">
              {problems.map((problem) => <li key={problem}>{problem}</li>)}
            </ul>
          )}
          <DialogFooter className="flex-row items-center gap-2">
            <span role="status" className="mr-auto text-sm text-muted-foreground">
              {isDirty ? "มีการแก้ไขที่ยังไม่บันทึก" : isSaved ? "บันทึกแล้ว" : ""}
            </span>
            <Button variant="outline" disabled={isSaving} onClick={onClose}>ปิด</Button>
            <Button disabled={isSaving || !canSave} onClick={() => void save()}>{isSaving ? "กำลังบันทึก…" : "บันทึก"}</Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}
