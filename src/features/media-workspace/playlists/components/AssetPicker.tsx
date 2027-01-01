"use client";

import { useMemo, useState } from "react";
import { MediaThumb } from "@/components/ui/MediaThumb";
import { SearchIcon } from "@/components/ui/icons";
import { usePreviewUrls } from "@/hooks/usePreviewUrls";
import { MEDIA_KIND_LABEL } from "@/lib/media-kind";
import { mediaThumbUrls } from "@/lib/media-thumb-urls";
import type { ContentFolder, MediaAsset, Tag, TranscodeStatus } from "@/types/domain";
import { ASSET_SORT_OPTIONS, DEFAULT_ASSET_SORT, sortAssets, type AssetSortKey } from "../../assets/asset-sort";
import { ReadinessBadge } from "../../assets/components/ReadinessBadge";
import { isRefusal, playbackReadiness } from "../../assets/upload/playback-readiness";
import { FolderFilter } from "../../content-library/FolderFilter";
import { folderPath } from "../../content-library/folder-tree";
import { pickerFolderMatcher, selectionSpansFolders } from "../../publications/picker-folder";
import { formatDuration } from "../duration";
import { useSeenIds } from "../use-seen-ids";
import { Select, inputClasses } from "./form";

const KIND_OPTIONS = [
  { value: "", label: "All Types" },
  { value: "image", label: "Image" },
  { value: "video", label: "Video" },
  { value: "web", label: "YouTube live" },
];

export type AssetPickerFilters = {
  query: string;
  kind: string;
  folderId: string;
  tagId: string;
};

export function AssetPicker({
  assets,
  transcodes,
  loading,
  selectedIds,
  onToggle,
  onSelectMany,
  folders,
  tags,
  filters,
  onFiltersChange,
}: {
  assets: MediaAsset[];
  /** Conversion progress by Asset id, for the badge. */
  transcodes?: Record<string, TranscodeStatus>;
  loading: boolean;
  selectedIds: string[];
  onToggle: (asset: MediaAsset) => void;
  /** When passed, a Select all checkbox ticks or clears every asset the filters show. */
  onSelectMany?: (ids: string[], selected: boolean) => void;
  /** When passed, a Folder filter is shown. */
  folders?: ContentFolder[];
  /** When passed, a Tag filter is shown. */
  tags?: Tag[];
  filters: AssetPickerFilters;
  onFiltersChange: (patch: Partial<AssetPickerFilters>) => void;
}) {
  // "" is the drawer's stored "all folders"; a folder includes everything nested under it.
  const folderKey = filters.folderId || "all";
  const showFolderPath = folders != null && selectionSpansFolders(folderKey, folders);
  // Local, not in `filters`: the drawer stays mounted between opens, so it is remembered anyway.
  const [sort, setSort] = useState<AssetSortKey>(DEFAULT_ASSET_SORT);
  const filtered = useMemo(() => {
    const needle = filters.query.trim().toLowerCase();
    const inFolder = pickerFolderMatcher(folderKey, folders ?? []);
    const matches = assets.filter((a) => {
      if (filters.kind && a.kind !== filters.kind) return false;
      if (!inFolder(a.folder_id)) return false;
      if (filters.tagId && !(a.tags ?? []).some((t) => t.id === filters.tagId)) return false;
      if (!needle) return true;
      return (a.title ?? a.file?.original_filename ?? "").toLowerCase().includes(needle);
    });
    return sortAssets(matches, sort);
  }, [assets, filters, folderKey, folders, sort]);
  // A refused file can never be published, so it is shown but not offered.
  const selectable = filtered.filter((a) => !isRefusal(playbackReadiness(a)));
  const shownSelected = selectable.filter((a) => selectedIds.includes(a.id)).length;
  const isAllShownSelected = selectable.length > 0 && shownSelected === selectable.length;

  // Only rows that have scrolled near the viewport are signed — a 500-asset library would
  // otherwise queue five slow batches before the first thumbnail paints.
  const { seen, watch } = useSeenIds();
  const previews = usePreviewUrls(seen);

  return (
    <div>
      <div className="flex flex-col gap-3">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={filters.query}
            onChange={(e) => onFiltersChange({ query: e.target.value })}
            placeholder="ค้นหา media จากชื่อ..."
            className={`${inputClasses} pl-9`}
          />
        </div>
        {folders && (
          <FolderFilter
            folders={folders}
            items={assets}
            value={folderKey}
            onChange={(next) => onFiltersChange({ folderId: next === "all" ? "" : next })}
          />
        )}
        <div className="grid grid-cols-2 gap-3">
          <Select value={filters.kind} options={KIND_OPTIONS} onChange={(e) => onFiltersChange({ kind: e.target.value })} />
          {tags && (
            <Select
              value={filters.tagId}
              options={[{ value: "", label: "All Tags" }, ...tags.map((t) => ({ value: t.id, label: t.name }))]}
              onChange={(e) => onFiltersChange({ tagId: e.target.value })}
            />
          )}
        </div>
        <div className="flex items-center gap-3">
          {onSelectMany && (
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={isAllShownSelected}
                ref={(el) => { if (el) el.indeterminate = shownSelected > 0 && !isAllShownSelected; }}
                disabled={loading || selectable.length === 0}
                onChange={() => onSelectMany(selectable.map((a) => a.id), !isAllShownSelected)}
                className="h-4 w-4 accent-primary"
              />
              Select all
            </label>
          )}
          <span className="flex-1 text-sm text-muted-foreground">เลือกแล้ว {selectedIds.length} ชิ้น</span>
          <Select
            aria-label="Sort media"
            value={sort}
            options={[...ASSET_SORT_OPTIONS]}
            onChange={(e) => setSort(e.target.value as AssetSortKey)}
            className="py-1.5 text-xs"
          />
        </div>
      </div>

      {loading ? (
        <p className="py-10 text-center text-sm text-muted-foreground">กำลังโหลด media...</p>
      ) : filtered.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          {assets.length === 0 ? "ยังไม่มี media ในคลัง" : "ไม่พบ media ที่ตรงกับที่ค้นหา"}
        </p>
      ) : (
        <div className="mt-4 overflow-hidden rounded-xl border border-border">
          {filtered.map((asset) => {
            const selected = selectedIds.includes(asset.id);
            const label = asset.title ?? asset.file?.original_filename ?? asset.id;
            const isRefused = isRefusal(playbackReadiness(asset));
            return (
              <button
                key={asset.id}
                ref={watch}
                data-asset-id={asset.id}
                type="button"
                disabled={isRefused}
                onClick={() => onToggle(asset)}
                aria-pressed={selected}
                className={`flex w-full items-center gap-3 border-b border-border p-3 text-left transition-colors last:border-b-0 disabled:cursor-not-allowed ${
                  selected
                    ? "border-primary bg-accent"
                    : "border-border enabled:hover:bg-muted"
                }`}
              >
                <input
                  type="checkbox"
                  checked={selected}
                  readOnly
                  disabled={isRefused}
                  aria-label={`Select ${label}`}
                  className="h-4 w-4 shrink-0 accent-primary"
                />
                <MediaThumb
                  {...mediaThumbUrls(previews, asset.id, asset)}
                  kind={asset.kind}
                  mimeType={asset.file?.mime_type}
                  alt={label}
                  className="h-12 w-16 shrink-0 rounded-lg"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">{label}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {asset.kind ? MEDIA_KIND_LABEL[asset.kind] : "file"}{asset.duration_seconds != null ? ` · ${formatDuration(asset.duration_seconds)}` : ""}
                    {showFolderPath && ` · ${folderPath(folders ?? [], asset.folder_id)}`}
                  </span>
                </span>
                <ReadinessBadge asset={asset} transcode={transcodes?.[asset.id]} className="shrink-0" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
