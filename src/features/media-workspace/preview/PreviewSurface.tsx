"use client";

import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import { isVideoUrl } from "@/lib/media-kind";
import { youTubeThumbnailUrl } from "@/lib/youtube";
import type { MediaAsset } from "@/types/domain";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../publications/delivery-copy";
import type { PlaybackPreviewItem } from "./preview-clock";

const FIT_CLASS: Record<string, string> = { fit: "object-contain", fill: "object-cover", stretch: "object-fill" };

export function PreviewSurface({
  item,
  asset,
  url,
  posterUrl,
  playing,
  speed,
  muted,
  offsetSeconds,
  loadState,
  defaultMediaFit,
  zoneMediaFit,
  style,
}: {
  item: PlaybackPreviewItem | null;
  asset: MediaAsset | undefined;
  url: string | undefined;
  posterUrl?: string;
  playing: boolean;
  speed: number;
  muted: boolean;
  offsetSeconds: number;
  loadState: "idle" | "loading" | "ready" | "error";
  /** Playlist-level fallback (ADR 0062 §6): item override → this → "fit". */
  defaultMediaFit?: string | null;
  /** ADR 0064 §1: the Composition Zone's own `media_fit`, when set. Wins outright over both
   *  `item.mediaFit` and `defaultMediaFit` — unset (flat Playlist preview) leaves the existing
   *  item → Playlist → "fit" chain untouched. */
  zoneMediaFit?: string | null;
  style?: CSSProperties;
}) {
  const tr = trFor(useAppLocale());
  const fitClass = FIT_CLASS[zoneMediaFit ?? item?.mediaFit ?? defaultMediaFit ?? "fit"] ?? FIT_CLASS.fit;
  // The element's own background fills whatever `fit` leaves uncovered, over the Zone's Layout colour.
  const mediaStyle = item?.backgroundColor ? { ...style, backgroundColor: item.backgroundColor } : style;

  if (!item) return <Placeholder label={tr("Zone นี้ยังไม่มีสื่อ", "Unbound Zone")} style={style} />;
  if (!asset) return <Placeholder label={item.label ?? tr("ไม่พบสื่อ", "Missing asset")} style={style} />;
  // A YouTube live has no stored file, so it never gets a signed `url`; it plays its own embed URL.
  if (asset.kind === "web") return <PreviewWeb key={item.mediaAssetId} asset={asset} playing={playing} style={style} />;
  if (!url) return <Placeholder label={loadState === "loading" ? tr("กำลังโหลด preview…", "Loading preview…") : tr("ดูตัวอย่างไม่ได้", "Preview unavailable")} style={style} />;

  const isVideo = asset.kind === "video" || asset.file?.mime_type?.startsWith("video/") || isVideoUrl(url);
  if (isVideo) {
    return (
      <PreviewVideo
        key={item.mediaAssetId}
        src={url}
        posterUrl={posterUrl}
        playing={playing}
        speed={speed}
        muted={muted}
        offsetSeconds={offsetSeconds}
        fitClass={fitClass}
        style={mediaStyle}
      />
    );
  }
  // Blob/signed preview URLs are runtime media surfaces, not optimized page imagery.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={asset.title ?? asset.file?.original_filename ?? item.label ?? "Preview asset"}
      className={`h-full w-full ${fitClass}`}
      style={mediaStyle}
    />
  );
}

function PreviewVideo({
  src,
  posterUrl,
  playing,
  speed,
  muted,
  offsetSeconds,
  fitClass,
  style,
}: {
  src: string;
  posterUrl?: string;
  playing: boolean;
  speed: number;
  muted: boolean;
  offsetSeconds: number;
  fitClass: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.playbackRate = speed;
    if (playing) void video.play().catch(() => undefined);
    else video.pause();
  }, [playing, speed, src]);
  useEffect(() => {
    const video = ref.current;
    const previewOffset = !playing && offsetSeconds === 0 ? 0.1 : offsetSeconds;
    if (video && (!playing || Math.abs(video.currentTime - previewOffset) > 0.35)) video.currentTime = previewOffset;
  }, [offsetSeconds, playing, src]);
  return <video ref={ref} src={posterUrl ? src : `${src}#t=0.1`} poster={posterUrl} muted={muted} playsInline preload="metadata" className={`h-full w-full ${fitClass}`} style={style} />;
}

/** Plays the embed while the preview plays (muted by its URL, ADR 0020) and shows YouTube's cover
 *  when paused, so scrubbing does not reload the player. `fit` does not apply: the page fills the Zone. */
function PreviewWeb({ asset, playing, style }: { asset: MediaAsset; playing: boolean; style?: CSSProperties }) {
  const label = asset.title ?? "YouTube live";
  if (playing && asset.url) {
    return (
      <iframe
        src={asset.url}
        title={label}
        allow="autoplay; encrypted-media; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        className="pointer-events-none h-full w-full border-0"
        style={style}
      />
    );
  }
  const cover = youTubeThumbnailUrl(asset.url);
  if (!cover) return <Placeholder label={label} style={style} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={cover} alt={label} className="h-full w-full object-cover" style={style} />;
}

function Placeholder({ label, style }: { label: string; style?: CSSProperties }) {
  return (
    <div className="flex h-full w-full items-center justify-center bg-foreground p-3 text-center text-xs text-warning" style={style}>
      {label}
    </div>
  );
}
