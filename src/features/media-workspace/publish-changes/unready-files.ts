import type { MediaAsset } from "../../../types/domain.ts";
import { isRefusal, playbackReadiness } from "../assets/upload/playback-readiness.ts";
import { isDue } from "../playlists/remove-on.ts";

type PlayedItem = { mediaAssetId: string; removeAt?: string | null };

/** A file Core refuses to publish now: it is still converting, or can never be used. */
export const isUnready = (file: MediaAsset) => {
  const readiness = playbackReadiness(file);
  return readiness === "converting" || isRefusal(readiness);
};

/** The files that keep the content from being published, each once and in play order. Core skips an item whose Remove on has
 *  passed, and so does this. A file missing from `library` is left for Core to judge. */
export function unreadyFiles(items: readonly PlayedItem[], library: readonly MediaAsset[], now: number): MediaAsset[] {
  const byId = new Map(library.map((file) => [file.id, file]));
  const played = new Set(items.filter((item) => !isDue(item.removeAt ?? undefined, now)).map((item) => item.mediaAssetId));
  return [...played].flatMap((id) => byId.get(id) ?? []).filter(isUnready);
}
