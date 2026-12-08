"use client";

import { useMemo } from "react";
import type { ChannelListItem } from "../../channels/types";
import type { ChannelGroup } from "../../channel-groups/types";
import { tickChannel, tickGroup } from "../group-picks";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";

/**
 * The Where to Play picks as clicks (ADR 0136): one tick on a Channel, one on a Group, or "fill the
 * Group". Each click rewrites `channelIds` / `groupIds` / `groupNamesById` in the store and reports a
 * status line (or null). Promote and demote happen here, on a click, never on load.
 */
export function useGroupPicks(
  channels: readonly ChannelListItem[],
  groups: readonly ChannelGroup[],
  onStatus: (status: string | null) => void,
) {
  const channelIds = usePublicationDraftStore((s) => s.channelIds);
  const groupIds = usePublicationDraftStore((s) => s.groupIds);
  const groupNamesById = usePublicationDraftStore((s) => s.groupNamesById);
  const setChannelIds = usePublicationDraftStore((s) => s.setChannelIds);
  const setGroupIds = usePublicationDraftStore((s) => s.setGroupIds);
  const setGroupNamesById = usePublicationDraftStore((s) => s.setGroupNamesById);
  const pickableGroupIds = useMemo(() => new Set(groups.map((g) => g.id)), [groups]);

  const apply = (selection: { channelIds: string[]; groupIds: string[] }, names: Record<string, string>) => {
    setChannelIds(selection.channelIds);
    setGroupIds(selection.groupIds);
    setGroupNamesById({ ...groupNamesById, ...names });
  };

  return {
    pickableGroupIds,
    onTickChannel: (channelId: string) => {
      const { selection, promoted } = tickChannel(channels, { channelIds, groupIds }, channelId, pickableGroupIds);
      apply(selection, Object.fromEntries(promoted.map((g) => [g.id, g.name])));
      onStatus(
        promoted.length === 0
          ? null
          : promoted
              .map((g) => `เลือกครบทุกจอ → นับเป็นทั้งกลุ่ม ${g.name}${g.playback_mode === "synchronized" ? " จอจะเริ่มเล่นพร้อมกัน" : ""}`)
              .join(" · "),
      );
    },
    onTickGroup: (groupId: string) => {
      const name = groups.find((g) => g.id === groupId)?.name;
      apply(tickGroup(channels, { channelIds, groupIds }, groupId), name ? { [groupId]: name } : {});
      onStatus(null);
    },
    onFillGroup: (groupId: string) => {
      const name = groups.find((g) => g.id === groupId)?.name;
      if (!name) return;
      apply(tickGroup(channels, { channelIds, groupIds }, groupId), { [groupId]: name });
      onStatus(`เลือกครบกลุ่ม ${name} แล้ว จอจะเริ่มเล่นพร้อมกัน`);
    },
    onClearGroup: (groupId: string) => {
      setGroupIds(groupIds.filter((id) => id !== groupId));
      onStatus(null);
    },
  };
}
