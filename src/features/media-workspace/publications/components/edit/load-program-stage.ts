import { ApiError, isSignedOut } from "@/lib/api/api-error";
import { fetchMediaAsset } from "@/lib/api/media-api";
import { decodeMetadata, fetchPlaylist } from "@/features/media-workspace/playlists";
import { loadCompositionPreview, type StagePreview } from "@/features/media-workspace/preview/composition-preview";
import { playlistItemToPreview, playlistPreviewStage } from "@/features/media-workspace/preview/playlist-preview";
import type { PlaybackPreviewItem } from "@/features/media-workspace/preview/preview-clock";
import type { MediaAsset } from "@/types/domain";
import { contentEndsAt } from "../../content-end";
import type { ProgramContent } from "../../program-edit";

type StageSource = Pick<ProgramContent, "type" | "playlistId" | "compositionId">;

async function loadPreview(content: StageSource): Promise<StagePreview> {
  if (content.type === "composition" && content.compositionId) {
    return loadCompositionPreview(content.compositionId);
  }
  if (content.playlistId) {
    const playlist = await fetchPlaylist(content.playlistId);
    return playlistPreviewStage({
      name: playlist.name,
      items: playlist.items.map(playlistItemToPreview),
      playback: decodeMetadata(playlist.metadata).playback,
    });
  }
  throw new Error("This Program has no previewable content");
}

/** The Program's stage plus every asset its Zones reference. Fetches on call, never on import. */
export async function loadProgramStage(content: StageSource): Promise<{ preview: StagePreview; assets: MediaAsset[] }> {
  const preview = await loadPreview(content);
  const ids = [...new Set(preview.zones.flatMap((z) => z.items.map((i) => i.mediaAssetId)))];
  const assets = await Promise.all(ids.map((id) => fetchMediaAsset(id)));
  return { preview, assets };
}

/** When the content runs out by itself. Content that could not be read counts as never: the overlap check then covers the
 *  whole Schedule. */
export const loadContentEndsAt = (content: StageSource): Promise<string | null> =>
  loadPreview(content).then(
    ({ zones }) => contentEndsAt(zones),
    () => null,
  );

/** One file as Core has it now; `null` when it was deleted for good, `undefined` when it could not be read. */
const readFile = (id: string): Promise<MediaAsset | null | undefined> =>
  fetchMediaAsset(id).catch((err) => {
    // Not about this file: no other read will work either.
    if (isSignedOut(err)) throw err;
    return err instanceof ApiError && err.status === 404 ? null : undefined;
  });

/**
 * What a Program would play and the state of each file; one that could not be read is left out of `files`.
 * A file `library` shows as healthy is not read again.
 */
export async function loadContentFiles(
  content: StageSource & { items: readonly { media_asset_id: string; duration_seconds?: number | null }[] },
  library: readonly MediaAsset[],
): Promise<{ zones: { items: PlaybackPreviewItem[] }[]; files: Map<string, MediaAsset | null> }> {
  const isInline = !content.playlistId && !content.compositionId;
  const zones = isInline
    ? [{ items: content.items.map((item) => ({ mediaAssetId: item.media_asset_id, durationSeconds: item.duration_seconds })) }]
    : (await loadPreview(content)).zones;
  const healthy = new Map(library.filter((file) => file.status === "ready" && file.duration_seconds != null).map((file) => [file.id, file]));
  const ids = [...new Set(zones.flatMap((zone) => zone.items.map((item) => item.mediaAssetId)))];
  const files = new Map<string, MediaAsset | null>();
  await Promise.all(
    ids.map(async (id) => {
      const file = healthy.get(id) ?? (await readFile(id));
      if (file !== undefined) files.set(id, file);
    }),
  );
  return { zones, files };
}
