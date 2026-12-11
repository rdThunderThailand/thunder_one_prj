"use client";

import { useState } from "react";
import { classifyApiError } from "@/lib/api/api-error";
import { permanentlyDeletePlaylist, restorePlaylist } from "@/lib/api/media-api";
import { useConfirmDialog } from "../content-library/useConfirmDialog";
import { deletePlaylist } from "./services/playlists-api";
import { permanentDeleteRefusalMessage } from "./trash-refusal";
import type { PlaylistListItem } from "./types";

/** Core decides which rows may go (ADR 0137), so every id is tried; returns why some stayed. */
const deleteForever = async (ids: string[]) =>
  permanentDeleteRefusalMessage(await Promise.allSettled(ids.map((id) => permanentlyDeletePlaylist(id))));

/** Selection + Trash batch actions for PlaylistsListPage (extracted for the 300-line rule). */
export function useTrashBatch({ trashed, reload, onError }: {
  trashed: PlaylistListItem[] | null;
  reload: () => Promise<unknown>;
  onError: (message: string | null) => void;
}) {
  const { confirm, dialog: confirmDialog } = useConfirmDialog();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [emptyTrashOpen, setEmptyTrashOpen] = useState(false);
  const [emptyTrashBusy, setEmptyTrashBusy] = useState(false);

  const handleEmptyTrash = async () => {
    setEmptyTrashBusy(true);
    onError(null);
    try {
      const message = await deleteForever((trashed ?? []).map((playlist) => playlist.id));
      await reload();
      setEmptyTrashOpen(false);
      if (message) onError(message);
    } catch (err) {
      onError(classifyApiError(err, "ล้างถังขยะไม่สำเร็จ").message);
    } finally {
      setEmptyTrashBusy(false);
    }
  };

  const runBatch = async (mode: "trash" | "restore" | "delete", ids: string[]) => {
    if (!ids.length) return;
    const verb = mode === "trash" ? "Move" : mode === "restore" ? "Recover" : "Permanently delete";
    const confirmed = await confirm({
      title: `${verb} ${ids.length} playlist${ids.length === 1 ? "" : "s"}?`,
      description: mode === "delete" ? `This cannot be undone. Play history keeps the name${ids.length === 1 ? "" : "s"}.` : `You can recover ${ids.length === 1 ? "it" : "them"} from Trash.`,
      confirmLabel: verb,
      isDestructive: mode !== "restore",
    });
    if (!confirmed) return;
    setEmptyTrashBusy(true);
    if (mode === "delete") {
      const message = await deleteForever(ids);
      if (message) onError(message);
    } else {
      const action = mode === "trash" ? deletePlaylist : restorePlaylist;
      const failed = (await Promise.allSettled(ids.map((id) => action(id)))).filter((result) => result.status === "rejected").length;
      if (failed) onError(`${failed} playlist${failed === 1 ? "" : "s"} could not be updated.`);
    }
    setSelectedIds(new Set());
    await reload();
    setEmptyTrashBusy(false);
  };

  return { selectedIds, setSelectedIds, emptyTrashOpen, setEmptyTrashOpen, emptyTrashBusy, runBatch, handleEmptyTrash, confirmDialog };
}
