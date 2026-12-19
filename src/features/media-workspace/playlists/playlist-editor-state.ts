// Pure state helpers for the Playlist editor page — kept out of the component so the
// reordering and hydration logic has one runnable check behind it.

import type { MediaAsset } from "../../../types/domain.ts";
import type { LifecycleStatus } from "../editor-lifecycle/editor-lifecycle.ts";
import type { PlaylistDetail } from "./types";
import type { DraftItem, PlaylistInfo, PlaylistPlayback } from "./types";
import { playlistDetailToDraftFields } from "./draft-from-detail.ts";
import { zoneSchedule } from "../preview/preview-clock.ts";
import type { AddPlacement } from "./add-placement.ts";
import { startDurationSeconds } from "../../../lib/media-kind.ts";

/** Same seed the editor's own live preview uses (`playlist-preview.ts`'s Zone id) — the header's
 *  numbers and the embedded PreviewStage must agree on the schedule, not just the model (ADR 0062 §1/§5). */
const EDITOR_SCHEDULE_SEED = "playlist-preview";

export type EditorState = { name: string; items: DraftItem[]; playback: PlaylistPlayback };

export const DEFAULT_IMAGE_DURATION_SECONDS = 10;

export function defaultPlayback(): PlaylistPlayback {
  return { playMode: "sequential", repeat: "loop", startFrom: "first", defaultTransition: "cut", transitionDuration: 1 };
}

export function emptyEditorState(): EditorState {
  return { name: "", items: [], playback: defaultPlayback() };
}

/** A loaded row becomes editor state; playlist-level playback defaults fill any gap so the
 *  right pane always has a value to show. */
export function editorStateFromDetail(detail: PlaylistDetail): {
  state: EditorState;
  revision: number;
  info: PlaylistInfo;
} {
  const fields = playlistDetailToDraftFields(detail);
  return {
    state: { name: fields.name, items: fields.items, playback: { ...defaultPlayback(), ...fields.playback } },
    revision: fields.revision,
    info: fields.info,
  };
}

/** The header's save-state text (#33: "the header shows when the Playlist was last saved"). */
export function savedStateLabel(status: LifecycleStatus, lastSavedAt: Date | null): string {
  if (status === "dirty") return "unsaved changes";
  if (status === "new") return "not saved yet";
  return lastSavedAt ? `saved ${lastSavedAt.toLocaleTimeString()}` : "saved";
}

function toScheduleItems(items: DraftItem[], assets: MediaAsset[]) {
  const byId = new Map(assets.map((a) => [a.id, a.duration_seconds]));
  return items.map((item) => ({
    mediaAssetId: item.mediaAssetId,
    durationSeconds: item.durationSeconds ?? byId.get(item.mediaAssetId) ?? 0,
    transition: item.transition,
    transitionDurationSeconds: item.transitionDurationSeconds ?? null,
  }));
}

function toScheduleSettings(playback: PlaylistPlayback) {
  return {
    playMode: playback.playMode,
    repeat: playback.repeat,
    defaultTransition: playback.defaultTransition,
    transitionDurationSeconds: playback.transitionDuration,
  };
}

/** Loop length for the header — media durations only, since a transition overlaps its incoming
 *  item (ADR 0094); the same rule `zoneSchedule()` gives the preview and the device. */
export function totalItemsDurationSeconds(items: DraftItem[], assets: MediaAsset[], playback: PlaylistPlayback): number {
  return zoneSchedule(toScheduleItems(items, assets), toScheduleSettings(playback), EDITOR_SCHEDULE_SEED).totalSeconds;
}

/** Start second of each item, indexed by **authored** order (§1: "the filmstrip seeks with
 *  `schedule.starts[schedule.order.indexOf(authoredIndex)]`"). */
export function itemStartSeconds(items: DraftItem[], assets: MediaAsset[], playback: PlaylistPlayback): number[] {
  const schedule = zoneSchedule(toScheduleItems(items, assets), toScheduleSettings(playback), EDITOR_SCHEDULE_SEED);
  const starts = new Array<number>(items.length);
  schedule.order.forEach((authoredIndex, k) => { starts[authoredIndex] = schedule.starts[k]; });
  return starts;
}

type PickedAsset = Pick<MediaAsset, "id" | "title" | "kind" | "duration_seconds">;

/** #35: assets picked in the Add Item drawer land in selection order, once at the end unless
 *  `placement` says where, how many times and when they all leave; copies repeat the whole selection
 *  (A, B, A, B). An asset already in the Playlist is added again — repeats are allowed (ADR 0103). A
 *  video's per-item duration starts `null` (inherit the clip length); an image starts from the
 *  playlist's default image duration. */
export function addItems(
  items: DraftItem[],
  picked: PickedAsset[],
  playback: PlaylistPlayback,
  placement?: AddPlacement | null,
): DraftItem[] {
  const at = placement ? placement.position - 1 : items.length;
  const copies = Array.from({ length: placement?.quantity ?? 1 }, () => picked).flat();
  const additions = copies.map((a): DraftItem => ({
    key: crypto.randomUUID(),
    mediaAssetId: a.id,
    title: a.title,
    kind: a.kind,
    durationSeconds: startDuration(a, playback),
    transition: playback.defaultTransition ?? "cut",
    ...(placement?.removeAt ? { removeAt: placement.removeAt } : {}),
  }));
  return additions.length ? [...items.slice(0, at), ...additions, ...items.slice(at)] : items;
}

function startDuration(asset: PickedAsset, playback: PlaylistPlayback): number | null {
  return startDurationSeconds(asset, playback.defaultImageDuration ?? DEFAULT_IMAGE_DURATION_SECONDS);
}

/** Puts another asset in one row, same position and key. The row keeps its overrides; only image → image
 *  keeps the duration, since a duration set for one clip would cut or stretch another. */
export function replaceItem(
  items: DraftItem[],
  key: string,
  asset: PickedAsset,
  playback: PlaylistPlayback,
): DraftItem[] {
  return items.map((item) =>
    item.key === key
      ? {
          ...item,
          mediaAssetId: asset.id,
          title: asset.title,
          kind: asset.kind,
          fileDeleted: undefined,
          removeAt: undefined, // chosen for the old file (ADR 0139 §9)
          durationSeconds:
            item.kind === "image" && asset.kind === "image" ? item.durationSeconds : startDuration(asset, playback),
        }
      : item,
  );
}

/** A row whose file is missing from the loaded library is in Trash: the library lists every other file.
 *  An empty library is still loading or failed to load, so it says nothing about the row. */
export function isInTrash(item: Pick<DraftItem, "mediaAssetId" | "fileDeleted">, assets: Pick<MediaAsset, "id">[]): boolean {
  return !item.fileDeleted && assets.length > 0 && !assets.some((a) => a.id === item.mediaAssetId);
}

/** The row's copy, with all its overrides, lands right after it under a new key. */
export function duplicateItem(items: DraftItem[], key: string): DraftItem[] {
  const index = items.findIndex((item) => item.key === key);
  if (index < 0) return items;
  const next = [...items];
  next.splice(index + 1, 0, { ...items[index], key: crypto.randomUUID() });
  return next;
}

/** Move an item within the list, no-op on an out-of-range target. */
export function moveItem(items: DraftItem[], from: number, to: number): DraftItem[] {
  if (from === to || to < 0 || to >= items.length || from < 0 || from >= items.length) return items;
  const next = [...items];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}
