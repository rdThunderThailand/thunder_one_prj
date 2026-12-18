// Turns a fetched `PlaylistDetail` into the fields the draft store needs, so every place
// that restores a playlist into the wizard (edit-mode hydration, the revision-conflict
// "โหลดใหม่" reload) goes through the same mapping. `metadata` was the field that kept
// getting forgotten when this was written out by hand at each call site — see
// docs/adr/0013-playlist-save-draft-button.md.

import { decodeMetadata } from "./metadata.ts";
import type { DraftItem, PlaylistDetail, PlaylistInfo, PlaylistItem, PlaylistPlayback } from "./types";

export type DraftFromDetail = {
  name: string;
  items: DraftItem[];
  playlistId: string;
  revision: number;
  info: PlaylistInfo;
  playback: PlaylistPlayback;
};

function detailToDraftItems(items: PlaylistItem[]): DraftItem[] {
  return [...items]
    .sort((a, b) => a.position - b.position)
    .map((item) => ({
      key: crypto.randomUUID(),
      mediaAssetId: item.media_asset_id,
      title: item.title,
      ...(item.file_deleted ? { fileDeleted: true } : {}),
      durationSeconds: item.duration_seconds ?? null,
      transition: item.transition === "fade" ? ("fade" as const) : ("cut" as const),
      ...(item.transition_duration_seconds != null
        ? { transitionDurationSeconds: item.transition_duration_seconds }
        : {}),
      ...(item.fit ? { fit: item.fit } : {}),
      ...(item.background_color ? { backgroundColor: item.background_color } : {}),
      ...(item.notes ? { notes: item.notes } : {}),
      // One form for one instant: Core sends +00:00 and the editor writes Z, which would read as a change.
      ...(item.remove_at ? { removeAt: new Date(item.remove_at).toISOString() } : {}),
    }));
}

export function playlistDetailToDraftFields(detail: PlaylistDetail): DraftFromDetail {
  const { info, playback } = decodeMetadata(detail.metadata);
  return {
    name: detail.name,
    items: detailToDraftItems(detail.items),
    playlistId: detail.id,
    revision: detail.revision,
    info,
    playback,
  };
}
