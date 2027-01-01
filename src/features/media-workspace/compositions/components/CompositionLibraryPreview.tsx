"use client";

import { ImageIcon } from "@/components/ui/icons";
import { LazyVideo } from "@/components/ui/LazyVideo";
import type { PreviewUrls } from "@/lib/api/media-api";
import { isVideoUrl } from "@/lib/media-kind";
import { parseResolution } from "../../layouts/geometry";
import type { CompositionLibraryPreviewZone } from "../types";

export function CompositionLibraryPreview({ zones, previews, referenceResolution, className = "h-10 w-16" }: { zones?: CompositionLibraryPreviewZone[]; previews: PreviewUrls; referenceResolution?: string | null; className?: string }) {
  const ratio = referenceResolution ? parseResolution(referenceResolution) : null;
  return <div className={`relative flex items-center justify-center overflow-hidden rounded bg-muted text-muted-foreground ${className}`} style={{ aspectRatio: ratio ? `${ratio[0]} / ${ratio[1]}` : "16 / 9" }}><ImageIcon />{zones?.map((zone) => {
    const url = zone.firstAssetId ? previews.thumbnailUrls[zone.firstAssetId] ?? previews.urls[zone.firstAssetId] : undefined;
    const isVideo = url ? isVideoUrl(url) : false;
    return <div key={zone.position} className="absolute overflow-hidden border border-t1-white/70 bg-muted" style={{ left: `${zone.x}%`, top: `${zone.y}%`, width: `${zone.width}%`, height: `${zone.height}%` }}>{url && (isVideo
      ? <LazyVideo src={url} className="h-full w-full object-cover" />
      : <img src={url} alt="" onError={(event) => { event.currentTarget.hidden = true; }} className="h-full w-full object-cover" />)}</div>;
  })}</div>;
}
