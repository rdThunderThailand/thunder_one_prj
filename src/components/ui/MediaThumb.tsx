"use client";

import { useState } from "react";
import Image from "next/image";
import { isVideoUrl } from "@/lib/media-kind";
import { LazyVideo } from "./LazyVideo";
import { YouTubeLiveIcon } from "./icons";

type MediaThumbProps = {
  url?: string;
  thumbnailUrl?: string;
  kind?: string;
  mimeType?: string;
  alt: string;
  className?: string;
  /** ADR 0064: a Composition Zone's own `media_fit` (`fit` = contain, `fill` = crop, `stretch` =
   *  distort) — same vocabulary as `PreviewSurface`'s `FIT_CLASS`. Defaults to `fill`, matching
   *  every other caller's existing `object-cover` crop. */
  fit?: "fit" | "fill" | "stretch";
};

const FIT_CLASS: Record<NonNullable<MediaThumbProps["fit"]>, string> = {
  fit: "object-contain",
  fill: "object-cover",
  stretch: "object-fill",
};

export function MediaThumb({ url: storedUrl, thumbnailUrl, kind, mimeType, alt, className, fit = "fill" }: MediaThumbProps) {
  // A YouTube live has a cover but no stored file, so Core signs only its thumbnail.
  const url = storedUrl ?? thumbnailUrl;
  const box = className ?? "h-14 w-14";
  const base = `shrink-0 overflow-hidden rounded bg-muted ${box}`;
  const fitClass = FIT_CLASS[fit];
  // Callers that know the asset pass kind/mimeType. Playlist covers know only a
  // cover_asset_id, so for them the URL's extension is the only signal available — without
  // it a video cover reaches next/image and the optimizer 500s on the undecodable bytes.
  const isVideo =
    kind === "video" ||
    (!kind && mimeType?.startsWith("video/")) ||
    (!kind && !mimeType && !!url && isVideoUrl(url));

  // Track which image failed so a dead thumbnail URL falls through to the no-URL placeholder
  // below, and a pane that then shows another asset in the same slot tries that one.
  const [failedUrl, setFailedUrl] = useState<string>();
  const imageUrl = isVideo && thumbnailUrl ? thumbnailUrl : url;

  if (!url || failedUrl === imageUrl) {
    // A YouTube live's cover 404s once the live ends; its icon says more than the word "web".
    if (kind === "web") {
      return (
        <div className={`${base} flex items-center justify-center text-muted-foreground`}>
          <YouTubeLiveIcon className="h-6 w-6" />
        </div>
      );
    }
    return (
      <div className={`${base} flex items-center justify-center text-2xs font-medium uppercase text-t1-gray-400`}>
        {kind ?? "file"}
      </div>
    );
  }
  // A captured poster (ADR 0016) skips the video decode entirely. Videos uploaded before
  // capture existed have no thumbnail_storage_key yet, so they fall back to LazyVideo.
  if (isVideo && thumbnailUrl) {
    return (
      <div className={`${base} relative`}>
        <Image
          src={thumbnailUrl}
          alt={alt}
          fill
          sizes="128px"
          className={fitClass}
          onError={() => setFailedUrl(imageUrl)}
        />
      </div>
    );
  }
  if (isVideo) {
    return <LazyVideo src={url} className={`${base} ${fitClass}`} />;
  }
  // url present and not detected as video: an image, or an unrecognised extension (default to
  // image — a broken image degrades gracefully, where next/image on a video does not).
  return (
    <div className={`${base} relative`}>
      <Image
        src={url}
        alt={alt}
        fill
        sizes="128px"
        className={fitClass}
        onError={() => setFailedUrl(imageUrl)}
      />
    </div>
  );
}
