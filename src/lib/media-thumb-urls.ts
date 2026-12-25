import type { PreviewUrls } from "@/lib/api/media-api";
import { assetCoverUrl } from "./youtube.ts";

/** Both addresses `MediaThumb` needs for one asset. Always spread the pair: with `url` alone, a video
 *  that has a cover picture still downloads its video file. */
export function mediaThumbUrls(
  previews: PreviewUrls,
  assetId: string | null | undefined,
  asset?: Parameters<typeof assetCoverUrl>[0],
): { url?: string; thumbnailUrl?: string } {
  if (!assetId) return {};
  return { url: assetCoverUrl(asset, previews.urls[assetId]), thumbnailUrl: previews.thumbnailUrls[assetId] };
}
