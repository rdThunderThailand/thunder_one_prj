import type { DraftItem } from "./types";

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return [hours, minutes, seconds].map((n) => String(n).padStart(2, "0")).join(":");
}

/** `assetDurations` maps media_asset_id → the asset's own length, for items with no override. */
export function totalDurationSeconds(
  items: Pick<DraftItem, "mediaAssetId" | "durationSeconds">[],
  assetDurations: Record<string, number | null | undefined> = {}
): number {
  return items.reduce((sum, item) => {
    const resolved = item.durationSeconds ?? assetDurations[item.mediaAssetId] ?? 0;
    return sum + Math.max(0, resolved);
  }, 0);
}

/** `?focus=unknown-length` — the Program page's fix link for a refused publish (ADR 0114, CU-14ynqxzqht6). */
export const FOCUS_UNKNOWN_LENGTH = "unknown-length";

/** Mirrors Core's activate refusal (CU-14ynqxzqht6): no Duration of its own and an asset with no known
 *  length leaves the screen nothing to time it by. An asset not loaded yet is not flagged. */
export function hasUnknownLength(
  item: Pick<DraftItem, "durationSeconds">,
  asset: { duration_seconds?: number | null } | undefined
): boolean {
  return item.durationSeconds == null && asset != null && asset.duration_seconds == null;
}

/** A Duration someone chose. Most saved items carry the clip's own length as their Duration (2,609 of 2,832 videos
 *  on prod, 2026-12-25), so an equal number still means "follows the clip". */
export function hasCustomDuration(
  item: Pick<DraftItem, "durationSeconds">,
  asset: { duration_seconds?: number | null } | undefined
): boolean {
  return item.durationSeconds != null && asset?.duration_seconds != null && item.durationSeconds !== asset.duration_seconds;
}

/** The line under a video's Duration. It does not say what fills the time after a short clip ends: the Windows Player
 *  and the web preview do not do the same. */
export function clipLengthNote(seconds: number | null, clipLength: number): string {
  if (seconds === null || seconds === clipLength) return "ตามความยาวคลิป";
  return seconds < clipLength
    ? `คลิปยาว ${clipLength} วินาที จอจะตัดจบที่ ${seconds} วินาที`
    : `คลิปยาว ${clipLength} วินาที สั้นกว่าเวลาที่ตั้งไว้`;
}
