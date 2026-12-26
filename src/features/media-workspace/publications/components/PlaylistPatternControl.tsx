"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { setPlaylistPlayMode } from "@/features/media-workspace/playlists";
import type { PlayMode } from "@/features/media-workspace/playlists/types";
import { fetchAffectedPrograms } from "@/features/media-workspace/publish-changes/publish-changes-api";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../delivery-copy";
import { applyPlaybackPattern } from "../playback-pattern-apply";
import { PlayModeRadios } from "./PlayModeRadios";
import { SharedWriteNote, useSharedWriteConfirm } from "./SharedWriteConfirm";

const programCountOf = (playlistId: string) =>
  fetchAffectedPrograms("playlists", playlistId).then((affected) => affected.programCount);

/** "เล่นแบบไหน" for a Playlist Program: the Playlist's play mode, changed in place with its own Save
 *  (ADR 0083). The write goes to the shared Playlist immediately, so it re-counts the Programs using it
 *  and asks first when there are any. Mount with `key={playlistId}`. */
export function PlaylistPatternControl({
  playlistId,
  playMode,
  onPlaylistChanged,
}: {
  playlistId: string;
  /** The Playlist's mode as it loaded. */
  playMode: PlayMode;
  onPlaylistChanged?: () => void;
}) {
  const tr = trFor(useAppLocale());
  const [savedMode, setSavedMode] = useState(playMode);
  const [mode, setMode] = useState(playMode);
  const [programCount, setProgramCount] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { confirm, dialog } = useSharedWriteConfirm("Playlist");
  const isChanged = mode !== savedMode;

  useEffect(() => {
    let alive = true;
    programCountOf(playlistId)
      .then((count) => alive && setProgramCount(count))
      .catch(() => {
        // Only the note loses its number; Save counts again and refuses when it cannot.
      });
    return () => {
      alive = false;
    };
  }, [playlistId]);

  const apply = async () => {
    if (saving) return;
    setSaving(true);
    setError(null);
    const outcome = await applyPlaybackPattern({
      fetchCount: () => programCountOf(playlistId),
      confirm,
      write: () => setPlaylistPlayMode(playlistId, mode),
    });
    setSaving(false);
    if (outcome.kind === "saved") {
      setSavedMode(mode);
      onPlaylistChanged?.();
    } else if (outcome.kind === "count-failed") {
      setError(tr("ตรวจสอบ Program ที่ใช้ Playlist นี้ไม่สำเร็จ ยังไม่ได้บันทึก ลองอีกครั้ง", "Could not check which Programs use this Playlist. Nothing was saved. Try again."));
    } else if (outcome.kind === "save-failed") {
      setError(tr("บันทึกลำดับการเล่นไม่สำเร็จ ลองอีกครั้ง", "Could not save the play order. Try again."));
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h3 className="text-sm font-semibold text-foreground">{tr("ลำดับการเล่น", "Play order")}</h3>
        <PlayModeRadios
          name="playlist-play-mode"
          label={tr("ลำดับการเล่น", "Play order")}
          value={mode}
          disabled={saving}
          onChange={setMode}
        />
      </div>
      {isChanged && (
        <SharedWriteNote
          subject="Playlist"
          programCount={programCount}
        />
      )}
      {error && (
        <p
          role="alert"
          className="text-sm text-error"
        >
          {error}
        </p>
      )}
      {isChanged && (
        <Button
          variant="outline"
          disabled={saving}
          onClick={apply}
        >
          {saving ? tr("กำลังบันทึก…", "Saving…") : tr("บันทึกลง Playlist", "Save to the Playlist")}
        </Button>
      )}
      {dialog}
    </div>
  );
}
