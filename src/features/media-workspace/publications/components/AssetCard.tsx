"use client";

import Image from "next/image";
import { CheckIcon, ListIcon, PlayIcon } from "@/components/ui/icons";
import { LazyVideo } from "@/components/ui/LazyVideo";
import { isVideoUrl } from "@/lib/media-kind";
import { trFor } from "../delivery-copy";
import type { MediaAsset } from "../types";
import { ReadinessBadge } from "@/features/media-workspace/assets/components/ReadinessBadge";
import { isRefusal, playbackReadiness, readinessMessage } from "@/features/media-workspace/assets/upload/playback-readiness";
import { useAppLocale } from "@/lib/use-app-locale";
import type { PlaylistListItem } from "@/features/media-workspace/playlists";
import type { TranscodeStatus } from "@/types/domain";

type AssetCardBaseProps = {
  previewUrl?: string;
  thumbnailUrl?: string;
  selected: boolean;
  onSelect: () => void;
  disabled?: boolean;
  aspect?: "square" | "video";
};

type AssetCardProps =
  | (AssetCardBaseProps & { kind: "asset"; asset: MediaAsset; transcode?: TranscodeStatus })
  | (AssetCardBaseProps & { kind: "playlist"; playlist: PlaylistListItem });

export function AssetCard(props: AssetCardProps) {
  const locale = useAppLocale();
  const tr = trFor(locale);
  const { previewUrl, thumbnailUrl, selected, onSelect, disabled, aspect = "square" } = props;

  if (props.kind === "playlist") {
    const { playlist } = props;
    return (
      <button
        type="button"
        onClick={onSelect}
        disabled={disabled}
        title={disabled ? tr("ประเภทเนื้อหานี้ไม่ตรงกับประเภทของ Program นี้", "This content does not match the type of this Program") : undefined}
        className={`group relative flex flex-col overflow-hidden rounded-xl border text-left transition-colors ${
          selected
            ? "border-primary ring-2 ring-primary"
            : "border-border hover:border-border"
        } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
      >
        <div className={`relative w-full overflow-hidden bg-muted flex items-center justify-center ${aspect === "video" ? "aspect-video" : "aspect-square"}`}>
          {thumbnailUrl ? (
            // Captured poster (ADR 0016) — skips the video decode entirely.
            <Image
              src={thumbnailUrl}
              alt={playlist.name}
              fill
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
              className="object-cover object-center"
            />
          ) : previewUrl ? (
            // A playlist's cover falls back to its first item, which is often a video, and
            // nothing here carries the asset's kind — so the extension decides, exactly as
            // in MediaThumb. #t=0.1 makes the browser paint the first frame as a poster.
            isVideoUrl(previewUrl) ? (
              <LazyVideo
                src={previewUrl}
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
            ) : (
              <Image
                src={previewUrl}
                alt={playlist.name}
                fill
                sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                className="object-cover object-center"
              />
            )
          ) : (
            <ListIcon className="h-6 w-6 text-muted-foreground" />
          )}
          <span
            className={`absolute left-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 ${
              selected
                ? "border-primary bg-primary text-primary-foreground"
                : "border-t1-white/80 bg-card/20"
            }`}
          >
            {selected && <CheckIcon className="h-3 w-3" />}
          </span>
        </div>
        <div className="flex flex-col gap-1 p-2">
          <p className="truncate text-xs font-medium text-foreground">{playlist.name}</p>
          <p className="text-ui text-muted-foreground">
            {tr(`${playlist.item_count} รายการ`, `${playlist.item_count} items`)}
            {playlist.created_at ? ` · ${new Date(playlist.created_at).toLocaleDateString()}` : ""}
          </p>
          <span className="inline-flex w-fit items-center rounded-full bg-accent px-1.5 py-0.5 text-2xs font-medium text-primary">
            Playlist
          </span>
        </div>
      </button>
    );
  }

  const { asset, transcode } = props;
  const filename = asset.file?.original_filename ?? asset.title ?? asset.id;
  const isVideo =
    asset.kind === "video" ||
    (!asset.kind && asset.file?.mime_type?.startsWith("video/"));
  const kindLabel = asset.kind === "web" ? "YouTube live" : isVideo ? tr("วิดีโอ", "Video") : tr("ภาพ", "Image");
  const dimensions =
    asset.width && asset.height ? `${asset.width} x ${asset.height}` : "—";
  const durationLabel = asset.duration_seconds
    ? `${Math.round(asset.duration_seconds)}s`
    : undefined;
  const readiness = playbackReadiness(asset);
  // A refused file keeps full contrast, so its badge can be read.
  const isRefused = isRefusal(readiness);
  const disabledReason = readiness && isRefused
    ? readinessMessage(readiness, locale)
    : tr("ชนิดไฟล์ไม่ตรงกับประเภทของ Program นี้", "This file does not match the type of this Program");
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      title={disabled ? disabledReason : undefined}
      className={`group relative flex flex-col overflow-hidden rounded-xl border text-left transition-colors ${
        selected
          ? "border-primary ring-2 ring-primary"
          : "border-border hover:border-border"
      } ${disabled ? "cursor-not-allowed" : ""} ${disabled && !isRefused ? "opacity-50" : ""}`}
    >
      <div className={`relative w-full overflow-hidden bg-muted flex items-center justify-center ${aspect === "video" ? "aspect-video" : "aspect-square"}`}>
        {isVideo && thumbnailUrl ? (
          // Captured poster (ADR 0016) — skips the video decode entirely. Videos
          // uploaded before capture existed have no thumbnail yet and fall through
          // to LazyVideo below.
          <Image
            src={thumbnailUrl}
            alt={filename}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className="object-cover object-center"
          />
        ) : previewUrl ? (
          isVideo ? (
            <LazyVideo
              src={previewUrl}
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          ) : (
            <Image
              src={previewUrl}
              alt={filename}
              fill
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
              className="object-cover object-center"
            />
          )
        ) : null}
        {isVideo && (
          <span className="absolute flex h-9 w-9 items-center justify-center rounded-full bg-card/90 text-foreground">
            <PlayIcon className="h-4 w-4" />
          </span>
        )}
        {isVideo && durationLabel && (
          <span className="absolute bottom-1.5 right-1.5 rounded bg-t1-black/60 px-1.5 py-0.5 text-2xs font-medium text-t1-white">
            {durationLabel}
          </span>
        )}
        <ReadinessBadge asset={asset} transcode={transcode} className="absolute right-1.5 top-1.5 py-0" />
        <span
          className={`absolute left-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 ${
            selected
              ? "border-primary bg-primary text-primary-foreground"
              : "border-t1-white/80 bg-card/20"
          }`}
        >
          {selected && <CheckIcon className="h-3 w-3" />}
        </span>
      </div>
      <div className="flex flex-col gap-1 p-2">
        <p className="truncate text-xs font-medium text-foreground">{filename}</p>
        <p className="text-ui text-muted-foreground">
          {kindLabel} · {dimensions}
          {durationLabel ? ` · ${durationLabel}` : ""}
        </p>
      </div>
    </button>
  );
}
