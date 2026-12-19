// Last-resort media-type detection for callers that hold a preview URL but no MediaAsset.
//
// Playlist covers are the case this exists for: the list RPC returns only a
// `cover_asset_id` (falling back to the first item's asset), and the preview-URL endpoint
// answers with a bare `id -> signed URL` map, so nothing on the page carries `kind` or
// `mime_type`. Handing a video URL to next/image makes the optimizer 500 trying to decode
// it, so the type has to come from somewhere — here, the file extension.
//
// Note the folder is not a discriminator: every asset, image or video, is stored under a
// `videos/` prefix (`videos/<uuid>.png` is a real image row). Only the extension separates
// them, and signed URLs carry a `?token=` suffix that must not be matched into it.
//
// ponytail: extension sniffing — prefer a real `kind` whenever the caller has the asset
// (see PlaylistSummary, which does). If the accepted upload formats grow beyond these,
// return `kind` from the preview-URL endpoint instead of extending this list.
const VIDEO_EXTENSION = /\.(mp4|mov|webm|m4v)(?:$|[?#])/i;

export function isVideoUrl(url: string): boolean {
  return VIDEO_EXTENSION.test(url);
}

/** The three kinds an Asset can be (ADR 0020 adds `web`, labelled "YouTube live"). */
export type MediaKind = "image" | "video" | "web";

export const MEDIA_KIND_LABEL: Record<MediaKind, string> = { image: "Image", video: "Video", web: "YouTube live" };

/** Explicit `kind` wins; an older row without one is a video only when its mime type says so. */
export function mediaKindOf(asset: { kind?: MediaKind; file?: { mime_type?: string } | null }): MediaKind {
  if (asset.kind) return asset.kind;
  return asset.file?.mime_type?.startsWith("video/") ? "video" : "image";
}

/** The label for a file the caller may know nothing about (in Trash, or still loading): "—", never a guessed "Image". */
export function mediaKindLabel(asset: Parameters<typeof mediaKindOf>[0] | undefined): string {
  return asset?.kind || asset?.file?.mime_type ? MEDIA_KIND_LABEL[mediaKindOf(asset)] : "—";
}

/** ADR 0020 §6: how long a YouTube live plays next to other items unless its Asset says otherwise. */
export const WEB_DEFAULT_SECONDS = 3600;

/** The duration an item starts with in a Program, Playlist or Zone: a video plays to its end
 *  (null), a YouTube live keeps its Asset's default, an image gets the editor's still duration. */
export function startDurationSeconds(
  asset: { kind?: MediaKind; file?: { mime_type?: string } | null; duration_seconds?: number | null },
  imageSeconds: number,
): number | null {
  const kind = mediaKindOf(asset);
  if (kind === "video") return null;
  return kind === "web" ? (asset.duration_seconds ?? WEB_DEFAULT_SECONDS) : imageSeconds;
}
