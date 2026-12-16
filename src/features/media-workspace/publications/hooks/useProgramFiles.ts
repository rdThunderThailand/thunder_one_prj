"use client";

import { useEffect, useState } from "react";
import { fetchPlaylist } from "@/features/media-workspace/playlists";
import { loadCompositionPreview } from "@/features/media-workspace/preview/composition-preview";
import type { ProgramFile } from "../delivery-files";

async function load(playlistId: string | null, compositionId: string | null): Promise<ProgramFile[]> {
  const files = compositionId
    ? (await loadCompositionPreview(compositionId)).zones.flatMap((zone) =>
        zone.items.map((item) => ({ id: item.mediaAssetId, name: item.label ?? item.mediaAssetId })),
      )
    : playlistId
      ? (await fetchPlaylist(playlistId)).items
          .sort((a, b) => a.position - b.position)
          .map((item) => ({ id: item.media_asset_id, name: item.title ?? item.media_asset_id }))
      : [];
  return [...new Map(files.map((file) => [file.id, file])).values()];
}

/**
 * The distinct files of the Program's Playlist or Layout, in play order, to name and count what a screen needs.
 * `null` while loading, on a failure, and for a Program with no files (a web asset such as a YouTube live).
 * Read again when `version` changes, e.g. the last publish time.
 */
export function useProgramFiles(
  playlistId: string | null,
  compositionId: string | null,
  isWeb: boolean,
  version = "",
): ProgramFile[] | null {
  const key = `${playlistId}|${compositionId}`;
  const [loaded, setLoaded] = useState<{ key: string; files: ProgramFile[] } | null>(null);

  useEffect(() => {
    let alive = true;
    load(playlistId, compositionId)
      .then((files) => alive && setLoaded({ key, files }))
      .catch(() => alive && setLoaded({ key, files: [] }));
    return () => {
      alive = false;
    };
  }, [key, version, playlistId, compositionId]);

  return !isWeb && loaded?.key === key && loaded.files.length > 0 ? loaded.files : null;
}
