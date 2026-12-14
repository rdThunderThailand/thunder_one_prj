// A YouTube live (Web Asset, ADR 0020) stores only YouTube's embed URL,
// `https://www.youtube.com/embed/<id>?…`; Core keeps no thumbnail, so the cover and the
// "Open in YouTube" link are derived from the video id here.
const EMBED_ID = /^https:\/\/www\.youtube\.com\/embed\/([A-Za-z0-9_-]{11})(?:[?#]|$)/;

export function youTubeVideoId(embedUrl?: string | null): string | null {
  return EMBED_ID.exec(embedUrl ?? "")?.[1] ?? null;
}

/** YouTube's own cover; it 404s once a live ends, so callers keep an icon fallback. */
export function youTubeThumbnailUrl(embedUrl?: string | null): string | undefined {
  const id = youTubeVideoId(embedUrl);
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : undefined;
}

export function youTubeWatchUrl(embedUrl?: string | null): string | undefined {
  const id = youTubeVideoId(embedUrl);
  return id ? `https://www.youtube.com/watch?v=${id}` : undefined;
}

/** A YouTube live has no stored file, so pickers show YouTube's cover instead of a signed storage URL. */
export function assetCoverUrl(asset: { kind?: string; url?: string | null } | null | undefined, storedUrl?: string): string | undefined {
  return asset?.kind === "web" ? youTubeThumbnailUrl(asset.url) : storedUrl;
}
