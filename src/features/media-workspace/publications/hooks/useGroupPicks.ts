"use client";

import { useMemo } from "react";
import { useAppLocale } from "@/lib/use-app-locale";
import type { ChannelListItem } from "../../channels/types";
import type { ChannelGroup } from "../../channel-groups/types";
import { trFor } from "../delivery-copy";
import { tickChannel, tickGroup } from "../group-picks";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";
import type { TargetSelection } from "../target-picker";

/**
 * The Where to Play picks as clicks (ADR 0136): one tick on a Channel, one on a Group, or "fill the
 * Group". Store-free: each click hands the new selection (and the names of any Groups it adds) to `apply`
 * and reports a status line (or null). Promote and demote happen here, on a click, never on load.
 */
export function useGroupPickClicks(
  channels: readonly ChannelListItem[],
  groups: readonly ChannelGroup[],
  selection: TargetSelection,
  apply: (selection: TargetSelection, names: Record<string, string>) => void,
  onStatus: (status: string | null) => void,
) {
  const tr = trFor(useAppLocale());
  const pickableGroupIds = useMemo(() => new Set(groups.map((g) => g.id)), [groups]);

  return {
    pickableGroupIds,
    onTickChannel: (channelId: string) => {
      const { selection: next, promoted } = tickChannel(channels, selection, channelId, pickableGroupIds);
      apply(next, Object.fromEntries(promoted.map((g) => [g.id, g.name])));
      onStatus(
        promoted.length === 0
          ? null
          : promoted
              .map((g) => {
                const isSync = g.playback_mode === "synchronized";
                return tr(
                  `เลือกครบทุกจอ → นับเป็นทั้งกลุ่ม ${g.name}${isSync ? " จอจะเริ่มเล่นพร้อมกัน" : ""}`,
                  `Every screen picked → counts as the whole Group ${g.name}${isSync ? ", so the screens start together" : ""}`,
                );
              })
              .join(" · "),
      );
    },
    onTickGroup: (groupId: string) => {
      const name = groups.find((g) => g.id === groupId)?.name;
      apply(tickGroup(channels, selection, groupId), name ? { [groupId]: name } : {});
      onStatus(null);
    },
    onFillGroup: (groupId: string) => {
      const name = groups.find((g) => g.id === groupId)?.name;
      if (!name) return;
      apply(tickGroup(channels, selection, groupId), { [groupId]: name });
      onStatus(tr(`เลือกครบกลุ่ม ${name} แล้ว จอจะเริ่มเล่นพร้อมกัน`, `The whole Group ${name} is picked. Its screens start together.`));
    },
    onClearGroup: (groupId: string) => {
      apply({ ...selection, groupIds: selection.groupIds.filter((id) => id !== groupId) }, {});
      onStatus(null);
    },
  };
}

/** The wizard's picks: `useGroupPickClicks` reading and writing the Publication draft store. */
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

  const apply = (selection: TargetSelection, names: Record<string, string>) => {
    setChannelIds(selection.channelIds);
    setGroupIds(selection.groupIds);
    setGroupNamesById({ ...groupNamesById, ...names });
  };

  return useGroupPickClicks(channels, groups, { channelIds, groupIds }, apply, onStatus);
}
