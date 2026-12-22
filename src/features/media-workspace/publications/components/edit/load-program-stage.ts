import { fetchMediaAsset } from "@/lib/api/media-api";
import { decodeMetadata, fetchPlaylist } from "@/features/media-workspace/playlists";
import { loadCompositionPreview, type StagePreview } from "@/features/media-workspace/preview/composition-preview";
import { playlistItemToPreview, playlistPreviewStage } from "@/features/media-workspace/preview/playlist-preview";
import type { MediaAsset } from "@/types/domain";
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
