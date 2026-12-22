/**
 * Canvas output (Core 20261218093000, CU-14ynqxzq8at): which display of a Windows Player the Canvas starts on,
 * and the X/Y offset on it. Stored per Player device, never per Channel or Program. Absent setting = the Player
 * places the Canvas automatically, as before.
 */

import type { Tr } from "@/lib/shell-tr";

const english: Tr = (_th, en) => en;

export const INT32_MIN = -2147483648;
export const INT32_MAX = 2147483647;
export const DISPLAY_NAME_MAX = 128;

/** One entry of the inventory the Player last reported (device-profile). */
export interface CanvasDisplay {
  device_name: string;
  is_primary: boolean;
  x_px: number;
  y_px: number;
  width_px: number;
  height_px: number;
}

export interface CanvasOutputSetting {
  /** A display name from the inventory, `primary`, or `null` = absolute coordinates on the virtual desktop. */
  display_device_name: string | null;
  x_px: number;
  y_px: number;
  updated_at: string | null;
}

/** The `canvas` block of `GET /media/screens/{id}` and of each All devices row. */
export interface ScreenCanvas {
  output: CanvasOutputSetting | null;
  /** The Player declared `canvas_output_v1`; a saved setting is sent only then. */
  supported: boolean;
  /** A technician turned on the override at the machine; Core's setting has no effect there. */
  local_override: boolean;
  displays: CanvasDisplay[];
}

/** What the picker holds. `auto` clears the setting; `desktop` sends `null`; `display` sends `displayName`. */
export interface CanvasOutputDraft {
  target: "auto" | "desktop" | "display";
  displayName: string;
  x: string;
  y: string;
}

export type CanvasOutputRequest =
  | { kind: "none" }
  | { kind: "clear" }
  | { kind: "set"; body: { display_device_name: string | null; x_px: number; y_px: number } };

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isInt(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value);
}

function parseDisplay(value: unknown): CanvasDisplay | null {
  if (!isRecord(value) || typeof value.device_name !== "string" || value.device_name.trim() === "") return null;
  const { x_px: x, y_px: y, width_px: width, height_px: height } = value;
  if (!isInt(x) || !isInt(y) || !isInt(width) || !isInt(height) || width <= 0 || height <= 0) return null;
  return { device_name: value.device_name, is_primary: value.is_primary === true, x_px: x, y_px: y, width_px: width, height_px: height };
}

function parseSetting(value: unknown): CanvasOutputSetting | null {
  if (!isRecord(value) || !isInt(value.x_px) || !isInt(value.y_px)) return null;
  const name = value.display_device_name;
  if (name !== null && typeof name !== "string") return null;
  return {
    display_device_name: name,
    x_px: value.x_px,
    y_px: value.y_px,
    updated_at: typeof value.updated_at === "string" ? value.updated_at : null,
  };
}

/** Reads a `canvas` block. `undefined` when the payload has none (a Core before canvas output): the UI hides it. */
export function parseScreenCanvas(value: unknown): ScreenCanvas | undefined {
  if (!isRecord(value)) return undefined;
  return {
    output: parseSetting(value.output),
    supported: value.supported === true,
    local_override: value.local_override === true,
    displays: Array.isArray(value.displays)
      ? value.displays.map(parseDisplay).filter((display): display is CanvasDisplay => display !== null)
      : [],
  };
}

export function draftFromCanvas(canvas: ScreenCanvas | undefined): CanvasOutputDraft {
  const output = canvas?.output;
  if (!output) return { target: "auto", displayName: "", x: "0", y: "0" };
  return {
    target: output.display_device_name === null ? "desktop" : "display",
    displayName: output.display_device_name ?? "",
    x: String(output.x_px),
    y: String(output.y_px),
  };
}

function parseCoordinate(text: string): number | null {
  const trimmed = text.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return value >= INT32_MIN && value <= INT32_MAX ? value : null;
}

/** Field errors, or `{}` when the draft can be saved. */
export function canvasDraftErrors(draft: CanvasOutputDraft, tr: Tr = english): { display?: string; x?: string; y?: string } {
  if (draft.target === "auto") return {};
  const errors: { display?: string; x?: string; y?: string } = {};
  if (draft.target === "display") {
    const name = draft.displayName.trim();
    if (name === "") errors.display = tr("เลือกจอ", "Choose a display");
    else if (name.length > DISPLAY_NAME_MAX) errors.display = tr(`ใช้ได้ไม่เกิน ${DISPLAY_NAME_MAX} ตัวอักษร`, `Use ${DISPLAY_NAME_MAX} characters or fewer`);
  }
  if (parseCoordinate(draft.x) === null) errors.x = tr("ใส่เป็นจำนวนเต็ม", "Enter a whole number");
  if (parseCoordinate(draft.y) === null) errors.y = tr("ใส่เป็นจำนวนเต็ม", "Enter a whole number");
  return errors;
}

/** The call Save makes, or `none` when nothing changed. Assumes `canvasDraftErrors(draft)` is empty. */
export function canvasRequestFor(saved: ScreenCanvas | undefined, draft: CanvasOutputDraft): CanvasOutputRequest {
  const output = saved?.output ?? null;
  if (draft.target === "auto") return output ? { kind: "clear" } : { kind: "none" };
  const body = {
    display_device_name: draft.target === "desktop" ? null : draft.displayName.trim(),
    x_px: parseCoordinate(draft.x) ?? 0,
    y_px: parseCoordinate(draft.y) ?? 0,
  };
  if (output && output.display_device_name === body.display_device_name && output.x_px === body.x_px && output.y_px === body.y_px) {
    return { kind: "none" };
  }
  return { kind: "set", body };
}

/** Human label for a display: `\\.\DISPLAY2 · 1920 × 1080 · primary`. */
export function displayLabel(display: CanvasDisplay, tr: Tr = english): string {
  return `${display.device_name} · ${display.width_px} × ${display.height_px}${display.is_primary ? tr(" · จอหลัก", " · primary") : ""}`;
}

/** Where a saved setting points, in words: `null` = whole desktop, `primary` = whichever display is primary. */
function outputTargetLabel(name: string | null, tr: Tr): string {
  if (name === null) return tr("ทั้ง Desktop", "Virtual desktop");
  return name.toLowerCase() === "primary" ? tr("จอหลัก", "Primary display") : name;
}

/** One line for read-only places (Channel rail, All devices). */
export function canvasOutputSummary(canvas: ScreenCanvas | undefined, tr: Tr = english): string {
  if (!canvas) return "–";
  const output = canvas.output;
  const placement = output
    ? `${outputTargetLabel(output.display_device_name, tr)} (${output.x_px}, ${output.y_px})`
    : tr("อัตโนมัติ", "Automatic");
  return canvas.local_override ? `${placement} · ${tr("ตั้งไว้ที่เครื่อง", "overridden at the device")}` : placement;
}

/**
 * Warns when the Canvas would start or run off the chosen display. Core does not check this, because the
 * inventory can change; this is advice only and never blocks Save.
 */
export function canvasOverflowWarning(
  canvas: ScreenCanvas | undefined,
  draft: CanvasOutputDraft,
  canvasSize: { width: number; height: number } | null,
  tr: Tr = english,
): string | null {
  if (!canvas || draft.target !== "display") return null;
  const name = draft.displayName.trim();
  const display = name.toLowerCase() === "primary"
    ? canvas.displays.find((entry) => entry.is_primary)
    : canvas.displays.find((entry) => entry.device_name === name);
  if (!display) {
    return canvas.displays.length > 0 ? tr(`${name} ไม่อยู่ในจอที่ Player รายงานล่าสุด เครื่องจะใช้จอหลักแทน`, `${name} is not in the displays this Player last reported; it will use its primary display.`) : null;
  }
  const x = parseCoordinate(draft.x);
  const y = parseCoordinate(draft.y);
  if (x === null || y === null) return null;
  if (x < 0 || y < 0 || x >= display.width_px || y >= display.height_px) {
    return tr(`จุดเริ่มอยู่นอก ${display.device_name} (${display.width_px} × ${display.height_px})`, `The start point is outside ${display.device_name} (${display.width_px} × ${display.height_px}).`);
  }
  if (canvasSize && (x + canvasSize.width > display.width_px || y + canvasSize.height > display.height_px)) {
    return tr(`Canvas ${canvasSize.width} × ${canvasSize.height} เลยขอบ ${display.device_name} (${display.width_px} × ${display.height_px})`, `A ${canvasSize.width} × ${canvasSize.height} Canvas runs past the edge of ${display.device_name} (${display.width_px} × ${display.height_px}).`);
  }
  return null;
}

/** `1920x1080` → size, else null. */
export function parseCanvasSize(resolution: string | null | undefined): { width: number; height: number } | null {
  const match = /^(\d+)x(\d+)$/.exec(resolution ?? "");
  return match ? { width: Number(match[1]), height: Number(match[2]) } : null;
}
