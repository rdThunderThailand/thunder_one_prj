import type { MediaAsset } from "@/types/domain";
import type { ChannelListItem } from "../../channels/types";
import { cannotPlayYouTubeLive } from "../publish-outcome";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";
import { reachedChannels } from "../target-picker";
import { usePublicationStagePreview } from "./usePublicationStagePreview";

/** Names of the picked Channels that cannot play this Program because it holds a YouTube live, on its own or
 *  inside its Playlist or Layout. Content that fails to load blocks nothing here: Core still checks on Publish. */
export function useCannotPlayChannels(channels: ChannelListItem[], assets: MediaAsset[], enabled: boolean) {
  const channelIds = usePublicationDraftStore((s) => s.channelIds);
  const groupIds = usePublicationDraftStore((s) => s.groupIds);
  const { preview, loading } = usePublicationStagePreview(assets, enabled);

  const webIds = new Set(assets.filter((asset) => asset.kind === "web").map((asset) => asset.id));
  const hasYouTubeLive = preview?.zones.some((zone) => zone.items.some((item) => item.mediaAssetId && webIds.has(item.mediaAssetId)));
  return {
    names: hasYouTubeLive ? cannotPlayYouTubeLive(reachedChannels(channels, { channelIds, groupIds })) : [],
    isLoading: loading,
  };
}
