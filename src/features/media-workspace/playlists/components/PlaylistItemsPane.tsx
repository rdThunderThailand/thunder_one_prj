"use client";

import { useMemo, useState } from "react";
import { MediaThumb } from "@/components/ui/MediaThumb";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/lovable/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/lovable/dropdown-menu";
import { ChevronDownIcon, ClipboardIcon, EyeIcon, MoreIcon, PlusIcon, SearchIcon, TransferIcon, TrashIcon } from "@/components/ui/icons";
import { usePreviewUrls } from "@/hooks/usePreviewUrls";
import { mediaKindLabel } from "@/lib/media-kind";
import { mediaThumbUrls } from "@/lib/media-thumb-urls";
import type { MediaAsset } from "@/types/domain";
import { ReadinessBadge } from "../../assets/components/ReadinessBadge";
import { useLiveAssets } from "../../assets/use-live-assets";
import { LibrarySelectionBar } from "../../content-library/LibraryShell";
import { useConfirmDialog } from "../../content-library/useConfirmDialog";
import { formatDuration, hasUnknownLength } from "../duration";
import { isInTrash, itemStartSeconds, totalItemsDurationSeconds } from "../playlist-editor-state";
import { formatRemoveShort, lastRemoveAtWhenAllSet } from "../remove-on";
import { useRowDrag } from "../use-row-drag";
import { itemRowId } from "../use-unknown-length-focus";
import { inputClasses } from "./form";
import { RemoveOnLine } from "./RemoveOnField";
import type { DraftItem, PlaylistPlayback } from "../types";

/** #33 left pane: the items that are in this Playlist, nothing else. Adding is the drawer. */
export function PlaylistItemsPane({
  items,
  playback,
  assets,
  selectedId,
  nowPlayingId,
  onSelect,
  onMove,
  onRemove,
  onDuplicate,
  onReplace,
  onSeek,
  onAddItem,
}: {
  items: DraftItem[];
  playback: PlaylistPlayback;
  assets: MediaAsset[];
  selectedId: string | null;
  nowPlayingId: string | null;
  /** Rows are addressed by `DraftItem.key` — the same asset may appear more than once. */
  onSelect: (key: string) => void;
  onMove: (from: number, to: number) => void;
  onRemove: (keys: string[]) => void;
  onDuplicate: (key: string) => void;
  onReplace: (key: string) => void;
  onSeek: (seconds: number) => void;
  onAddItem: () => void;
}) {
  const [query, setQuery] = useState("");
  const [checkedKeys, setCheckedKeys] = useState<ReadonlySet<string>>(new Set());
  const { confirm, dialog: confirmDialog } = useConfirmDialog();
  const previews = usePreviewUrls(useMemo(() => [...new Set(items.map((i) => i.mediaAssetId))], [items]));
  const indexByKey = useMemo(() => new Map(items.map((item, index) => [item.key, index])), [items]);
  const used = useMemo(() => assets.filter((a) => items.some((i) => i.mediaAssetId === a.id)), [assets, items]);
  const { assets: liveAssets, transcodes } = useLiveAssets(used);
  const assetById = useMemo(() => Object.fromEntries(liveAssets.map((a) => [a.id, a])), [liveAssets]);
  const startSeconds = useMemo(() => itemStartSeconds(items, assets, playback), [assets, items, playback]);
  const total = formatDuration(totalItemsDurationSeconds(items, assets, playback));
  const lastRemoveAt = lastRemoveAtWhenAllSet(items);
  // The year only shows when it is not this one, so one read of the clock per mount is enough.
  const [now] = useState(() => Date.now());

  const needle = query.trim().toLowerCase();
  const visible = needle
    ? items.filter((i) => (i.title ?? assetById[i.mediaAssetId]?.title ?? "").toLowerCase().includes(needle))
    : items;
  // The drag counts the rows on screen, which a search may have narrowed.
  const { listRef, onPointerDown } = useRowDrag((from, to) => {
    const fromIndex = indexByKey.get(visible[from]?.key);
    const toIndex = indexByKey.get(visible[to]?.key);
    if (fromIndex !== undefined && toIndex !== undefined) onMove(fromIndex, toIndex);
  });

  // Read through `items`: undo or a reload may have dropped a ticked row.
  const checked = items.filter((item) => checkedKeys.has(item.key)).map((item) => item.key);
  const toggle = (key: string) =>
    setCheckedKeys((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  const removeChecked = async () => {
    const confirmed = await confirm({
      title: `นำ ${checked.length} รายการออกจาก Playlist?`,
      description: "ไฟล์ต้นฉบับยังอยู่ใน Media Library และ Playlist อื่นที่ใช้สื่อเดียวกันไม่เปลี่ยน",
      confirmLabel: `นำ ${checked.length} รายการออก`,
      isDestructive: true,
    });
    if (!confirmed) return;
    onRemove(checked);
    setCheckedKeys(new Set());
  };

  return (
    <div className="flex h-[32rem] min-h-0 flex-col rounded-xl border border-border bg-card p-5 shadow-panel xl:h-full">
      <div className="mb-1 flex shrink-0 items-center justify-between">
        <h2 className="text-base font-semibold text-foreground">Playlist Items</h2>
        <button
          type="button"
          onClick={onAddItem}
          aria-label="Add item"
          className="grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <PlusIcon className="h-4 w-4" />
        </button>
      </div>
      <p className={`shrink-0 text-xs text-muted-foreground ${lastRemoveAt ? "mb-2" : "mb-3"}`}>{items.length} items · Total {total}</p>
      {lastRemoveAt && (
        <p
          role="status"
          className="mb-3 shrink-0 rounded-lg bg-warning-muted px-3 py-2 text-xs text-foreground"
        >
          ทุกรายการมีเวลานำออก หลัง {formatRemoveShort(lastRemoveAt, now)} Playlist นี้จะไม่มีอะไรเล่น และ Program ที่เล่นเฉพาะ Playlist นี้จะจบ
        </p>
      )}

      <div className="relative mb-3 shrink-0">
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search playlist items..."
          className={`${inputClasses} pl-9`}
        />
      </div>

      {items.length === 0 ? (
        <p className="flex min-h-0 flex-1 items-center justify-center rounded-xl border border-dashed border-border px-4 text-center text-sm text-muted-foreground">
          ยังไม่มี item — กด Add Item เพื่อเริ่ม
        </p>
      ) : (
        <ul ref={listRef} className="min-h-0 flex-1 overflow-y-auto pr-1">
          {visible.map((item) => {
            const index = indexByKey.get(item.key) ?? 0;
            const asset = assetById[item.mediaAssetId];
            const label = item.title ?? asset?.title ?? item.mediaAssetId;
            const kindLabel = mediaKindLabel({ kind: item.kind ?? asset?.kind, file: asset?.file });
            const seconds = item.durationSeconds ?? asset?.duration_seconds ?? null;
            const isSelected = selectedId === item.key;
            const isUnknownLength = hasUnknownLength(item, asset);
            return (
              <li
                key={item.key}
                id={itemRowId(item.key)}
                onClick={() => onSelect(item.key)}
                onPointerDown={onPointerDown}
                onDragStart={(event) => event.preventDefault()}
                className={`mb-1 flex cursor-grab select-none items-center gap-1.5 rounded-lg p-2 transition-colors data-dragging:relative data-dragging:z-10 data-dragging:cursor-grabbing data-dragging:bg-card data-dragging:shadow-float data-dragging:ring-1 data-dragging:ring-primary/40 ${
                  isSelected ? "bg-accent" : "hover:bg-muted hover:shadow-sm"
                } ${isUnknownLength ? "ring-2 ring-inset ring-error" : ""}`}
              >
                <span data-drag-handle className="w-3 touch-none self-stretch content-center text-xs text-muted-foreground" aria-hidden="true">::</span>
                <Checkbox
                  checked={checkedKeys.has(item.key)}
                  onCheckedChange={() => toggle(item.key)}
                  onClick={(event) => event.stopPropagation()}
                  aria-label={`Select ${label}`}
                />
                <span className="w-4 text-xs text-muted-foreground">{index + 1}</span>
                <MediaThumb
                  {...mediaThumbUrls(previews, item.mediaAssetId, asset)}
                  kind={item.kind ?? asset?.kind}
                  alt={label}
                  className="h-9 w-12"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    {nowPlayingId === item.key && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-success" />}
                    <span className="truncate text-sm font-medium text-foreground">{label}</span>
                    {item.fileDeleted && <Badge variant="neutral" className="shrink-0 px-1.5 py-0 text-2xs">File deleted</Badge>}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {isInTrash(item, assets) ? <span className="text-error">In Trash</span> : kindLabel} · {seconds != null ? formatDuration(seconds) : "—"}
                  </span>
                  {asset && <ReadinessBadge asset={asset} transcode={transcodes[asset.id]} className="mt-0.5 px-1.5 py-0 text-2xs" />}
                  {isUnknownLength && (
                    <span className="block text-xs text-error">
                      {(item.kind ?? asset?.kind) === "image" ? "ยังไม่ได้ใส่ Duration" : "ไม่รู้ความยาวคลิป ใส่ Duration"}
                    </span>
                  )}
                  {item.removeAt && <RemoveOnLine removeAt={item.removeAt} />}
                </span>
                <ItemActions
                  label={label}
                  canMoveUp={index > 0}
                  canMoveDown={index < items.length - 1}
                  onPreview={() => {
                    onSelect(item.key);
                    onSeek(startSeconds[index] ?? 0);
                  }}
                  onReplace={() => onReplace(item.key)}
                  onDuplicate={() => onDuplicate(item.key)}
                  onMoveUp={() => onMove(index, index - 1)}
                  onMoveDown={() => onMove(index, index + 1)}
                  onRemove={() => onRemove([item.key])}
                />
              </li>
            );
          })}
        </ul>
      )}

      {checked.length > 0 && (
        <div className="mt-3 shrink-0 overflow-hidden rounded-lg">
          <LibrarySelectionBar count={checked.length} onClear={() => setCheckedKeys(new Set())}>
            <Button variant="destructive" size="sm" onClick={() => void removeChecked()}>
              <TrashIcon className="h-3.5 w-3.5" /> นำรายการที่เลือกออก
            </Button>
          </LibrarySelectionBar>
        </div>
      )}
      {confirmDialog}

      <button
        type="button"
        onClick={onAddItem}
        className="mt-3 flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-primary/30 py-2 text-sm font-medium text-primary hover:bg-accent"
      >
        <PlusIcon className="h-4 w-4" /> Add Item
      </button>
      {items.length > 1 && (
        <p className="mt-2 shrink-0 text-center text-xs text-muted-foreground">
          Drag items to reorder
        </p>
      )}
    </div>
  );
}

function ItemActions({
  label,
  canMoveUp,
  canMoveDown,
  onPreview,
  onReplace,
  onDuplicate,
  onMoveUp,
  onMoveDown,
  onRemove,
}: {
  label: string;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onPreview: () => void;
  onReplace: () => void;
  onDuplicate: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
}) {
  // QA 2026-10-08 #10: portalled, so the items pane's scroll area cannot clip it. The span keeps
  // clicks — React bubbles them out of the portal — off the row.
  return (
    <span onClick={(event) => event.stopPropagation()}>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Actions for ${label}`}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <MoreIcon className="h-4 w-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-52"
        >
          <DropdownMenuItem onSelect={onPreview}>
            <EyeIcon className="h-4 w-4" /> Preview
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={onReplace}>
            <TransferIcon className="h-4 w-4" /> Replace Media
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={onDuplicate}>
            <ClipboardIcon className="h-4 w-4" /> Duplicate
          </DropdownMenuItem>
          <DropdownMenuItem disabled={!canMoveUp} onSelect={onMoveUp}>
            <ChevronDownIcon className="h-4 w-4 rotate-180" /> Move Up
          </DropdownMenuItem>
          <DropdownMenuItem disabled={!canMoveDown} onSelect={onMoveDown}>
            <ChevronDownIcon className="h-4 w-4" /> Move Down
          </DropdownMenuItem>
          <DropdownMenuItem
            className="text-error focus:text-error"
            onSelect={onRemove}
          >
            <TrashIcon className="h-4 w-4" /> Remove from Playlist
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </span>
  );
}
