import type { ChannelGroupSummary, ChannelListItem } from "../channels/types/index.ts";
import { canBeProgramTarget } from "../channels/lifecycle-actions.ts";
import { reachedChannels, type TargetSelection } from "./target-picker.ts";

export type GroupPickState = { state: "whole" | "some" | "none"; picked: number; total: number };

/** Every Channel listing the Group, targetable or not (as `splitSyncGroups` counts them). */
export function groupMemberIds(channels: readonly ChannelListItem[], groupId: string): string[] {
  return channels.filter((c) => c.groups?.some((g) => g.id === groupId)).map((c) => c.id);
}

/** Whole-Group picks that reach the Channel. */
export function viaGroupIds(channels: readonly ChannelListItem[], selection: TargetSelection, channelId: string): string[] {
  const channel = channels.find((c) => c.id === channelId);
  return (channel?.groups ?? []).map((g) => g.id).filter((id) => selection.groupIds.includes(id));
}

/**
 * One tick on a Channel row (ADR 0136 decisions 4–5). Reached through a whole pick: demote it to the
 * other members. Otherwise toggle the channel pick, and when that ticks the last missing member of a
 * pickable Group, promote the Group to one whole pick. Runs only on a click, never on load.
 */
export function tickChannel(
  channels: readonly ChannelListItem[],
  selection: TargetSelection,
  channelId: string,
  pickableGroupIds: ReadonlySet<string>,
): { selection: TargetSelection; promoted: ChannelGroupSummary[] } {
  const via = viaGroupIds(channels, selection, channelId);
  if (via.length > 0) {
    const members = new Set(via.flatMap((id) => groupMemberIds(channels, id)));
    // A member that is not targetable cannot become a channel pick; the Part 1 line names it as missing.
    const keep = channels.filter((c) => members.has(c.id) && c.id !== channelId && canBeProgramTarget(c)).map((c) => c.id);
    return {
      selection: {
        channelIds: [...new Set([...selection.channelIds.filter((id) => !members.has(id)), ...keep])],
        groupIds: selection.groupIds.filter((id) => !via.includes(id)),
      },
      promoted: [],
    };
  }
  if (selection.channelIds.includes(channelId)) {
    return { selection: { ...selection, channelIds: selection.channelIds.filter((id) => id !== channelId) }, promoted: [] };
  }

  const added = { ...selection, channelIds: [...selection.channelIds, channelId] };
  const reached = new Set(reachedChannels(channels, added).map((c) => c.id));
  const channel = channels.find((c) => c.id === channelId);
  const promoted = (channel?.groups ?? []).filter(
    (g) =>
      pickableGroupIds.has(g.id) &&
      !added.groupIds.includes(g.id) &&
      groupMemberIds(channels, g.id).every((id) => reached.has(id)),
  );
  if (promoted.length === 0) return { selection: added, promoted };
  const members = new Set(promoted.flatMap((g) => groupMemberIds(channels, g.id)));
  return {
    selection: {
      channelIds: added.channelIds.filter((id) => !members.has(id)),
      groupIds: [...added.groupIds, ...promoted.map((g) => g.id)],
    },
    promoted,
  };
}

/** The Group checkbox: whole -> off; otherwise whole. Its members' channel picks are replaced either way. */
export function tickGroup(channels: readonly ChannelListItem[], selection: TargetSelection, groupId: string): TargetSelection {
  const members = new Set(groupMemberIds(channels, groupId));
  const channelIds = selection.channelIds.filter((id) => !members.has(id));
  return selection.groupIds.includes(groupId)
    ? { channelIds, groupIds: selection.groupIds.filter((id) => id !== groupId) }
    : { channelIds, groupIds: [...selection.groupIds, groupId] };
}

export function groupPickState(channels: readonly ChannelListItem[], selection: TargetSelection, groupId: string): GroupPickState {
  const members = groupMemberIds(channels, groupId);
  if (selection.groupIds.includes(groupId)) return { state: "whole", picked: members.length, total: members.length };
  const reached = new Set(reachedChannels(channels, selection).map((c) => c.id));
  const picked = members.filter((id) => reached.has(id)).length;
  return { state: picked > 0 ? "some" : "none", picked, total: members.length };
}
