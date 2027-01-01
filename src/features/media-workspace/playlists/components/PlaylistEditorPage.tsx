"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import type { MediaAsset } from "@/types/domain";
import type { ZonePreviewFrame } from "@/features/media-workspace/preview/preview-clock";
import { PlaylistPreviewModal } from "@/features/media-workspace/preview/PlaylistPreviewModal";
import { draftItemToPreview, playlistPreviewStage } from "@/features/media-workspace/preview/playlist-preview";
import type { AddPlacement } from "../add-placement";
import { useUndoShortcuts } from "../use-undo-shortcuts";
import { useUndoableState } from "../use-undoable-state";
import { usePlaylistPreviewHandoff } from "../use-playlist-preview-handoff";
import { useMediaAssets } from "../use-media-assets";
import { useUnknownLengthFocus } from "../use-unknown-length-focus";
import {
  addItems,
  duplicateItem,
  emptyEditorState,
  isInTrash,
  moveItem,
  replaceItem,
  savedStateLabel,
  type EditorState,
} from "../playlist-editor-state";
import type { DraftItem, PlaylistInfo, PlaylistPlayback } from "../types";
import { AddItemDrawer } from "./AddItemDrawer";
import { PlaylistEditorHeader } from "./PlaylistEditorHeader";
import { PlaylistItemsPane } from "./PlaylistItemsPane";
import { PlaylistTimelinePane } from "./PlaylistTimelinePane";
import { PlaylistPlaybackSettings } from "./PlaylistPlaybackSettings";
import { PlaylistPropertiesPane } from "./PlaylistPropertiesPane";
import { RevisionConflictCard } from "../../editor-lifecycle/components/RevisionConflictCard";
import { usePlaylistEditorRow } from "./usePlaylistEditorRow";
import { PublishChangesDialog } from "@/features/media-workspace/publish-changes/PublishChangesDialog";
import { publishChanges } from "@/features/media-workspace/publish-changes/publish-changes-api";
import type { PublishPrep } from "@/features/media-workspace/publish-changes/PublishPrepDialog";
import { useAffectedPrograms } from "@/features/media-workspace/publish-changes/useAffectedPrograms";

const LIST_PATH = "/media-workspace/playlists";

export function PlaylistEditorPage({ playlistId }: { playlistId?: string | null }) {
  const router = useRouter();
  const history = useUndoableState<EditorState>(emptyEditorState());
  const { present } = history;

  const [info, setInfo] = useState<PlaylistInfo>({ playlistType: "standard" });
  const { assets, loading: assetsLoading } = useMediaAssets();
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [nowPlayingItemId, setNowPlayingItemId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  // The row the drawer is replacing; null = the drawer adds. Kept on close so its title does not flip while sliding out.
  const [replaceKey, setReplaceKey] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [propTab, setPropTab] = useState<"item" | "playlist">("item");
  const [seekRequest, setSeekRequest] = useState<{ seconds: number; id: number } | null>(null);

  // The first save of a new Playlist moves the URL to /<id>, but Back still mounts the create page (no
  // `playlistId`); the URL it comes back on names the row to load.
  const pathname = usePathname();
  const [urlId] = useState(() => (pathname === `${LIST_PATH}/create` ? null : pathname.split("/").pop()));
  const row = usePlaylistEditorRow({ playlistId: playlistId ?? urlId, history, info, setInfo, onRemoveOnSaved: (id) => void offerPublishChanges(id) });
  const affected = useAffectedPrograms("playlists", row.serverId);
  // "saved-dates" is "changes" opened by a Save that moved a Remove on time (ADR 0139 §6).
  const [publishDialog, setPublishDialog] = useState<"changes" | "list" | "saved-dates" | null>(null);
  // Re-read first: the list the editor loaded earlier may predate the Programs that use this Playlist now.
  const offerPublishChanges = async (id: string) => {
    const programs = await affected.refresh(id).catch(() => []);
    if (programs.length > 0) setPublishDialog("saved-dates");
  };

  useUndoShortcuts(history);

  const setName = (name: string) => history.commit((s) => ({ ...s, name }));
  const setPlayback = (patch: Partial<PlaylistPlayback>) =>
    history.commit((s) => ({ ...s, playback: { ...s.playback, ...patch } }));
  const patchItem = (key: string, patch: Partial<DraftItem>) =>
    history.commit((s) => ({
      ...s,
      items: s.items.map((i) => (i.key === key ? { ...i, ...patch } : i)),
    }));
  const removeItems = (keys: string[]) => {
    history.commit((s) => ({ ...s, items: s.items.filter((i) => !keys.includes(i.key)) }));
    setSelectedItemId((current) => (current && keys.includes(current) ? null : current));
  };
  const duplicate = (key: string) => history.commit((s) => ({ ...s, items: duplicateItem(s.items, key) }));

  const replaceIndex = present.items.findIndex((i) => i.key === replaceKey);
  const replacing =
    replaceKey && replaceIndex >= 0
      ? { key: replaceKey, position: replaceIndex + 1, title: present.items[replaceIndex].title ?? "Untitled" }
      : null;
  const addAssets = (picked: MediaAsset[], placement: AddPlacement | null) =>
    history.commit((s) => ({
      ...s,
      items: replacing
        ? replaceItem(s.items, replacing.key, picked[0], s.playback)
        : addItems(s.items, picked, s.playback, placement),
    }));
  const openDrawer = (key: string | null) => {
    setReplaceKey(key);
    setDrawerOpen(true);
  };

  const selectItem = (key: string) => {
    setSelectedItemId(key);
    setPropTab("item");
  };
  const unknownLength = useUnknownLengthFocus(present.items, assets, selectItem);

  const referencedAssets = useMemo(() => {
    const ids = new Set(present.items.map((i) => i.mediaAssetId));
    return assets.filter((a) => ids.has(a.id));
  }, [assets, present.items]);
  const { openPreview } = usePlaylistPreviewHandoff(() => ({
    id: row.serverId,
    name: present.name,
    items: present.items,
    playback: present.playback,
    assets: referencedAssets,
  }));

  // Lovable `playlist-preview`: the sheet reads the live draft; the new-tab handoff stays behind
  // its "Open full preview" button.
  const previewStage = useMemo(
    () => playlistPreviewStage({ name: present.name, items: present.items.map(draftItemToPreview), playback: present.playback }),
    [present.name, present.items, present.playback],
  );

  const goBack = () => row.requestLeave(LIST_PATH);
  // Save Draft = put it away for later: back to the list. The panes are inert meanwhile, so no edit made
  // during the save is lost by leaving; a failed save stays here with its error.
  const saveDraftAndLeave = async (name?: string) => {
    setLeaving(true);
    if (await row.save(false, name)) router.push(LIST_PATH);
    else setLeaving(false);
  };

  if (row.loading) return <p className="p-6 text-sm text-muted-foreground">กำลังโหลด...</p>;
  if (row.loadError) {
    return (
      <div className="rounded-lg border border-border bg-card p-6">
        <p className="text-sm text-error">{row.loadError.message}</p>
        <Button className="mt-4" variant="outline" onClick={() => router.push(LIST_PATH)}>
          กลับไป Playlists
        </Button>
      </div>
    );
  }

  // ADR 0078 §6: unsaved edits are saved first, and a failed save stops the flow before any re-publish.
  const publishPlaylistChanges = async () => {
    if (!(await row.ensureSaved())) throw new Error("save failed");
    return publishChanges("playlists", row.serverId!);
  };
  const publish = (id = row.serverId) => router.push(`/media-workspace/program/create?playlistId=${id}`);
  // ADR 0116 §6: Publish to Channel… asks for the missing save / activation instead of being disabled.
  const publishPrep: PublishPrep | null =
    row.status === "draft"
      ? { title: "Playlist นี้ยังเป็น Draft", description: "ต้องบันทึกและเปิดใช้งานก่อน จึงจะเผยแพร่ไปยัง Channel ได้", action: { label: "Save & Activate แล้วไปต่อ", run: () => row.save(true) } }
      : row.isDirty
        ? { title: "มีการแก้ไขที่ยังไม่บันทึก", description: "บันทึกการแก้ไขล่าสุดก่อน แล้วไปสร้าง Program ต่อ", action: { label: "Save แล้วไปต่อ", run: () => row.save() } }
        : null;
  const publishDisabledReason = !row.serverId
    ? "บันทึก Playlist ก่อนเผยแพร่"
    : row.isDirty
      ? "บันทึกการแก้ไขล่าสุดก่อนเผยแพร่"
      : null;
  const savedLabel = savedStateLabel(row.saveStatus, row.lastSavedAt);
  const effectiveSelectedItemId = selectedItemId ?? present.items[0]?.key ?? null;
  const selectedItem = present.items.find((i) => i.key === effectiveSelectedItemId) ?? null;
  // `itemIndex` is the authored index, so a repeated asset lights up only the row on air.
  const onFrame = (frame: ZonePreviewFrame | null) =>
    setNowPlayingItemId(frame?.itemIndex != null ? (present.items[frame.itemIndex]?.key ?? null) : null);

  return (
    <div className="flex min-h-[calc(100dvh-3rem)] flex-col gap-4 xl:h-[calc(100dvh-3rem)] xl:min-h-0 xl:overflow-hidden">
      <PlaylistEditorHeader
        name={present.name}
        status={row.status}
        inUseCount={row.inUseCount}
        savedLabel={savedLabel}
        isUnsaved={row.saveStatus !== "saved"}
        lastUpdatedAt={row.lastSavedAt}
        hasItems={present.items.length > 0}
        saving={row.saving}
        canUndo={history.canUndo}
        canRedo={history.canRedo}
        onName={setName}
        onUndo={history.undo}
        onRedo={history.redo}
        onCancel={goBack}
        onPreview={() => setPreviewOpen(true)}
        onPublish={(id) => publish(id ?? row.serverId)}
        publishPrep={publishPrep}
        affectedCount={affected.programs.length}
        onPublishChanges={() => { affected.reload(); setPublishDialog("changes"); }}
        onShowPrograms={() => { affected.reload(); setPublishDialog("list"); }}
        onSave={(name) => void row.save(true, name, true)}
        onSaveDraft={(name) => void saveDraftAndLeave(name)}
      />

      {publishDialog && (
        <PublishChangesDialog
          contentLabel="playlist"
          items={present.items}
          library={assets}
          programs={affected.programs}
          onConfirm={publishDialog === "list" ? undefined : publishPlaylistChanges}
          hasRemoveOnNote={publishDialog === "saved-dates"}
          fixAction={unknownLength.keys.length ? { label: "ไปที่สื่อ", run: () => { setPublishDialog(null); unknownLength.focusFirst(); } } : undefined}
          onGoToFile={(id) => { setPublishDialog(null); unknownLength.focusFirst(present.items.find((i) => i.mediaAssetId === id)?.key); }}
          onPublished={affected.reload}
          onClose={() => setPublishDialog(null)}
        />
      )}

      {row.leaveDialog}
      {row.saveError && (
        <div className="rounded-lg border border-error/30 bg-error-muted p-4">
          <p className="text-sm text-error">{row.saveError}</p>
        </div>
      )}
      {row.conflict && <RevisionConflictCard message={row.conflict} onReload={row.reloadFromServer} />}

      <div inert={leaving} className="grid min-h-0 flex-1 grid-cols-1 gap-4 xl:grid-cols-[300px_minmax(0,1fr)_290px] xl:overflow-hidden">
        <PlaylistItemsPane
          items={present.items}
          playback={present.playback}
          assets={assets}
          selectedId={effectiveSelectedItemId}
          nowPlayingId={nowPlayingItemId}
          onSelect={selectItem}
          onMove={(from, to) => history.commit((s) => ({ ...s, items: moveItem(s.items, from, to) }))}
          onRemove={removeItems}
          onDuplicate={duplicate}
          onReplace={openDrawer}
          onSeek={(seconds) => setSeekRequest((current) => ({ seconds, id: (current?.id ?? 0) + 1 }))}
          onAddItem={() => openDrawer(null)}
        />

        <div className="flex min-h-0 flex-col rounded-xl border border-border bg-card p-3 shadow-panel xl:overflow-y-auto">
          <PlaylistTimelinePane
            name={present.name}
            items={present.items}
            playback={present.playback}
            assets={assets}
            selectedId={effectiveSelectedItemId}
            nowPlayingId={nowPlayingItemId}
            onSelect={selectItem}
            onFrame={onFrame}
            seekRequest={seekRequest}
            onSeek={(seconds) => setSeekRequest((current) => ({ seconds, id: (current?.id ?? 0) + 1 }))}
          />
          <PlaylistPlaybackSettings playback={present.playback} onPlayback={setPlayback} />
        </div>

        <PlaylistPropertiesPane
          tab={propTab}
          onTab={setPropTab}
          selectedItem={selectedItem}
          asset={selectedItem ? assets.find((a) => a.id === selectedItem.mediaAssetId) : undefined}
          isTrashed={selectedItem ? isInTrash(selectedItem, assets) : false}
          info={info}
          playback={present.playback}
          onItemPatch={(patch) => selectedItem && patchItem(selectedItem.key, patch)}
          onItemRemove={() => selectedItem && removeItems([selectedItem.key])}
          onInfoChange={(patch) => setInfo((c) => ({ ...c, ...patch }))}
        />
      </div>

      {previewOpen && (
        <PlaylistPreviewModal
          open
          onClose={() => setPreviewOpen(false)}
          preview={previewStage}
          assets={referencedAssets}
          onOpenFullPreview={openPreview}
          onPublish={publish}
          publishDisabledReason={publishDisabledReason}
        />
      )}

      <AddItemDrawer
        open={drawerOpen}
        assets={assets}
        loading={assetsLoading}
        onAdd={addAssets}
        onClose={() => setDrawerOpen(false)}
        replacing={replacing}
        itemTitles={present.items.map((i) => i.title ?? assets.find((a) => a.id === i.mediaAssetId)?.title ?? "Untitled")}
      />
    </div>
  );
}
