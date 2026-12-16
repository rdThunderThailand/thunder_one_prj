import { useEffect } from "react";
import type { ChannelListItem } from "../../channels/types";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";
import { emptyGroupIds, reachedChannels, targetableChannels } from "../target-picker";

/** Names of the picked Groups without a screen; `hasNoScreen` when the rest of the draft reaches none either, which
 *  Core refuses to publish. `channels` null = not known, so nothing is claimed.
 *  While there are some, coming back to this tab re-reads the Channels: the fix is made on the Channel Groups page. */
export function useEmptyGroups(channels: ChannelListItem[] | null, reloadChannels: () => void) {
  const channelIds = usePublicationDraftStore((s) => s.channelIds);
  const groupIds = usePublicationDraftStore((s) => s.groupIds);
  const groupNamesById = usePublicationDraftStore((s) => s.groupNamesById);
  const names = channels ? emptyGroupIds(channels, groupIds).map((id) => groupNamesById[id] ?? id) : [];
  const hasEmptyGroups = names.length > 0;

  useEffect(() => {
    if (!hasEmptyGroups) return;
    window.addEventListener("focus", reloadChannels);
    return () => window.removeEventListener("focus", reloadChannels);
  }, [hasEmptyGroups, reloadChannels]);

  const hasNoScreen = hasEmptyGroups && targetableChannels(reachedChannels(channels ?? [], { channelIds, groupIds })).length === 0;
  return { names, hasNoScreen };
}
