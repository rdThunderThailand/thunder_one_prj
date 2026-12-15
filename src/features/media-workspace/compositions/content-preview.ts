import { assetCoverUrl } from "../../../lib/youtube.ts";
import type { PlaylistItem } from "@/types/domain";

/** The still a Zone or a Playlist row draws; `url` is absent only for a YouTube live with no cover. */
export type ContentStill = {
  url?: string;
  thumbnailUrl?: string;
  kind?: string;
  mimeType?: string;
  mediaFit?: "fit" | "fill" | "stretch";
};

type StillAsset = { kind?: string; url?: string | null; file?: { mime_type?: string } | null };

/** A YouTube live has no stored file to sign, so its still comes from the asset itself, and it
 *  ignores the Zone's `media_fit` as the live does (ADR 0020: the page fills the Zone). */
export function contentStill(
  asset: StillAsset | undefined,
  storedUrl?: string,
  thumbnailUrl?: string,
  mediaFit?: ContentStill["mediaFit"],
): ContentStill | undefined {
  const isWeb = asset?.kind === "web";
  const url = assetCoverUrl(asset, storedUrl);
  if (!url && !isWeb) return undefined;
  return { url, thumbnailUrl, kind: asset?.kind, mimeType: asset?.file?.mime_type, mediaFit: isWeb ? "fill" : mediaFit };
}

export function firstPlaylistAssetId(
  items: Pick<PlaylistItem, "media_asset_id" | "position">[],
): string | undefined {
  return items.reduce<Pick<PlaylistItem, "media_asset_id" | "position"> | undefined>(
    (first, item) => (!first || item.position < first.position ? item : first),
    undefined,
  )?.media_asset_id;
}
