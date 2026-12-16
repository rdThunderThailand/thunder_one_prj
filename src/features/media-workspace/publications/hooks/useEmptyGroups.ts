import { useEffect } from "react";
import type { ChannelListItem } from "../../channels/types";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";
import { emptyGroupIds } from "../target-picker";

/** Names of the picked Groups when the draft reaches no screen. `channels` null = not known, so nothing is claimed.
 *  While there are some, coming back to this tab re-reads the Channels: the fix is made on the Channel Groups page. */
export function useEmptyGroups(channels: ChannelListItem[] | null, reloadChannels: () => void): string[] {
  const channelIds = usePublicationDraftStore((s) => s.channelIds);
  const groupIds = usePublicationDraftStore((s) => s.groupIds);
  const groupNamesById = usePublicationDraftStore((s) => s.groupNamesById);
  const names = channels ? emptyGroupIds(channels, { channelIds, groupIds }).map((id) => groupNamesById[id] ?? id) : [];
  const hasEmptyGroups = names.length > 0;

  useEffect(() => {
    if (!hasEmptyGroups) return;
    window.addEventListener("focus", reloadChannels);
    return () => window.removeEventListener("focus", reloadChannels);
  }, [hasEmptyGroups, reloadChannels]);

  return names;
}
