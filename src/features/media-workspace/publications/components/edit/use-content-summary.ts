"use client";

import { useEffect, useState } from "react";
import { fetchMediaAsset, fetchPlaylists } from "@/lib/api/media-api";
import type { MediaAsset } from "@/types/domain";
import { decodeMetadata, fetchPlaylist, resolveCoverAssetId } from "@/features/media-workspace/playlists";
import { fetchComposition } from "@/features/media-workspace/compositions/services/compositions-api";
import { fetchLayout } from "@/features/media-workspace/layouts/services/layouts-api";
import type { ContentStill } from "@/features/media-workspace/compositions/content-preview";
import type { CompositionZone } from "@/features/media-workspace/compositions/types";
import type { ProgramContent } from "../../program-edit";
import { zonesByCoverOrder } from "./cover-zones";

export type SummaryZone = { id: string; name: string; x: number; y: number; width: number; height: number };
type Tag = { id: string; name: string };
type LayoutCover = { zoneId: string; assetId: string; asset: MediaAsset | null; mediaFit: ContentStill["mediaFit"] };

/** What frame 03 shows about the bound content, beside Program Details and in the Content Source card. */
export type ContentSummary =
  | { kind: "asset"; assetId: string | undefined; asset: MediaAsset | null; itemCount: number | null; durationSeconds: number | null; tags: Tag[] }
  | { kind: "layout"; zones: SummaryZone[]; cover: LayoutCover | null; aspectRatio: string; resolution: string | null; tags: Tag[] };

type Source = { compositionId: string | null; playlistId: string | null; firstAssetId: string | undefined };

/** The picture needs the asset itself: a YouTube live has no file to sign, only its own url. */
async function loadAsset(assetId: string | undefined): Promise<{ assetId: string | undefined; asset: MediaAsset | null }> {
  return { assetId, asset: assetId ? await fetchMediaAsset(assetId).catch(() => null) : null };
}

async function loadLayoutCover(zones: CompositionZone[]): Promise<LayoutCover | null> {
  for (const zone of zonesByCoverOrder(zones)) {
    const playlist = await fetchPlaylist(zone.playlist_id);
    if (playlist.items.length === 0) continue;
    const { assetId, asset } = await loadAsset(resolveCoverAssetId(decodeMetadata(playlist.metadata).info.coverAssetId, playlist.items));
    return assetId ? { zoneId: zone.layout_zone_id, assetId, asset, mediaFit: zone.playback?.media_fit } : null;
  }
  return null;
}

async function load(source: Source): Promise<ContentSummary> {
  if (source.compositionId) {
    const composition = await fetchComposition(source.compositionId);
    const [layout, cover] = await Promise.all([
      fetchLayout(composition.layout_id),
      // The zone plan still shows when the cover cannot be read.
      loadLayoutCover(composition.zones).catch(() => null),
    ]);
    return {
      kind: "layout",
      zones: composition.zones.map((z) => ({ id: z.layout_zone_id, name: z.name, x: z.x, y: z.y, width: z.width, height: z.height })),
      cover,
      aspectRatio: layout.aspect_ratio,
      resolution: layout.reference_resolution ?? null,
      tags: composition.tags ?? [],
    };
  }
  if (source.playlistId) {
    // The Playlist detail has no tags or totals; the list row carries them (same as the Playlists page).
    const row = (await fetchPlaylists(true)).find((p) => p.id === source.playlistId);
    if (row) {
      return {
        kind: "asset",
        ...(await loadAsset(row.cover_asset_id ?? decodeMetadata(row.metadata).info.coverAssetId)),
        itemCount: row.item_count,
        durationSeconds: row.total_duration_seconds ?? null,
        tags: row.tags ?? [],
      };
    }
    const playlist = await fetchPlaylist(source.playlistId);
    return {
      kind: "asset",
      ...(await loadAsset(resolveCoverAssetId(decodeMetadata(playlist.metadata).info.coverAssetId, playlist.items))),
      itemCount: playlist.items.length,
      durationSeconds: null,
      tags: [],
    };
  }
  return { kind: "asset", ...(await loadAsset(source.firstAssetId)), itemCount: null, durationSeconds: null, tags: [] };
}

// Only fetches in flight are shared (the thumbnail and the Content Source card mount together): a kept result
// showed the old item count after the Playlist was edited and published.
const inFlight = new Map<string, Promise<ContentSummary | null>>();

/** Pass `version` to read the content again when it changes, e.g. the last publish time. */
export function useContentSummary(content: ProgramContent, version = ""): { key: string; summary: ContentSummary | null } {
  const compositionId = content.type === "composition" ? content.compositionId : null;
  const playlistId = content.type === "composition" ? null : content.playlistId;
  const firstAssetId = content.items[0]?.media_asset_id;
  const key = compositionId ?? playlistId ?? firstAssetId ?? "";
  const [loaded, setLoaded] = useState<{ key: string; summary: ContentSummary | null } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const fetchKey = `${key}|${version}`;
    const request =
      inFlight.get(fetchKey) ??
      load({ compositionId, playlistId, firstAssetId })
        .catch(() => null)
        .finally(() => inFlight.delete(fetchKey));
    inFlight.set(fetchKey, request);
    request.then((summary) => !cancelled && setLoaded({ key, summary }));
    return () => {
      cancelled = true;
    };
  }, [key, version, compositionId, playlistId, firstAssetId]);

  return { key, summary: loaded?.key === key ? loaded.summary : null };
}
