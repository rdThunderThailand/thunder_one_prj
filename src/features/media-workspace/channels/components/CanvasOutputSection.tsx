"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { classifyApiError } from "@/lib/api/api-error";
import type { Tr } from "@/lib/shell-tr";
import {
  canvasDraftErrors,
  canvasOverflowWarning,
  displayLabel,
  draftFromCanvas,
  type CanvasOutputDraft,
  type ScreenCanvas,
} from "../canvas-output";
import { fetchScreenCanvas } from "../services/canvas-output-api";
import { EditorSection, fieldClasses } from "./ChannelEditorForm";

type CanvasLoad =
  | { status: "idle" }
  | { status: "loading"; playerId: string }
  | { status: "error"; playerId: string; message: string }
  | { status: "ready"; playerId: string; canvas: ScreenCanvas | undefined };

/** Loads the canvas block of the Player the editor has picked and keeps the picker's draft. */
export function useCanvasOutput(playerId: string | null) {
  const [load, setLoad] = useState<CanvasLoad>({ status: "idle" });
  const [draft, setDraft] = useState<CanvasOutputDraft>(draftFromCanvas(undefined));
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!playerId) return;
    let alive = true;
    // Deferred so the effect does not set state synchronously (react-hooks lint).
    queueMicrotask(() => alive && setLoad({ status: "loading", playerId }));
    fetchScreenCanvas(playerId)
      .then((canvas) => {
        if (!alive) return;
        setLoad({ status: "ready", playerId, canvas });
        setDraft(draftFromCanvas(canvas));
      })
      .catch((caught) => {
        if (alive) setLoad({ status: "error", playerId, message: classifyApiError(caught, "โหลดการตั้งค่าจอวาดไม่สำเร็จ กรุณาลองใหม่").message });
      });
    return () => {
      alive = false;
    };
  }, [playerId, attempt]);

  const current: CanvasLoad = playerId && load.status !== "idle" && load.playerId === playerId ? load : playerId ? { status: "loading", playerId } : { status: "idle" };
  const saved = current.status === "ready" ? current.canvas : undefined;

  const markSaved = useCallback((canvas: ScreenCanvas | undefined) => {
    if (!playerId) return;
    setLoad({ status: "ready", playerId, canvas });
    setDraft(draftFromCanvas(canvas));
  }, [playerId]);

  return {
    load: current,
    saved,
    draft,
    setDraft,
    errors: current.status === "ready" && current.canvas ? canvasDraftErrors(draft) : {},
    retry: () => setAttempt((count) => count + 1),
    markSaved,
  };
}

const AUTO = "auto";
const DESKTOP = "desktop";
const DISPLAY = "display:";

function targetValue(draft: CanvasOutputDraft): string {
  if (draft.target === "display") return `${DISPLAY}${draft.displayName}`;
  return draft.target === "desktop" ? DESKTOP : AUTO;
}

/** Section 4 of the Channel editor: where on the Player's desktop the Canvas starts. Saved with Save changes. */
export function CanvasOutputSection({
  state,
  isNewPlayer,
  canvasSize,
  disabled,
}: {
  state: ReturnType<typeof useCanvasOutput>;
  /** The editor picked a different Player than the saved one: the setting goes to the new Player on Save. */
  isNewPlayer: boolean;
  canvasSize: { width: number; height: number } | null;
  disabled: boolean;
}) {
  const { load, draft, setDraft, errors, retry } = state;
  if (load.status === "idle") return null;
  // A Core without canvas output sends no block: there is nothing to set, so the section stays hidden.
  if (load.status === "ready" && !load.canvas) return null;

  return (
    <EditorSection number={4} title="Canvas Output" subtitle="Choose which display of this Player the Canvas starts on.">
      {load.status === "loading" && (
        <div className="grid gap-3" aria-busy="true">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-2/3" />
        </div>
      )}
      {load.status === "error" && (
        <div className="flex flex-wrap items-center gap-3">
          <p role="alert" className="text-sm text-error">{load.message}</p>
          <Button type="button" variant="outline" onClick={retry}>Retry</Button>
        </div>
      )}
      {load.status === "ready" && load.canvas && (
        <CanvasOutputFields
          canvas={load.canvas}
          draft={draft}
          errors={errors}
          isNewPlayer={isNewPlayer}
          canvasSize={canvasSize}
          disabled={disabled}
          onChange={setDraft}
        />
      )}
    </EditorSection>
  );
}

/** The picker itself, also used by Player releases › All devices, which passes `tr` for Thai. */
export function CanvasOutputFields({
  canvas,
  draft,
  errors,
  isNewPlayer,
  canvasSize,
  disabled,
  onChange,
  tr = (_th, en) => en,
}: {
  canvas: ScreenCanvas;
  draft: CanvasOutputDraft;
  errors: { display?: string; x?: string; y?: string };
  isNewPlayer: boolean;
  canvasSize: { width: number; height: number } | null;
  disabled: boolean;
  onChange: (next: CanvasOutputDraft) => void;
  tr?: Tr;
}) {
  const savedName = canvas.output?.display_device_name;
  const names = new Set(canvas.displays.map((display) => display.device_name));
  // Keep a saved name the Player no longer reports, so the picker never silently changes it.
  const extraNames = [savedName, draft.target === "display" ? draft.displayName : null]
    .filter((name): name is string => typeof name === "string" && name !== "" && name !== "primary" && !names.has(name));
  const warning = canvasOverflowWarning(canvas, draft, canvasSize, tr);

  const pickTarget = (value: string) => {
    if (value === AUTO) onChange({ ...draft, target: "auto" });
    else if (value === DESKTOP) onChange({ ...draft, target: "desktop" });
    else onChange({ ...draft, target: "display", displayName: value.slice(DISPLAY.length) });
  };

  return (
    <div className="space-y-3">
      {!canvas.supported && (
        <p role="status" className="rounded-lg border border-warning/30 bg-warning-muted px-3 py-2 text-sm text-foreground">
          {tr("Player นี้ยังไม่รายงานว่ารองรับ ระบบจะบันทึกค่าไว้และส่งให้เมื่อรองรับ", "This Player has not reported canvas output support yet. The setting is saved and sent once it does.")}
        </p>
      )}
      {canvas.local_override && (
        <p role="status" className="rounded-lg border border-warning/30 bg-warning-muted px-3 py-2 text-sm text-foreground">
          {tr("ช่างเปิดการตั้งค่าเองที่เครื่องนี้ไว้ ค่าที่ตั้งจากที่นี่จึงไม่มีผล", "A technician turned on the override at this device, so the setting here has no effect there.")}
        </p>
      )}
      {isNewPlayer && (
        <p className="text-sm text-muted-foreground">This applies to the Player you picked above and is saved with the channel.</p>
      )}

      <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <label className="flex flex-col gap-1.5 text-sm font-medium text-muted-foreground">
          {tr("ตำแหน่ง Canvas: เริ่มที่จอ", "Start on display")}
          <select
            value={targetValue(draft)}
            disabled={disabled}
            onChange={(event) => pickTarget(event.target.value)}
            className={`${fieldClasses} ${errors.display ? "border-error focus:border-error" : ""}`}
            aria-invalid={Boolean(errors.display)}
          >
            <option value={AUTO}>{tr("อัตโนมัติ (Player เลือกเอง)", "Automatic (the Player decides)")}</option>
            {canvas.displays.map((display) => (
              <option key={display.device_name} value={`${DISPLAY}${display.device_name}`}>{displayLabel(display, tr)}</option>
            ))}
            <option value={`${DISPLAY}primary`}>{tr("จอหลัก", "Primary display")}</option>
            {extraNames.map((name) => (
              <option key={name} value={`${DISPLAY}${name}`}>{name} · {tr("ไม่พบตอนนี้", "not reported now")}</option>
            ))}
            <option value={DESKTOP}>{tr("ทั้ง Desktop (X/Y ตรงตามค่า)", "Whole desktop (absolute X/Y)")}</option>
          </select>
          {errors.display && <span className="text-xs text-error">{errors.display}</span>}
        </label>
        {draft.target !== "auto" && (
          <>
            <CoordinateField label="X (px)" value={draft.x} error={errors.x} disabled={disabled} onChange={(x) => onChange({ ...draft, x })} />
            <CoordinateField label="Y (px)" value={draft.y} error={errors.y} disabled={disabled} onChange={(y) => onChange({ ...draft, y })} />
          </>
        )}
      </div>

      {canvas.displays.length === 0 && (
        <p className="text-xs text-muted-foreground">{tr("Player นี้ยังไม่รายงานจอ", "This Player has not reported its displays yet.")}</p>
      )}
      {warning && (
        <p role="status" className="rounded-lg border border-warning/30 bg-warning-muted px-3 py-2 text-sm text-foreground">{warning}</p>
      )}
    </div>
  );
}

function CoordinateField({ label, value, error, disabled, onChange }: {
  label: string;
  value: string;
  error?: string;
  disabled: boolean;
  onChange: (next: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium text-muted-foreground">
      {label}
      <input
        inputMode="numeric"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className={`${fieldClasses} ${error ? "border-error focus:border-error" : ""}`}
        aria-invalid={Boolean(error)}
      />
      {error && <span className="text-xs text-error">{error}</span>}
    </label>
  );
}
