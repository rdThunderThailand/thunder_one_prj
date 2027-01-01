"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArchiveIcon as Archive,
  AudioIcon as FileAudio,
  FileImageIcon as FileImage,
  VideoIcon as FileVideo,
  FolderIcon as Folder,
  FolderMoveIcon as FolderInput,
  TrashIcon as Trash2,
  UndoIcon as Undo2,
  UploadIcon as Upload,
  YouTubeLiveIcon,
} from "@/components/ui/icons";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button, buttonVariants } from "@/components/ui/Button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/lovable/dropdown-menu";
import {
  fetchContentFolders,
  fetchMediaAssets,
  moveMediaAsset,
  restoreMediaAsset,
  trashMediaAsset,
} from "@/lib/api/media-api";
import { usePreviewUrls } from "@/hooks/usePreviewUrls";
import { classifyApiError } from "@/lib/api/api-error";
import { cn } from "@/lib/utils";
import { FeatureFolderRail } from "../content-library/FeatureFolderRail";
import { TagsRail } from "../content-library/TagsRail";
import { filterByTag, tagCounts } from "../content-library/tag-filtering";
import { folderCounts } from "../playlists/folder-filtering";
import type { FolderCollection } from "../content-library/ContentFolderRail";
import type { ContentFolder, MediaAsset } from "@/types/domain";
import { AssetCard, assetLabel } from "./components/AssetCard";
import { DeleteAssetsDialog, TrashAssetsDialog } from "./components/AssetUsageDialogs";
import { useAssetUsage } from "./useAssetUsage";
import { useLiveAssets } from "./use-live-assets";
import { LibraryEmpty, LibraryGridSkeleton, LibraryPagination, LibrarySummary, LibrarySummarySkeleton } from "../content-library/LibraryChrome";
import { LibrarySelectionBar, LibraryShell } from "../content-library/LibraryShell";
import { LibraryToolbar, type AssetKindFilter } from "./components/LibraryToolbar";
import { AddYouTubeLiveDialog } from "./youtube-live/AddYouTubeLiveDialog";
import { DEFAULT_ASSET_SORT, sortAssets, type AssetSortKey } from "./asset-sort";
import { toast } from "sonner";

type Collection = FolderCollection;
const PAGE_SIZE = 12;
const EMPTY_COPY = {
  library: ["No media yet", "Upload media to start building your library."],
  folder: ["This folder is empty", "Choose another folder or move media here."],
  trash: ["Trash is empty", "Items you move to Trash will appear here."],
  search: ["No media found", "Try adjusting your search or filters."],
} as const;

export function MediaLibraryPage() {
  const [collection, setCollection] = useState<Collection>("all");
  const [kind, setKind] = useState<AssetKindFilter>("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<AssetSortKey>(DEFAULT_ASSET_SORT);
  const [page, setPage] = useState(1);
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [folders, setFolders] = useState<ContentFolder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isGrid, setIsGrid] = useState(true);
  const [tagId, setTagId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [batchBusy, setBatchBusy] = useState(false);
  // `pendingBatch` outlives the dialog's close animation; `batchOpen` is what opens it.
  const [pendingBatch, setPendingBatch] = useState<{ mode: "trash" | "delete"; ids: string[] } | null>(null);
  const [batchOpen, setBatchOpen] = useState(false);
  const [createFolderOpen, setCreateFolderOpen] = useState(false);
  const [addLiveOpen, setAddLiveOpen] = useState(false);
  // Summary cards describe the library, not the Trash, so the Trash view loads both.
  const [libraryAssets, setLibraryAssets] = useState<MediaAsset[]>([]);

  const folderId = collection !== "all" && collection !== "uncategorized" && collection !== "trash" ? collection : undefined;
  const isTrash = collection === "trash";
  const tags = useMemo(() => tagCounts(assets), [assets]);
  const counts = useMemo(() => folderCounts(assets, folders), [assets, folders]);
  const filteredAssets = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    let result = assets.filter((asset) => {
      if (collection === "uncategorized" && asset.folder_id) return false;
      if (folderId && asset.folder_id !== folderId) return false;
      if (kind && asset.kind !== kind) return false;
      if (!query) return true;
      return `${asset.title ?? ""} ${asset.file?.original_filename ?? ""}`.toLocaleLowerCase().includes(query);
    });
    if (tagId) result = filterByTag(result, tagId);
    return sortAssets(result, sort);
  }, [assets, collection, folderId, kind, search, tagId, sort]);
  const totalPages = Math.max(1, Math.ceil(filteredAssets.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visibleAssets = filteredAssets.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  // One signing call for every card on the page, not one per card (ADR 0067).
  const previewIds = useMemo(() => [...new Set(visibleAssets.map((asset) => asset.id))], [visibleAssets]);
  const previews = usePreviewUrls(previewIds);
  // Trash only: which cards have aired and so cannot be permanently deleted (ADR 0091 Decision 5).
  const { usage: trashUsage } = useAssetUsage(previewIds, isTrash);
  const live = useLiveAssets(visibleAssets);
  const batchItems = (pendingBatch?.ids ?? []).map((id) => ({ id, label: assetLabel(assets.find((asset) => asset.id === id) ?? { id }) }));
  const askBatch = (mode: "trash" | "delete", ids: string[]) => { setPendingBatch({ mode, ids }); setBatchOpen(true); };

  // Refresh always loads the collection shown now, and only the latest call may write: a card's Move to Trash
  // can finish after the user opened Trash, and its All Media fetch must not overwrite the Trash list.
  const shownCollection = useRef(collection);
  const latestRefresh = useRef(0);
  const refresh = useCallback(async () => {
    const requestId = ++latestRefresh.current;
    const isTrashView = shownCollection.current === "trash";
    setLoading(true);
    setError(null);
    try {
      const [nextAssets, nextFolders, nextLibrary] = await Promise.all([
        fetchMediaAssets({ trash: isTrashView }),
        fetchContentFolders("asset"),
        isTrashView ? fetchMediaAssets() : null,
      ]);
      if (requestId !== latestRefresh.current) return;
      setAssets(nextAssets);
      setFolders(nextFolders);
      setLibraryAssets(nextLibrary ?? nextAssets);
    } catch (reason) {
      if (requestId === latestRefresh.current) setError(classifyApiError(reason, "Unable to load Media Library").message);
    } finally {
      if (requestId === latestRefresh.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    shownCollection.current = collection;
    const timer = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(timer);
  }, [collection, refresh]);

  const selectCollection = (next: Collection) => { setCollection(next); setTagId(null); setSelectedIds(new Set()); setPage(1); };
  const selectTag = (next: string | null) => { setTagId(next); setCollection("all"); setPage(1); };
  const handleSearch = (value: string) => { setSearch(value); setPage(1); };
  const handleKind = (value: AssetKindFilter) => { setKind(value); setPage(1); };
  const handleSort = (value: AssetSortKey) => { setSort(value); setPage(1); };
  const toggleSelected = (id: string, checked: boolean) => setSelectedIds((current) => { const next = new Set(current); if (checked) next.add(id); else next.delete(id); return next; });
  const runBatch = async (mode: "trash" | "restore", ids: string[]) => {
    if (!ids.length) return;
    setBatchBusy(true);
    const action = mode === "trash" ? trashMediaAsset : restoreMediaAsset;
    const results = await Promise.allSettled(ids.map(action));
    const failed = results.filter((result) => result.status === "rejected").length;
    setSelectedIds(new Set());
    setError(failed ? `${failed} media item${failed === 1 ? "" : "s"} could not be updated.` : null);
    await refresh();
    setBatchBusy(false);
  };
  const moveSelected = async (targetFolderId: string | null) => {
    setBatchBusy(true);
    const results = await Promise.allSettled([...selectedIds].map((id) => moveMediaAsset(id, targetFolderId)));
    const failed = results.filter((result) => result.status === "rejected").length;
    setSelectedIds(new Set());
    setError(failed ? `${failed} media item${failed === 1 ? "" : "s"} could not be moved.` : null);
    await refresh();
    setBatchBusy(false);
  };

  const collectionName = isTrash ? "Trash" : folderId ? folders.find((folder) => folder.id === folderId)?.name ?? "Folder" : collection === "uncategorized" ? "Uncategorized" : "All Media";
  const emptyType = search || kind || tagId ? "search" : isTrash ? "trash" : folderId || collection === "uncategorized" ? "folder" : "library";
  // Only the aside instance is controlled by the header button (see LibraryRail.folders).
  const folderRail = (inAside: boolean) => (
    <FeatureFolderRail
      scope="asset"
      folders={folders}
      selected={collection}
      labels={{ all: "All Media", uncategorized: "Uncategorized", trash: "Trash" }}
      counts={isTrash ? undefined : counts}
      createOpen={inAside ? createFolderOpen : undefined}
      onCreateOpenChange={inAside ? setCreateFolderOpen : undefined}
      onSelect={selectCollection}
      onRefresh={() => void refresh()}
      onError={(reason) => setError(classifyApiError(reason, "Unable to update folder").message)}
      deleteFolderItems={{
        loadIds: async (targetFolderId) => (await fetchMediaAssets({ folderId: targetFolderId })).map((asset) => asset.id),
        move: moveMediaAsset,
      }}
      isLoading={loading && folders.length === 0}
    />
  );
  const stats = { total: libraryAssets.length, images: libraryAssets.filter((asset) => asset.kind === "image").length, videos: libraryAssets.filter((asset) => asset.kind === "video").length, lives: libraryAssets.filter((asset) => asset.kind === "web").length };
  const pct = (n: number) => (stats.total ? `${((n / stats.total) * 100).toFixed(1)}% of total` : "—");

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Media Library"
        subtitle="Manage and organize all your media assets."
        titleInTopbar
        actions={
          <>
            <Button variant="outline" size="sm" className="hidden xl:inline-flex" onClick={() => setCreateFolderOpen(true)}><Folder className="h-3.5 w-3" />Create Folder</Button>
            <Button variant="outline" size="sm" onClick={() => setAddLiveOpen(true)}><YouTubeLiveIcon className="h-3.5 w-3.5" />Add YouTube live</Button>
            <Link href={folderId ? `/media-workspace/assets/upload?folder=${folderId}` : "/media-workspace/assets/upload"} className={buttonVariants({ size: "sm" })}><Upload className="h-3.5 w-3" />Upload</Link>
          </>
        }
      />

      {loading && assets.length === 0 ? <LibrarySummarySkeleton count={5} /> : (
        <LibrarySummary
          label="Media summary"
          cards={[
            { label: "Total Files", value: stats.total, detail: "All media", icon: Archive },
            { label: "Images", value: stats.images, detail: pct(stats.images), icon: FileImage },
            { label: "Videos", value: stats.videos, detail: pct(stats.videos), icon: FileVideo },
            { label: "YouTube live", value: stats.lives, detail: pct(stats.lives), icon: YouTubeLiveIcon },
            { label: "Audio", value: "—", detail: "Coming soon", icon: FileAudio, tone: "text-success bg-success-muted", disabled: true },
          ]}
        />
      )}

      <LibraryShell
        toolbar={<LibraryToolbar search={search} onSearch={handleSearch} kind={kind} onKind={handleKind} isGrid={isGrid} onIsGrid={setIsGrid} sort={sort} onSort={handleSort} />}
        selection={selectedIds.size > 0 && (
          <LibrarySelectionBar count={selectedIds.size} onClear={() => setSelectedIds(new Set())}>
            {isTrash ? (
              <>
                <Button variant="outline" size="sm" disabled={batchBusy} onClick={() => void runBatch("restore", [...selectedIds])}><Undo2 className="h-3.5 w-3.5" />Recover</Button>
                <Button variant="outline" size="sm" className="text-destructive" disabled={batchBusy} onClick={() => askBatch("delete", [...selectedIds])}><Trash2 className="h-3.5 w-3.5" />Permanent delete</Button>
              </>
            ) : (
              <>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" disabled={batchBusy}><FolderInput className="h-3.5 w-3.5" />Move to Folder</Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="max-h-64 w-44 overflow-y-auto">
                    <DropdownMenuItem onSelect={() => void moveSelected(null)}>Uncategorized</DropdownMenuItem>
                    {folders.map((folder) => <DropdownMenuItem key={folder.id} onSelect={() => void moveSelected(folder.id)}>{folder.name}</DropdownMenuItem>)}
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button variant="outline" size="sm" className="text-destructive" disabled={batchBusy} onClick={() => askBatch("trash", [...selectedIds])}><Trash2 className="h-3.5 w-3.5" />Move to Trash</Button>
              </>
            )}
          </LibrarySelectionBar>
        )}
        rail={{ folders: folderRail, tags: <TagsRail tags={tags} selected={tagId} onSelect={selectTag} /> }}
        title={collectionName}
        meta={loading && assets.length === 0 ? "…" : `${filteredAssets.length.toLocaleString()} items`}
        headerActions={isTrash && assets.length > 0 && (
          <Button variant="outline" size="sm" className="text-destructive" disabled={batchBusy} onClick={() => askBatch("delete", assets.map((asset) => asset.id))}>
            <Trash2 className="h-3.5 w-3.5" />
            Empty Trash
          </Button>
        )}
        footer={<LibraryPagination page={currentPage} totalPages={totalPages} total={filteredAssets.length} pageSize={PAGE_SIZE} onPage={setPage} />}
      >
        {error ? (
          <p className="rounded-lg bg-error-muted p-3 text-sm text-error">{error}</p>
        ) : loading && assets.length === 0 ? (
          <LibraryGridSkeleton />
        ) : visibleAssets.length === 0 ? (
          <LibraryEmpty title={EMPTY_COPY[emptyType][0]} hint={EMPTY_COPY[emptyType][1]} />
        ) : (
          <div className={cn("grid gap-3", isGrid ? "sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4" : "grid-cols-1")}>
            {live.assets.map((asset) => (
              <AssetCard key={asset.id} asset={asset} transcode={live.transcodes[asset.id]} trash={isTrash} folders={folders} hasHistory={trashUsage?.[asset.id]?.history === true} onRefresh={() => void refresh()} previewUrl={previews.urls[asset.id]} thumbnailUrl={previews.thumbnailUrls[asset.id]} selected={selectedIds.has(asset.id)} onSelect={(checked) => toggleSelected(asset.id, checked)} view={isGrid ? "grid" : "list"} />
            ))}
          </div>
        )}
      </LibraryShell>

      <TrashAssetsDialog
        items={batchItems}
        open={batchOpen && pendingBatch?.mode === "trash"}
        onOpenChange={setBatchOpen}
        onConfirm={() => void runBatch("trash", pendingBatch?.ids ?? [])}
      />
      <DeleteAssetsDialog
        items={batchItems}
        open={batchOpen && pendingBatch?.mode === "delete"}
        onOpenChange={setBatchOpen}
        onDone={() => { setSelectedIds(new Set()); void refresh(); }}
      />
      <AddYouTubeLiveDialog
        key={folderId ?? "all"}
        open={addLiveOpen}
        folders={folders}
        initialFolderId={folderId}
        onClose={() => setAddLiveOpen(false)}
        onCreated={() => { toast.success("YouTube live added"); void refresh(); }}
      />
    </div>
  );
}
