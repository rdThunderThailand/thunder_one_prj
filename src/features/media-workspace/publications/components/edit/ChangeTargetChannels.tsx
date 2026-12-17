"use client";

import { useMemo } from "react";
import { useAppLocale } from "@/lib/use-app-locale";
import { SearchIcon } from "@/components/ui/icons";
import { Input } from "@/components/ui/Input";
import type { ChannelGroup } from "../../../channel-groups/types";
import { channelStatus, channelTypeKey, channelTypeLabel, filterChannels } from "../../../channels/channel-logic";
import type { ChannelListItem, ChannelStatusFilter, ChannelTypeFilter } from "../../../channels/types";
import { trFor } from "../../delivery-copy";
import { filterByGroup } from "../../channels-logic";
import type { ZoneDuration } from "../../content-info";
import type { useGroupPickClicks } from "../../hooks/useGroupPicks";
import { facetCounts, groupFacetOptions, reachedChannels, type TargetSelection } from "../../target-picker";
import { GroupModeTag, PickBox } from "../GroupPickParts";
import { SplitSyncGroupNotice } from "../SplitSyncGroupNotice";
import { TargetFacet } from "./TargetFacet";

const STATUS_LABEL: Record<ChannelStatusFilter, string> = {
  online: "Online",
  warning: "Warning",
  offline: "Offline",
  no_player: "No player",
};
const STATUS_DOT: Record<ChannelStatusFilter, string> = {
  online: "bg-success",
  warning: "bg-warning",
  offline: "bg-error",
  no_player: "bg-border",
};

export type ChannelFilters = {
  search: string;
  group: string;
  type: ChannelTypeFilter | "all";
  status: ChannelStatusFilter | "all";
  locationId: string;
};
export const NO_CHANNEL_FILTERS: ChannelFilters = { search: "", group: "all", type: "all", status: "all", locationId: "all" };

/** Change Target "Channels" tab (ADR 0136 amendment): the wizard's per-Channel picks inside the modal's frame,
 *  with a Group facet and each row's Group tags. A tick on a Group's last missing member promotes it. */
export function ChangeTargetChannels({
  channels,
  allChannels,
  groups,
  selection,
  zones,
  status,
  picks,
  filters,
  onFilters,
}: {
  channels: readonly ChannelListItem[];
  allChannels: readonly ChannelListItem[];
  groups: readonly ChannelGroup[] | null;
  selection: TargetSelection;
  zones?: readonly ZoneDuration[] | null;
  status: string | null;
  picks: ReturnType<typeof useGroupPickClicks>;
  // Held by the modal so the filters survive a switch to the Groups tab.
  filters: ChannelFilters;
  onFilters: (next: ChannelFilters) => void;
}) {
  const tr = trFor(useAppLocale());
  const set = (next: Partial<ChannelFilters>) => onFilters({ ...filters, ...next });

  const visible = useMemo(
    () =>
      filterByGroup(
        filterChannels(channels, { search: filters.search, type: filters.type, status: filters.status, lifecycle: "all" }).filter(
          (channel) => filters.locationId === "all" || channel.location?.id === filters.locationId,
        ),
        filters.group === "all" ? "" : filters.group,
      ),
    [channels, filters],
  );
  const reachedIds = useMemo(() => new Set(reachedChannels(channels, selection).map((c) => c.id)), [channels, selection]);
  const groupOptions = groupFacetOptions(channels, groups ?? [], tr("ไม่อยู่ในกลุ่ม", "Not in a group"));
  const typeOptions = useMemo(() => {
    const counts = facetCounts(channels.map(channelTypeKey));
    return [...counts].map(([key, count]) => ({ key, count, label: channelTypeLabel(channels.find((c) => channelTypeKey(c) === key)!) }));
  }, [channels]);
  const locationOptions = useMemo(() => {
    const located = channels.flatMap((c) => (c.location ? [c.location] : []));
    const counts = facetCounts(located.map((l) => l.id));
    return [...counts].map(([key, count]) => ({ key, count, label: located.find((l) => l.id === key)!.name }));
  }, [channels]);
  const statusOptions = useMemo(
    () => [...facetCounts(channels.map(channelStatus))].map(([key, count]) => ({ key, count, label: STATUS_LABEL[key] })),
    [channels],
  );

  return (
    <>
      <aside className="max-h-[26rem] overflow-y-auto">
        <TargetFacet
          label="Group"
          allLabel={tr("ทุก Group", "All Groups")}
          value={filters.group}
          options={groupOptions}
          onChange={(group) => set({ group })}
        />
        <TargetFacet
          label={tr("ประเภท", "Type")}
          allLabel={tr("ทุกประเภท", "All Types")}
          value={filters.type}
          options={typeOptions}
          onChange={(type) => set({ type })}
        />
        <TargetFacet
          label={tr("สถานที่", "Location")}
          allLabel={tr("ทุกสถานที่", "All Locations")}
          value={filters.locationId}
          options={locationOptions}
          onChange={(locationId) => set({ locationId })}
        />
        <TargetFacet
          label={tr("สถานะ", "Status")}
          allLabel={tr("ทุกสถานะ", "All Status")}
          value={filters.status}
          options={statusOptions}
          onChange={(next) => set({ status: next })}
        />
      </aside>
      <div className="flex min-w-0 flex-col gap-2">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={filters.search}
            onChange={(event) => set({ search: event.target.value })}
            placeholder={tr("ค้นหา Channel, สถานที่…", "Search channels, locations…")}
            className="pl-9"
          />
        </div>
        <p className="text-xs font-medium text-muted-foreground">{tr(`Channel (${visible.length})`, `Channels (${visible.length})`)}</p>
        {status && (
          <p
            role="status"
            className="text-sm text-primary"
          >
            {status}
          </p>
        )}
        <SplitSyncGroupNotice
          channels={allChannels}
          selection={selection}
          zones={zones}
          onPickWholeGroup={picks.onFillGroup}
          pickableGroupIds={picks.pickableGroupIds}
        />
        <ul className="flex max-h-[22rem] flex-col gap-1.5 overflow-y-auto">
          {visible.map((channel) => {
            const dot = channelStatus(channel);
            const ticked = reachedIds.has(channel.id);
            const via = channel.groups.find((g) => selection.groupIds.includes(g.id))?.name;
            const viaTitle = tr(
              `เลือกมาจากทั้งกลุ่ม ${via} · เอาติ๊กออก = แยกจอนี้ออกจากกลุ่ม`,
              `Picked with the whole group ${via} · untick to split this screen from the group`,
            );
            return (
              <li key={channel.id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={ticked}
                  onClick={() => picks.onTickChannel(channel.id)}
                  className="flex w-full items-center gap-3 rounded-lg border border-border px-3 py-2 text-left hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
                >
                  <PickBox
                    checked={ticked}
                    title={via ? viaTitle : ticked ? tr("เอาจอนี้ออก", "Remove this screen") : tr("เลือกจอนี้", "Pick this screen")}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-foreground">{channel.name}</span>
                    <span className="flex min-w-0 items-center gap-1.5">
                      {channel.groups.map((group) => (
                        <GroupModeTag
                          key={group.id}
                          mode={group.playback_mode}
                          label={group.playback_mode === "synchronized" ? `${group.name} · Sync` : group.name}
                        />
                      ))}
                      <span className="truncate text-xs text-muted-foreground">
                        {channel.location?.name ?? tr("ไม่มีสถานที่", "No location")} · {channelTypeLabel(channel)}
                      </span>
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                    {via && (
                      <span
                        title={viaTitle}
                        className="text-ui font-medium text-primary"
                      >
                        {tr("ผ่านกลุ่ม", "Via group")}
                      </span>
                    )}
                    <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[dot]}`} />
                    {STATUS_LABEL[dot]}
                  </span>
                </button>
              </li>
            );
          })}
          {visible.length === 0 && <li className="py-8 text-center text-sm text-muted-foreground">{tr("ไม่พบ Channel ที่ตรงกับตัวกรอง", "No channels match these filters.")}</li>}
        </ul>
      </div>
    </>
  );
}
