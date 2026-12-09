"use client";

import { useMemo } from "react";
import type { ChannelListItem } from "../../channels/types";
import type { ZoneDuration } from "../content-info";
import { useGroupPicks } from "../hooks/useGroupPicks";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";
import { GroupPickList } from "./GroupPickList";
import { SplitSyncGroupNotice } from "./SplitSyncGroupNotice";
import type { WherePickerShared } from "./WhereToPlayPanel";

/** D11 modal A "Channel Groups" tab (ADR 0136). `status = 'disabled'` hides a Group from this picker
 *  (ADR 0074 §5) — disabling one does not remove an already-saved selection, only stops new
 *  Publications from targeting it. A Group ticks whole, or expands to pick some of its members. */
export function GroupsStep({
  channels,
  zones,
  shared,
}: {
  channels: readonly ChannelListItem[];
  zones?: readonly ZoneDuration[] | null;
  shared: WherePickerShared;
}) {
  const channelIds = usePublicationDraftStore((s) => s.channelIds);
  const groupIds = usePublicationDraftStore((s) => s.groupIds);
  const { groups, groupsError } = shared;
  const picks = useGroupPicks(channels, groups ?? [], shared.onStatus);
  const selection = useMemo(() => ({ channelIds, groupIds }), [channelIds, groupIds]);

  return (
    <GroupPickList
      channels={channels}
      groups={groups}
      groupsError={groupsError}
      selection={selection}
      onTickGroup={picks.onTickGroup}
      onTickChannel={picks.onTickChannel}
      notice={
        <>
          {shared.status && (
            <p
              role="status"
              className="text-sm text-primary"
            >
              {shared.status}
            </p>
          )}
          <SplitSyncGroupNotice
            channels={channels}
            selection={selection}
            zones={zones}
            showSplits={false}
          />
        </>
      }
    />
  );
}
