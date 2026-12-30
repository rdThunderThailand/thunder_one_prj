"use client";

import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import { useAppLocale } from "@/lib/use-app-locale";
import type { MediaAsset, TranscodeStatus } from "@/types/domain";
import { playbackReadiness, readinessBadge } from "../upload/playback-readiness";

/** Marks a file that cannot be published, or not yet. A usable file gets no badge. */
export function ReadinessBadge({
  asset,
  transcode,
  className,
}: {
  asset: MediaAsset;
  /** From `useLiveAssets`; without it a converting file shows no progress. */
  transcode?: TranscodeStatus;
  className?: string;
}) {
  const locale = useAppLocale();
  const readiness = playbackReadiness(asset);
  const text = readinessBadge(readiness, locale, transcode);
  if (!text) return null;
  return (
    <Badge variant={readiness === "converting" ? "warning" : "danger"} className={cn("whitespace-nowrap", className)}>
      {text}
    </Badge>
  );
}
