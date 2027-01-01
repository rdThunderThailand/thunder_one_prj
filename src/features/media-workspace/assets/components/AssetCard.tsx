"use client";

import { useState } from "react";
import Link from "next/link";
import {
  FileIcon as File,
  VideoIcon as FileVideo,
  FolderMoveIcon as FolderInput,
  ImageIcon,
  MoreIcon as MoreHorizontal,
  PlayIcon as Play,
  TrashIcon as Trash2,
  UndoIcon as Undo2,
  YouTubeLiveIcon,
} from "@/components/ui/icons";
import { MediaThumb } from "@/components/ui/MediaThumb";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/lovable/checkbox";
import { Badge } from "@/components/ui/Badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/lovable/dropdown-menu";
import { toast } from "sonner";
import { classifyApiError } from "@/lib/api/api-error";
import { moveMediaAsset, restoreMediaAsset, trashMediaAsset } from "@/lib/api/media-api";
import { cn } from "@/lib/utils";
import { youTubeThumbnailUrl } from "@/lib/youtube";
import { useAppLocale } from "@/lib/use-app-locale";
import { ReadinessBadge } from "@/features/media-workspace/assets/components/ReadinessBadge";
import { playbackReadiness, readinessBadge } from "@/features/media-workspace/assets/upload/playback-readiness";
import { formatBytes as formatFileSize } from "@/features/media-workspace/playlists/totals";
import { DeleteAssetsDialog, TrashAssetsDialog } from "./AssetUsageDialogs";
import type { ContentFolder, MediaAsset, TranscodeStatus } from "@/types/domain";

export function formatBytes(bytes?: number) {
  if (!bytes) return "—";
  return formatFileSize(bytes);
}

export function formatResolution(asset: MediaAsset) {
  return asset.width && asset.height ? `${asset.width}×${asset.height}` : "—";
}

export function formatFormat(asset: MediaAsset) {
  const ext = asset.file?.original_filename?.split(".").pop();
  return (ext && ext.length <= 4 ? ext : asset.file?.mime_type?.split("/")[1] ?? asset.kind ?? "file").toUpperCase();
}

export function formatDuration(seconds?: number | null) {
  if (!seconds) return null;
  const total = Math.round(seconds);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

const formatDate = (value?: string) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(date);
};

export const assetLabel = (asset: MediaAsset) => asset.title ?? asset.file?.original_filename ?? "Untitled asset";

/** Lovable `MediaMenu`, limited to the actions this repo actually has. */
export function AssetMenu({ asset, trash, folders, onRefresh, onTrash, onDelete }: {
  asset: MediaAsset;
  trash: boolean;
  folders: ContentFolder[];
  onRefresh: () => void;
  onTrash: () => void;
  onDelete: () => void;
}) {
  const label = assetLabel(asset);
  const move = async (folderId: string | null) => { await moveMediaAsset(asset.id, folderId); onRefresh(); };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Actions for ${label}`} onClick={(event) => event.stopPropagation()}>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem asChild>
          <Link href={`/media-workspace/assets/${asset.id}`}><File />View Details</Link>
        </DropdownMenuItem>
        {trash ? (
          <>
            <DropdownMenuItem onSelect={async () => { await restoreMediaAsset(asset.id); onRefresh(); }}><Undo2 />Recover</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={onDelete}>
              <Trash2 />Permanent delete
            </DropdownMenuItem>
          </>
        ) : (
          <>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger><FolderInput />Move to Folder</DropdownMenuSubTrigger>
              <DropdownMenuPortal>
                <DropdownMenuSubContent className="max-h-64 w-44 overflow-y-auto">
                  <DropdownMenuItem disabled={!asset.folder_id} onSelect={() => void move(null)}>Uncategorized</DropdownMenuItem>
                  {folders.map((folder) => (
                    <DropdownMenuItem key={folder.id} disabled={asset.folder_id === folder.id} onSelect={() => void move(folder.id)}>{folder.name}</DropdownMenuItem>
                  ))}
                </DropdownMenuSubContent>
              </DropdownMenuPortal>
            </DropdownMenuSub>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={onTrash}>
              <Trash2 />Move to Trash
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Lovable `Preview`: 16:9 thumb; videos get the play badge + duration. */
export function AssetPreview({ asset, previewUrl, thumbnailUrl }: { asset: MediaAsset; previewUrl?: string; thumbnailUrl?: string }) {
  const duration = formatDuration(asset.duration_seconds);
  return (
    <div className="relative aspect-video overflow-hidden bg-muted">
      <MediaThumb url={asset.kind === "web" ? youTubeThumbnailUrl(asset.url) : previewUrl} thumbnailUrl={thumbnailUrl} kind={asset.kind} mimeType={asset.file?.mime_type} alt={assetLabel(asset)} className="h-full w-full rounded-none" />
      {asset.kind === "video" && (
        <>
          <span className="pointer-events-none absolute inset-0 grid place-items-center">
            <i className="grid h-9 w-9 place-items-center rounded-full bg-overlay text-primary-foreground"><Play className="ml-0.5 h-4 w-4 fill-current" /></i>
          </span>
          {duration && <span className="absolute bottom-2 right-2 rounded bg-overlay px-1.5 py-0.5 text-3xs text-primary-foreground">{duration}</span>}
        </>
      )}
    </div>
  );
}

export function AssetCard({ asset, transcode, trash, folders, hasHistory = false, onRefresh, previewUrl, thumbnailUrl, selected, onSelect, view }: {
  asset: MediaAsset;
  /** Conversion progress for the badge, while the Asset is converting. */
  transcode?: TranscodeStatus;
  trash: boolean;
  folders: ContentFolder[];
  /** Trash only: the Asset has aired, so Permanent delete would be refused. */
  hasHistory?: boolean;
  onRefresh: () => void;
  // Signed once for the whole page by the list that owns these cards (ADR 0067).
  previewUrl?: string;
  thumbnailUrl?: string;
  selected: boolean;
  onSelect: (checked: boolean) => void;
  view: "grid" | "list";
}) {
  const label = assetLabel(asset);
  const href = `/media-workspace/assets/${asset.id}`;
  const badge = readinessBadge(playbackReadiness(asset), useAppLocale(), transcode);
  const [confirm, setConfirm] = useState<"trash" | "delete" | null>(null);
  const items = [{ id: asset.id, label }];
  const moveToTrash = async () => {
    try {
      await trashMediaAsset(asset.id);
      onRefresh();
    } catch (reason) {
      toast.error(classifyApiError(reason, "Unable to move media to Trash").message);
    }
  };
  return (
    <article
      className={cn(
        "group relative overflow-hidden rounded-lg border border-border bg-card shadow-panel transition-[box-shadow,border-color] hover:border-foreground/20 hover:shadow-float",
        selected && "border-primary ring-1 ring-primary",
        view === "list" && "grid grid-cols-[150px_minmax(0,1fr)]",
      )}
    >
      <div className="absolute left-2 top-2 z-10 opacity-0 transition-opacity group-hover:opacity-100 data-[selected=true]:opacity-100" data-selected={selected}>
        <Checkbox checked={selected} onCheckedChange={(value) => onSelect(value === true)} aria-label={`Select ${label}`} className="bg-card" />
      </div>
      <Link href={href} aria-label={badge ? `View ${label}, ${badge}` : `View ${label}`} className="relative block">
        <AssetPreview asset={asset} previewUrl={previewUrl} thumbnailUrl={thumbnailUrl} />
        <ReadinessBadge asset={asset} transcode={transcode} className="absolute right-2 top-1.5 py-0" />
      </Link>
      <div className="flex items-start gap-2 p-2.5">
        <span className="mt-0.5 text-primary">{asset.kind === "web" ? <YouTubeLiveIcon className="h-3.5 w-3.5" /> : asset.kind === "video" ? <FileVideo className="h-3.5 w-3.5" /> : <ImageIcon className="h-3.5 w-3.5" />}</span>
        <div className="min-w-0 flex-1">
          <Link href={href} className="block truncate text-2xs font-semibold hover:text-primary">{label}</Link>
          <p className="mt-1 truncate text-3xs text-muted-foreground">
            {asset.kind === "web" ? "YouTube live" : `${formatFormat(asset)} · ${formatBytes(asset.file?.file_size_bytes)}`} · {formatDate(asset.created_at)}
          </p>
        </div>
        <AssetMenu asset={asset} trash={trash} folders={folders} onRefresh={onRefresh} onTrash={() => setConfirm("trash")} onDelete={() => setConfirm("delete")} />
      </div>
      {trash && (
        <div className="flex gap-2 border-t border-border p-2.5">
          <Button variant="outline" size="sm" className="h-7 flex-1 text-2xs" onClick={async () => { await restoreMediaAsset(asset.id); onRefresh(); }}>
            <Undo2 className="h-3 w-3" />
            Recover
          </Button>
          <Button variant="outline" size="sm" className="h-7 flex-1 text-2xs text-destructive" onClick={() => setConfirm("delete")}>
            <Trash2 className="h-3 w-3" />
            Delete
          </Button>
        </div>
      )}
      {trash && hasHistory && (
        <div className="border-t border-border px-2.5 py-1.5">
          <Badge variant="neutral" className="px-1.5 py-0 text-3xs">Has broadcast history</Badge>
        </div>
      )}
      <TrashAssetsDialog items={items} open={confirm === "trash"} onOpenChange={(open) => { if (!open) setConfirm(null); }} onConfirm={() => void moveToTrash()} />
      <DeleteAssetsDialog items={items} open={confirm === "delete"} onOpenChange={(open) => { if (!open) setConfirm(null); }} onDone={onRefresh} />
    </article>
  );
}
