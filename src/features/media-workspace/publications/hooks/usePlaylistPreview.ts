"use client";

import { useEffect, useState } from "react";
import { fetchPlaylist, type PlaylistDetail } from "@/features/media-workspace/playlists";

/** The Playlist a Playlist Program plays; its record is the only place its name, items and playback live. */
export function usePlaylistPreview(playlistId: string | null, enabled: boolean) {
  // Keyed by playlist id so a stale response for a previously-selected playlist
  // never renders once the operator has picked a different one.
  const [result, setResult] = useState<
    { id: string; detail: PlaylistDetail } | { id: string; failed: true } | null
  >(null);

  useEffect(() => {
    if (!enabled || !playlistId) return;
    let alive = true;
    fetchPlaylist(playlistId)
      .then((detail) => alive && setResult({ id: playlistId, detail }))
      .catch(() => alive && setResult({ id: playlistId, failed: true }));
    return () => {
      alive = false;
    };
  }, [enabled, playlistId]);

  const current = result?.id === playlistId ? result : null;
  const playlist = current && "detail" in current ? current.detail : null;
  const failed = current ? "failed" in current : false;

  return { playlist, failed };
}
