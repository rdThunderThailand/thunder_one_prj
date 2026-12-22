"use client";

import { Badge } from "@/components/ui/Badge";
import { MediaThumb } from "@/components/ui/MediaThumb";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tag } from "@/components/ui/Tag";
import { CalendarIcon, ClockIcon, GridIcon, UsersIcon } from "@/components/ui/icons";
import type { usePreviewUrls } from "@/hooks/usePreviewUrls";
import { useAppLocale } from "@/lib/use-app-locale";
import type { PlaylistDetail, PlaylistListItem } from "@/types/domain";
import { formatDuration } from "../../playlists/duration";
import { decodeMetadata } from "../../playlists/metadata";
import { playlistDisplayStatus, playlistInUseLabel, statusBadge } from "../../playlists/status-display";
import { trFor } from "../delivery-copy";
import { pickerCopy } from "../picker-copy";
import { PickerDetailPanel, type PickerDetailField } from "./PickerPanels";

export const coverId = (playlist: PlaylistListItem) => playlist.cover_asset_id ?? decodeMetadata(playlist.metadata).info.coverAssetId;

export function PlaylistDetailPanel({ playlist, detail, previews, expanded, onToggle }: { playlist: PlaylistListItem; detail: PlaylistDetail | null; previews: ReturnType<typeof usePreviewUrls>; expanded: boolean; onToggle: () => void }) {
  const locale = useAppLocale();
  const copy = pickerCopy(locale);
  const text = copy.playlist;
  const badge = statusBadge(playlistDisplayStatus(playlist));
  const inUse = playlistInUseLabel(playlist, trFor(locale));
  const metadata = decodeMetadata(detail?.metadata ?? playlist.metadata);
  const fields: PickerDetailField[] = [
    { icon: <ClockIcon />, label: text.duration, value: formatDuration(playlist.total_duration_seconds ?? 0) },
    { icon: <GridIcon />, label: text.itemsLabel, value: text.items(playlist.item_count) },
    { icon: <UsersIcon />, label: copy.createdBy, value: detail?.created_by?.display_name ?? playlist.created_by?.display_name ?? "—" },
    { icon: <CalendarIcon />, label: copy.created, value: copy.dateTime(playlist.created_at) },
    { icon: <ClockIcon />, label: copy.updated, value: copy.dateTime(playlist.updated_at) },
  ];
  const preview = (
    <div className="relative overflow-hidden rounded-lg">
      <PlaylistCover playlist={playlist} previews={previews} className="aspect-video w-full" />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-t1-black/75 to-transparent px-3 pb-2 pt-8 text-t1-white">
        <p className="truncate text-sm font-semibold">{playlist.name}</p>
        <div className="mt-1 flex items-center justify-between">
          <span className="flex items-center gap-1">
            <Badge color={badge.color} variant="pill">{badge.label}</Badge>
            {inUse && <Tag>{inUse}</Tag>}
          </span>
          <span className="text-xs font-medium">{formatDuration(playlist.total_duration_seconds ?? 0)}</span>
        </div>
      </div>
    </div>
  );

  return (
    <PickerDetailPanel
      preview={preview}
      fields={fields}
      tags={playlist.tags ?? []}
      description={metadata.info.description ?? "—"}
      detailLabel={text.seeItems(playlist.item_count)}
      expanded={expanded}
      onToggle={onToggle}
    >
      {detail ? (
        <ul className="mt-2 space-y-1 rounded-lg bg-muted p-3">
          {detail.items.map((item) => (
            <li key={`${item.media_asset_id}-${item.position}`} className="truncate text-xs text-muted-foreground">
              {item.position + 1}. {item.title ?? item.media_asset_id.slice(0, 8)}
            </li>
          ))}
        </ul>
      ) : (
        <Skeleton className="mt-2 h-20 w-full" />
      )}
    </PickerDetailPanel>
  );
}

type CardProps = { playlist: PlaylistListItem; selected: boolean; previews: ReturnType<typeof usePreviewUrls>; onSelect: () => void };

function PlaylistCover({ playlist, previews, className }: Pick<CardProps, "playlist" | "previews"> & { className: string }) {
  const cover = coverId(playlist);
  return <MediaThumb url={cover ? previews.urls[cover] : undefined} thumbnailUrl={cover ? previews.thumbnailUrls[cover] : undefined} alt={playlist.name} className={className} />;
}

export function PlaylistGridCard({ playlist, selected, previews, onSelect }: CardProps) {
  const locale = useAppLocale();
  const copy = pickerCopy(locale);
  const badge = statusBadge(playlistDisplayStatus(playlist));
  const inUse = playlistInUseLabel(playlist, trFor(locale));
  return (
    <button type="button" onClick={onSelect} className={`overflow-hidden rounded-xl border text-left ${selected ? "border-primary ring-2 ring-primary" : "border-border"}`}>
      <PlaylistCover playlist={playlist} previews={previews} className="aspect-video w-full rounded-none" />
      <div className="space-y-1 p-2">
        <p className="truncate text-xs font-semibold text-foreground">{playlist.name}</p>
        <p className="text-2xs text-muted-foreground">{copy.playlist.items(playlist.item_count)} · {formatDuration(playlist.total_duration_seconds ?? 0)}</p>
        <div className="flex flex-wrap items-center gap-1">
          <Badge color={badge.color} variant="pill">{badge.label}</Badge>
          {inUse && <Tag>{inUse}</Tag>}
        </div>
      </div>
    </button>
  );
}

export function PlaylistRow({ playlist, selected, previews, onSelect }: CardProps) {
  const locale = useAppLocale();
  const copy = pickerCopy(locale);
  const badge = statusBadge(playlistDisplayStatus(playlist));
  const inUse = playlistInUseLabel(playlist, trFor(locale));
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`grid w-full grid-cols-[1.5rem_5rem_minmax(0,1fr)_7rem] items-center gap-3 rounded-xl border p-2 text-left transition-colors ${selected ? "border-primary bg-accent ring-1 ring-primary/30" : "border-border hover:border-border hover:bg-muted"}`}
    >
      <span className={`grid h-5 w-5 place-items-center rounded-full border text-2xs ${selected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>
        {selected ? "✓" : ""}
      </span>
      <PlaylistCover playlist={playlist} previews={previews} className="aspect-video h-12 w-20 rounded-lg" />
      <span className="min-w-0">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-semibold text-foreground">{playlist.name}</span>
          {playlist.tags?.[0] && <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-2xs font-medium text-primary">{playlist.tags[0].name}</span>}
        </span>
        <span className="mt-1 flex flex-wrap gap-x-3 text-ui text-muted-foreground">
          <span>{formatDuration(playlist.total_duration_seconds ?? 0)}</span>
          <span>{copy.playlist.items(playlist.item_count)}</span>
          <span>{copy.updatedOn(playlist.updated_at ?? playlist.created_at)}</span>
        </span>
      </span>
      <span className="text-right">
        <Badge color={badge.color} variant="pill">{badge.label}</Badge>
        {inUse && <Tag className="ml-1">{inUse}</Tag>}
        <span className="mt-1 block truncate text-2xs text-muted-foreground">{playlist.created_by?.display_name ?? "—"}</span>
      </span>
    </button>
  );
}
