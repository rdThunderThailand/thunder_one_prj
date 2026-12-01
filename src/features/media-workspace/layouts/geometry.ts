// The Layout geometry rules from ADR 0044 §3, kept pure so the editor can validate live and
// the whole rule set is checkable without React — see geometry.check.mts. media_layout_upsert
// enforces the same rules server-side and is the authority; this copy exists only to produce
// the same verdict earlier and in Thai.

import type { ZoneRect } from "./types";

/** Percentages carry three decimal places (docs/media-workspace/layouts/phase-0/contract-v2-zones.md) — enough for
 *  three equal columns across three monitors to land exactly on the bezels. Comparing them
 *  as thousandths keeps every check on integers, so 33.333 + 33.333 + 33.334 lands on
 *  exactly 100 instead of a float a hair over it that would fail the bounds test. */
export function toThousandths(value: number): number {
  return Math.round(value * 1000);
}

export function roundPercent(value: number): number {
  return toThousandths(value) / 1000;
}

/** Touching edges are not an overlap: a 0–50 / 50–100 split is the commonest Layout there
 *  is, and a `<=` here would reject it. */
export function rectsOverlap(a: ZoneRect, b: ZoneRect): boolean {
  return (
    toThousandths(a.x) < toThousandths(b.x) + toThousandths(b.width) &&
    toThousandths(b.x) < toThousandths(a.x) + toThousandths(a.width) &&
    toThousandths(a.y) < toThousandths(b.y) + toThousandths(b.height) &&
    toThousandths(b.y) < toThousandths(a.y) + toThousandths(a.height)
  );
}

export type GeometryError =
  | { kind: "no-zones" }
  | { kind: "non-positive"; index: number }
  | { kind: "out-of-bounds"; index: number }
  | { kind: "overlap"; a: number; b: number };

export function validateZones(zones: ZoneRect[]): GeometryError[] {
  const errors: GeometryError[] = [];
  if (zones.length === 0) errors.push({ kind: "no-zones" });

  zones.forEach((zone, index) => {
    // A zero-area Zone fails on its own terms; reporting it as out-of-bounds too would
    // just be the same mistake counted twice.
    if (toThousandths(zone.width) <= 0 || toThousandths(zone.height) <= 0) {
      errors.push({ kind: "non-positive", index });
      return;
    }
    if (
      toThousandths(zone.x) < 0 ||
      toThousandths(zone.y) < 0 ||
      toThousandths(zone.x) + toThousandths(zone.width) > 100000 ||
      toThousandths(zone.y) + toThousandths(zone.height) > 100000
    ) {
      errors.push({ kind: "out-of-bounds", index });
    }
  });

  // ponytail: O(n²) is sufficient under the platform's request-size and timeout limits.
  // Move to a sweep line only if a measured large-layout workload needs it.
  for (let a = 0; a < zones.length - 1; a += 1) {
    for (let b = a + 1; b < zones.length; b += 1) {
      if (rectsOverlap(zones[a], zones[b])) errors.push({ kind: "overlap", a, b });
    }
  }

  return errors;
}

/** Why Save is off, naming the Zone: the first `validateZones` error as one Thai sentence. Both
 *  editors share it so a Zone over the edge is caught before Core refuses it. */
export function zoneGeometryReason(zones: (ZoneRect & { name?: string })[]): string | null {
  const [error] = validateZones(zones);
  if (!error) return null;
  const label = (index: number) => `Zone “${zones[index]?.name || index + 1}”`;
  switch (error.kind) {
    case "no-zones":
      return "เพิ่ม Zone อย่างน้อย 1 Zone ก่อนบันทึก";
    case "non-positive":
      return `${label(error.index)} ต้องมีความกว้างและความสูงมากกว่า 0`;
    case "out-of-bounds":
      return `${label(error.index)} เกินขอบ Canvas — ย่อหรือเลื่อน Zone ให้อยู่ในกรอบก่อนบันทึก`;
    case "overlap":
      return `${label(error.a)} กับ ${label(error.b)} ซ้อนทับกัน — ปรับขนาดหรือตำแหน่งก่อนบันทึก`;
  }
}

/** Indexes of every Zone with a geometry error, for the canvas's red outline. */
export function invalidZoneIndexes(zones: ZoneRect[]): Set<number> {
  return new Set(
    validateZones(zones).flatMap((e) => (e.kind === "overlap" ? [e.a, e.b] : e.kind === "no-zones" ? [] : [e.index]))
  );
}

/** Keeps a dragged or typed rectangle inside the frame instead of rejecting it: the editor
 *  clamps while the pointer moves and only blocks the save. */
export function clampRect(rect: ZoneRect): ZoneRect {
  const width = Math.min(Math.max(roundPercent(rect.width), 0.1), 100);
  const height = Math.min(Math.max(roundPercent(rect.height), 0.1), 100);
  return {
    width,
    height,
    x: Math.min(Math.max(roundPercent(rect.x), 0), 100 - width),
    y: Math.min(Math.max(roundPercent(rect.y), 0), 100 - height),
  };
}

/** "16:9" → [16, 9]. "5760:1080" (a spanned 3-monitor width) must parse too, so both sides
 *  take up to 5 digits — matching `layouts.reference_resolution`'s own bound. An unparseable
 *  value is `null`, a validation error the caller must handle explicitly rather than a
 *  silent 16:9 that would misrepresent what is actually stored. */
export function parseAspectRatio(value: string): [number, number] | null {
  const match = /^(\d{1,5}):(\d{1,5})$/.exec(value.trim());
  if (!match) return null;
  const w = Number(match[1]);
  const h = Number(match[2]);
  return w > 0 && h > 0 ? [w, h] : null;
}

/** `1920x1080` → [1920, 1080], matching `layouts.reference_resolution`'s own CHECK
 *  (`^[0-9]{3,5}x[0-9]{3,5}$`, i.e. 100–99999 per side). */
export function parseResolution(value: string): [number, number] | null {
  const match = /^([0-9]{3,5})x([0-9]{3,5})$/.exec(value.trim());
  if (!match) return null;
  const w = Number(match[1]);
  const h = Number(match[2]);
  return w >= 100 && w <= 99999 && h >= 100 && h <= 99999 ? [w, h] : null;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/** `1920x1080` → `"16:9"`, reduced by GCD — matches the ratio strings Layouts were already
 *  storing before this ticket, rather than `"1920:1080"`. */
export function deriveAspectRatio(width: number, height: number): string {
  const g = gcd(width, height);
  return `${width / g}:${height / g}`;
}

/** Returns the paired custom-resolution dimension while its aspect ratio is locked. */
export function pairedResolutionDimension(
  value: number,
  changed: "width" | "height",
  aspectRatio: string,
): number | null {
  const ratio = parseAspectRatio(aspectRatio);
  if (!ratio || !Number.isFinite(value) || value <= 0) return null;
  return Math.round(changed === "width" ? value * ratio[1] / ratio[0] : value * ratio[0] / ratio[1]);
}

/** Compares two ratios numerically (cross-multiplication), never as strings — `16:9` and
 *  `32:18` must read as the same ratio even though nothing here ever produces the latter. */
export function sameRatio(a: [number, number], b: [number, number]): boolean {
  return a[0] * b[1] === b[0] * a[1];
}

/** A Zone's stored percentage against a reference dimension, for the pixel readout beside
 *  the percentage in the inspector. Rounds to the nearest pixel — sub-pixel geometry is not
 *  meaningful to an operator. */
export function referencePixels(percent: number, dimension: number): number {
  return Math.round((percent / 100) * dimension);
}

/** Largest rectangle with the requested ratio that fits inside a canvas viewport. */
export function fitCanvasSize(width: number, height: number, ratioWidth: number, ratioHeight: number) {
  const scale = Math.min(width / ratioWidth, height / ratioHeight);
  return { width: Math.max(1, ratioWidth * scale), height: Math.max(1, ratioHeight * scale) };
}

/** Divides 100% into `count` equal columns, remainder on the last one rather than a leftover
 *  strip of background (e.g. 3 → 33.333/33.333/33.334). Pure math shared by "even split" and
 *  the seam guides it produces, which land exactly on the resulting Zone edges. */
export function evenSplitPercents(count: number): number[] {
  const base = Math.floor(100000 / count);
  const widths = Array(count).fill(base);
  widths[count - 1] = 100000 - base * (count - 1);
  return widths.map((thousandths) => thousandths / 1000);
}

export type DeviceFit = "fits" | "orientation-mismatch" | "aspect-mismatch" | "unknown";

/** ponytail: 1.15 is measured, not theoretical — it must accept a taskbar-cropped 1920×1008
 *  (1.071) and a 16:10 panel (1.111), and reject 4:3 (1.333) and any video-wall ratio.
 *  Re-tune it against a fleet measurement, not by taste (ADR 0055 §4). */
const ASPECT_TOLERANCE = 1.15;

/** Layout ↔ target fit, advisory (ADR 0055). `resolution` is `media_screens_list`'s
 *  `screen_width || 'x' || screen_height`; orientation is derived from those two rather than read
 *  from `assets.orientation`, which contradicts them on real Devices. `screen_ratio` and
 *  `screen_dimension` are deliberately not consulted — both are deprecated and double-written. */
export function deviceFit(resolution: string | null, aspectRatio: string): DeviceFit {
  const device = parseAspectRatio((resolution ?? "").replace("x", ":"));
  const layout = parseAspectRatio(aspectRatio);
  if (!device || !layout) return "unknown";

  const [dw, dh] = device;
  const [lw, lh] = layout;
  // A square Device fits any Layout (ADR 0055 §3) — return before the band, or 1080x1080
  // against 16:9 falls through to a spread of 1.778 and reports a mismatch.
  if (dw === dh) return "fits";
  if (dw > dh !== lw > lh) return "orientation-mismatch";

  const deviceAR = dw / dh;
  const layoutAR = lw / lh;
  const spread = Math.max(deviceAR, layoutAR) / Math.min(deviceAR, layoutAR);
  return spread <= ASPECT_TOLERANCE ? "fits" : "aspect-mismatch";
}
