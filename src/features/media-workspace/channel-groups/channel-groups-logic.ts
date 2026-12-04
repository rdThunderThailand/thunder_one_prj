import type { ChannelGroupSummary, ChannelListItem } from "../channels/types";
import type { ChannelGroup, PlaybackMode } from "./types";

export function summarizeGroups(groups: ChannelGroup[]) {
  return {
    total: groups.length,
    active: groups.filter((g) => g.status === "active").length,
    disabled: groups.filter((g) => g.status === "disabled").length,
  };
}

export function isUngrouped(channel: ChannelListItem): boolean {
  return (channel.groups ?? []).length === 0;
}

export function ungroupedChannels(channels: ChannelListItem[]): ChannelListItem[] {
  return channels.filter(isUngrouped);
}

/** Groups other than the one being edited (`null` = a Group not created yet). */
export function otherGroups(channel: ChannelListItem, groupId: string | null): ChannelGroupSummary[] {
  return (channel.groups ?? []).filter((g) => g.id !== groupId);
}

/** ADR 0074 §5: a Channel may sit in many Groups but in at most one synchronized Group, so
 *  only a synchronized Group is blocked — by the other synchronized Group the Channel is in. */
export function blockingSyncGroup(
  channel: ChannelListItem,
  groupId: string | null,
  mode: PlaybackMode
): ChannelGroupSummary | null {
  if (mode !== "synchronized") return null;
  return otherGroups(channel, groupId).find((g) => g.playback_mode === "synchronized") ?? null;
}

export function channelsInGroupsCount(channels: ChannelListItem[]): number {
  return channels.length - ungroupedChannels(channels).length;
}

/** Cross-references a Group's `members` (id/name only) against the full Channels list to
 *  get live health, since `/media/channel-groups` does not carry per-member status. */
export function memberHealthCounts(
  group: ChannelGroup,
  channelsById: Map<string, ChannelListItem>
): { online: number; offline: number; warning: number } {
  let online = 0;
  let offline = 0;
  let warning = 0;
  for (const member of group.members) {
    const health = channelsById.get(member.id)?.health;
    if (health === "online") online++;
    else if (health === "warning") warning++;
    else offline++;
  }
  return { online, offline, warning };
}

export function channelsById(channels: ChannelListItem[]): Map<string, ChannelListItem> {
  return new Map(channels.map((c) => [c.id, c]));
}
