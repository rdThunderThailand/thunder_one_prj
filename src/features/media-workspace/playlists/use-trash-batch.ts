"use client";

import { useMemo, useState } from "react";
import { classifyApiError } from "@/lib/api/api-error";
import { permanentlyDeletePlaylist, restorePlaylist } from "@/lib/api/media-api";
import { useConfirmDialog } from "../content-library/useConfirmDialog";
import { deletePlaylist } from "./services/playlists-api";
import { permanentDeleteRefusalMessage } from "./trash-refusal";
import type { PlaylistListItem } from "./types";

/** Selection + Trash batch actions for PlaylistsListPage (extracted for the 300-line rule). */
export function useTrashBatch({ inTrash, trashed, reload, onError }: {
  inTrash: boolean;
  trashed: PlaylistListItem[] | null;
  reload: () => Promise<unknown>;
  onError: (message: string | null) => void;
}) {
  const { confirm, dialog: confirmDialog } = useConfirmDialog();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [emptyTrashOpen, setEmptyTrashOpen] = useState(false);
  const [emptyTrashBusy, setEmptyTrashBusy] = useState(false);
  const emptyTrashTargets = useMemo(
    () => (inTrash ? (trashed ?? []).filter((playlist) => (playlist.publication_count ?? 0) === 0) : []),
    [inTrash, trashed]
  );
  const emptyTrashLocked = inTrash ? (trashed?.length ?? 0) - emptyTrashTargets.length : 0;


  const handleEmptyTrash = async () => {
    setEmptyTrashBusy(true);
    onError(null);
    try {
      const results = await Promise.allSettled(emptyTrashTargets.map((playlist) => permanentlyDeletePlaylist(playlist.id)));
      const deleted = results.filter((result) => result.status === "fulfilled" && result.value.deleted).length;
      const refused = results.flatMap((result) => (result.status === "fulfilled" && !result.value.deleted ? [result.value] : []));
      const inLayout = refused.filter((result) => result.reason === "in_layout").length;
      const skipped = emptyTrashLocked + refused.length - inLayout;
      const failed = results.filter((result) => result.status === "rejected").length;
      await reload();
      setEmptyTrashOpen(false);
      if (skipped || inLayout || failed) {
        onError(
          [
            `ลบถาวรแล้ว ${deleted} playlist`,
            skipped ? `ข้าม ${skipped} playlist ที่ถูกล็อก` : "",
            inLayout ? `ถูกใช้ใน Layout ${inLayout} playlist` : "",
            failed ? `ล้มเหลว ${failed} playlist` : "",
          ].filter(Boolean).join("; ")
        );
      }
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
      description: mode === "delete" ? "This cannot be undone." : `You can recover ${ids.length === 1 ? "it" : "them"} from Trash.`,
      confirmLabel: verb,
      isDestructive: mode !== "restore",
    });
    if (!confirmed) return;
    setEmptyTrashBusy(true);
    if (mode === "delete") {
      const message = permanentDeleteRefusalMessage(await Promise.allSettled(ids.map((id) => permanentlyDeletePlaylist(id))));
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

  return { selectedIds, setSelectedIds, emptyTrashOpen, setEmptyTrashOpen, emptyTrashBusy, emptyTrashTargets, emptyTrashLocked, runBatch, handleEmptyTrash, confirmDialog };
}
