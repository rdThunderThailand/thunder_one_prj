"use client";

import { useMemo, useState } from "react";
import { SearchIcon, WarningTriangleIcon } from "@/components/ui/icons";
import { useAppLocale } from "@/lib/use-app-locale";
import type { ChannelListItem } from "../../channels/types";
import type { ChannelItem } from "../mock-data";
import {
  filterBySearch,
  filterByGroup,
  selectedGroupItems,
  summarizeGeometryFit,
  toChannelItems,
} from "../channels-logic";
import { trFor } from "../delivery-copy";
import { countText } from "../program-text";
import type { ZoneDuration } from "../content-info";
import { reachedChannels } from "../target-picker";
import { useGroupPicks } from "../hooks/useGroupPicks";
import { ChannelCard } from "./ChannelCard";
import { SplitSyncGroupNotice } from "./SplitSyncGroupNotice";
import type { WherePickerShared } from "./WhereToPlayPanel";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";

export interface ChannelsStepProps {
  channels?: ChannelListItem[];
  loadingChannels?: boolean;
  channelsError?: string | null;
  aspectRatio?: string | null;
  fitCheckFailed?: boolean;
}

/** Frame 3 "1. Where to Play" — Channels tab body. Renders as one column inside
 *  WhereToPlayPanel; the column header replaces its former page heading. */
export function ChannelsStep({
  channels: source = [],
  loadingChannels = false,
  channelsError = null,
  aspectRatio = null,
  fitCheckFailed = false,
  zones,
  shared,
}: ChannelsStepProps & { zones?: readonly ZoneDuration[] | null; shared: WherePickerShared }) {
  const tr = trFor(useAppLocale());
  const selectedIds = usePublicationDraftStore((s) => s.channelIds);
  const groupIds = usePublicationDraftStore((s) => s.groupIds);
  const groupNamesById = usePublicationDraftStore((s) => s.groupNamesById);
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const groups = useMemo(() => shared.groups ?? [], [shared.groups]);
  const picks = useGroupPicks(source, groups, shared.onStatus);

  const channels: ChannelItem[] = useMemo(() => toChannelItems(source), [source]);
  const filtered = useMemo(
    () => filterByGroup(filterBySearch(channels, search), groupFilter),
    [channels, search, groupFilter],
  );
  // A Channel reached through a whole-Group pick still gets the fit check.
  const reachedIds = useMemo(
    () => reachedChannels(source, { channelIds: selectedIds, groupIds }).map((c) => c.id),
    [source, selectedIds, groupIds],
  );
  const geometryFit = useMemo(
    () => summarizeGeometryFit(source, reachedIds, aspectRatio),
    [source, reachedIds, aspectRatio],
  );
  const selectedGroups = useMemo(
    () => selectedGroupItems(source, groupIds, groupNamesById),
    [source, groupIds, groupNamesById],
  );

  return (
    <div className="flex flex-col gap-3">
      {selectedGroups.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedGroups.map((group) => (
            <div
              key={group.id}
              className="flex items-center gap-2 rounded-full border border-primary/30 bg-accent px-3 py-1.5 text-sm text-primary"
            >
              <span>{tr(`ทั้งกลุ่ม ${group.name} · ${countText(group.channelCount, "Channel")}`, `Whole Group ${group.name} · ${countText(group.channelCount, "Channel", tr)}`)}</span>
              <button
                type="button"
                title={tr("เอากลุ่มนี้ออก", "Remove this Group")}
                aria-label={tr(`เอากลุ่ม ${group.name} ออก`, `Remove ${group.name}`)}
                onClick={() => picks.onClearGroup(group.id)}
                className="rounded text-primary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {loadingChannels && <p className="text-xs text-muted-foreground">{tr("กำลังโหลด Channels…", "Loading Channels…")}</p>}
      {!loadingChannels && channelsError && <p className="text-xs text-error">{channelsError}</p>}
      {!loadingChannels && !channelsError && channels.length === 0 && (
        <p className="text-xs text-muted-foreground">{tr("ยังไม่มี Channel — สร้าง Channel ก่อน", "No Channels available yet — create one first.")}</p>
      )}

      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr("ค้นหา Channel…", "Search Channels…")}
            className="w-full rounded-lg border border-border py-2 pl-9 pr-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
          />
        </div>
        <select
          aria-label="Group"
          value={groupFilter}
          onChange={(e) => setGroupFilter(e.target.value)}
          className="w-36 shrink-0 rounded-lg border border-border px-2 py-2 text-xs"
        >
          <option value="">{tr("ทุก Group", "All Groups")}</option>
          {groups.map((group) => (
            <option
              key={group.id}
              value={group.id}
            >
              {group.name}
            </option>
          ))}
          <option value="none">{tr("ไม่อยู่ใน Group", "Not in a Group")}</option>
        </select>
      </div>

      {shared.status && (
        <p
          role="status"
          className="text-sm text-primary"
        >
          {shared.status}
        </p>
      )}
      <SplitSyncGroupNotice
        channels={source}
        selection={{ channelIds: selectedIds, groupIds }}
        zones={zones}
        onPickWholeGroup={picks.onFillGroup}
        pickableGroupIds={picks.pickableGroupIds}
      />

      {(fitCheckFailed || geometryFit.unfitting.length > 0 || geometryFit.unprofiled.length > 0) && (
        <div className="flex flex-col gap-3 rounded-lg border border-warning/30 bg-warning-muted p-3">
          {fitCheckFailed && (
            <FitWarning text={tr("ตรวจไม่สำเร็จว่าจอเหล่านี้พอดีกับ Layout หรือไม่", "Could not check whether these screens fit the Layout.")} />
          )}
          {geometryFit.unfitting.length > 0 && (
            <FitWarning
              text={tr(`สัดส่วนจอไม่ตรงกับ Layout (${geometryFit.unfitting.length} จอ)`, `Layout shape mismatch (${geometryFit.unfitting.length})`)}
              detail={tr(
                `ภาพบนจอเหล่านี้อาจบิดเบี้ยวหรือหมุน: ${geometryFit.unfitting.join(", ")} ยังเผยแพร่ได้`,
                `These screens do not match this Layout's shape and will show it distorted or rotated: ${geometryFit.unfitting.join(", ")}. You can still publish.`,
              )}
            />
          )}
          {geometryFit.unprofiled.length > 0 && (
            <FitWarning
              text={tr(`ยังไม่รู้ขนาดจอ (${geometryFit.unprofiled.length} จอ)`, `Screen size unknown (${geometryFit.unprofiled.length})`)}
              detail={tr(
                `จอเหล่านี้ยังไม่ได้รายงานขนาด จึงยังบอกไม่ได้ว่าพอดีกับ Layout หรือไม่: ${geometryFit.unprofiled.join(", ")} ยังเผยแพร่ได้`,
                `These screens have not reported their size yet, so their fit is unknown: ${geometryFit.unprofiled.join(", ")}. You can still publish.`,
              )}
            />
          )}
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        {filtered.map((channel) => {
          const via = channel.groups?.find((g) => groupIds.includes(g.id));
          return (
            <ChannelCard
              key={channel.id}
              channel={channel}
              selected={via !== undefined || selectedIds.includes(channel.id)}
              viaGroupName={via?.name}
              onToggle={() => picks.onTickChannel(channel.id)}
            />
          );
        })}
      </div>

    </div>
  );
}

function FitWarning({ text, detail }: { text: string; detail?: string }) {
  return (
    <div className="flex items-start gap-2">
      <WarningTriangleIcon className="h-4 w-4 shrink-0 text-warning" />
      <div>
        <p className="text-xs font-medium text-foreground">{text}</p>
        {detail && <p className="text-ui text-muted-foreground">{detail}</p>}
      </div>
    </div>
  );
}
