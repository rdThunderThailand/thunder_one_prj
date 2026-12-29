"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode, type RefObject } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/lovable/sheet";
import { TextField } from "@/components/ui/TextField";
import { canvasDraftErrors, canvasRequestFor, draftFromCanvas, parseScreenCanvas, type CanvasOutputDraft } from "../channels/canvas-output";
import { CanvasOutputFields } from "../channels/components/CanvasOutputSection";
import { renameDevice, setDeviceCanvasOutput, setDeviceCaptureInterval, setDeviceTarget } from "./actions";
import { DeviceCaptureSection } from "./device-capture-section";
import { HEALTH, isUpdating, runningVersion, thaiError, updateOf } from "./device-detail";
import { DeviceHistory } from "./device-history";
import { formatThaiTime, osOf, registryLabel, type FleetDevice } from "./device-state";
import { DeviceTokenSection } from "./device-token-section";
import { DeviceUpdateStatus, DeviceVersionSection } from "./device-version-section";
import type { Fleet } from "./fleet";
import { groupOfferOf } from "./update-state";

const REFRESH_MS = 30_000;
const thai = (th: string) => th;

/** What would be lost by leaving: nothing, typed changes, or a save on its way. */
export type EditState = "clean" | "dirty" | "saving";

type Props = {
  device: FleetDevice;
  fleet: Fleet;
  canSetCanvas: boolean;
  onEditChange: (state: EditState) => void;
  onClose: () => void;
};

type PanelProps = Props & {
  /** What opened the panel. */
  openedFrom: RefObject<Element | null>;
};

/** ADR 0145 decision 5: a panel beside the list, not over it, so another device opens with one click. */
export function DevicePanel({ openedFrom, ...props }: PanelProps) {
  return (
    <Sheet open modal={false} onOpenChange={(next) => { if (!next) props.onClose(); }}>
      <SheetContent
        side="right"
        onInteractOutside={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          // The list stays usable beside the panel, so focus that has already moved there stays put.
          if (document.activeElement === document.body && openedFrom.current instanceof HTMLElement) openedFrom.current.focus({ preventScroll: true });
        }}
        className="flex w-full flex-col gap-0 p-0 sm:max-w-xl"
      >
        <PanelBody key={props.device.id} {...props} />
      </SheetContent>
    </Sheet>
  );
}

/** ADR 0142: one device's update, version, information, settings, token and history. */
function PanelBody({ device, fleet, canSetCanvas, onEditChange, onClose }: Props) {
  const router = useRouter();
  const body = useRef<HTMLDivElement>(null);
  const canvas = parseScreenCanvas(device.canvas);
  const savedTarget = device.device_target?.release_id ?? null;
  // Undefined means untouched, so a refresh never overwrites what is being typed.
  const [nameDraft, setNameDraft] = useState<string>();
  const [canvasDraft, setCanvasDraft] = useState<CanvasOutputDraft>();
  const [targetDraft, setTargetDraft] = useState<string | null>();
  const [intervalDraft, setIntervalDraft] = useState<number>();
  const [isSending, setIsSending] = useState(false);
  // Stays busy until the saved values are back, so a saved form never reads as unsaved.
  const [isRefreshing, startRefresh] = useTransition();
  const isSaving = isSending || isRefreshing;
  const [problems, setProblems] = useState<string[]>([]);
  const [isSaved, setIsSaved] = useState(false);

  const name = nameDraft ?? device.name;
  const draft = canvasDraft ?? draftFromCanvas(canvas);
  const target = targetDraft === undefined ? savedTarget : targetDraft;
  const interval = intervalDraft ?? device.capture_interval_seconds;
  const nameError = name.trim() === "" ? "กรอกชื่อ Device" : undefined;
  const canvasErrors = canvasDraftErrors(draft, thai);
  const isNameChanged = name.trim() !== device.name;
  const isCanvasChanged = canvasDraft !== undefined && (Object.keys(canvasErrors).length > 0 || canvasRequestFor(canvas, draft).kind !== "none");
  const isTargetChanged = target !== savedTarget;
  const isIntervalChanged = interval !== device.capture_interval_seconds;
  const isDirty = isNameChanged || isCanvasChanged || isTargetChanged || isIntervalChanged;
  const canSave = isDirty && !nameError && Object.keys(canvasErrors).length === 0;

  const editState: EditState = isSaving ? "saving" : isDirty ? "dirty" : "clean";
  useEffect(() => {
    onEditChange(editState);
    return () => onEditChange("clean");
  }, [editState, onEditChange]);

  const offer = groupOfferOf(device, fleet.targets);
  const update = updateOf(device, offer);
  const isMoving = isUpdating(update);
  useEffect(() => {
    if (!isMoving) return;
    // shortcut: this refetches the whole device list, add a one-device read when the fleet grows
    const timer = setInterval(() => { if (!document.hidden) router.refresh(); }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [isMoving, router]);

  // Separate calls: what succeeded stays saved, and what failed stays in the form with its reason.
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
    if (isIntervalChanged && interval !== undefined) {
      const result = await setDeviceCaptureInterval(device.id, interval);
      if ("error" in result) failed.push(`ภาพหน้าจอ: ${thaiError(result.error)}`);
    }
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

  // Core re-arms the offer when the same version is set again. A device that follows the group gets the group's version as its own.
  async function retry() {
    setIsSending(true);
    const failed: string[] = [];
    await applyTarget(savedTarget ?? fleet.targets.group.releaseId, failed);
    setIsSending(false);
    setProblems(failed);
    startRefresh(() => router.refresh());
  }

  const health = HEALTH[device.health];
  return (
    <>
      <SheetHeader className="border-b border-border p-6 pr-12 text-left">
        <SheetTitle className="leading-snug">{device.name}</SheetTitle>
        <SheetDescription>{device.tenant_name ?? "ไม่ทราบ Tenant"}</SheetDescription>
      </SheetHeader>

      <div ref={body} className="grid min-h-0 flex-1 content-start gap-6 overflow-y-auto overscroll-contain p-6">
        {update && (
          <div className="grid justify-items-start gap-2">
            <DeviceUpdateStatus update={update} />
            {update.canRetry && (
              <Button variant="outline" disabled={isSaving} onClick={() => void retry()}>ลองอัปเดตอีกครั้ง</Button>
            )}
            {update.canRetry && offer && <p className="text-xs text-muted-foreground">ลองแล้วเครื่องนี้จะไม่ตามกลุ่มอัปเดตอีก</p>}
          </div>
        )}

        <DeviceVersionSection
          device={device}
          devices={fleet.devices}
          releases={fleet.approved}
          selected={target}
          isDisabled={isSaving}
          onSelect={setTargetDraft}
        />

        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
          <Info label="สถานะ">
            <Badge variant={health.variant}>{health.label}</Badge>
            <span className="ml-2 text-xs text-muted-foreground">{formatThaiTime(device.last_heartbeat_at)}</span>
          </Info>
          <Info label="เวอร์ชันที่ใช้อยู่">{runningVersion(device) ?? "ไม่ทราบ"}</Info>
          <Info label="Channel ที่ใช้อยู่">{device.active_channel?.name ?? "—"}</Info>
          <Info label="ระบบปฏิบัติการ">{osOf(device) ?? "—"}</Info>
          <Info label="กลุ่มอัปเดต">{device.ring ? "อยู่ในกลุ่มอัปเดต" : "—"}</Info>
          <Info label="การลงทะเบียน">{registryLabel(device.registry_status)}</Info>
          <Info label="จอที่ Player รายงาน">{canvas ? `${canvas.displays.length} จอ` : "—"}</Info>
        </dl>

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

        <DeviceCaptureSection
          capabilities={device.player_capabilities}
          value={interval}
          isDisabled={isSaving}
          onChange={setIntervalDraft}
        />

        <DeviceTokenSection assetId={device.id} />
        <DeviceHistory assetId={device.id} reportedAt={update?.reportedAt ?? null} />
      </div>

      <div className="grid gap-2 border-t border-border p-4">
        {problems.length > 0 && (
          <ul role="alert" className="text-sm text-error">
            {problems.map((problem) => <li key={problem}>{problem}</li>)}
          </ul>
        )}
        <div className="flex items-center gap-2">
          <span role="status" className="mr-auto text-sm text-muted-foreground">
            {isDirty ? "มีการแก้ไขที่ยังไม่บันทึก" : isSaved ? "บันทึกแล้ว" : ""}
          </span>
          <Button variant="outline" disabled={isSaving} onClick={onClose}>ปิด</Button>
          <Button disabled={isSaving || !canSave} onClick={() => void save()}>{isSaving ? "กำลังบันทึก…" : "บันทึก"}</Button>
        </div>
      </div>
    </>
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
