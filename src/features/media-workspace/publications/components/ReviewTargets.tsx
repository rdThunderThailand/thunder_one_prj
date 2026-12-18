"use client";

import { useState } from "react";
import { MonitorIcon, UsersIcon } from "@/components/ui/icons";
import type { ChannelListItem } from "../../channels/types";
import { selectedGroupItems, toChannelItems } from "../channels-logic";
import { reachedChannels } from "../target-picker";

type ChannelRow = ReturnType<typeof toChannelItems>[number];

const MAX_ROWS = 3;

const STATUS_TEXT: Record<ChannelRow["status"], { label: string; className: string }> = {
  online: { label: "ออนไลน์", className: "text-success" },
  // Core: no heartbeat for more than 2 minutes, not yet long enough to read as offline.
  warning: { label: "เพิ่งขาดการติดต่อ", className: "text-warning" },
  offline: { label: "ออฟไลน์", className: "text-error" },
};
const STATUS_ORDER: ChannelRow["status"][] = ["offline", "warning", "online"];

/** Step 4 "เล่นที่ไหน": every picked Group with its Channels, then the Channels picked one by one. */
export function ReviewTargets({
  channels,
  channelIds,
  groupIds,
  groupNamesById,
}: {
  channels: ChannelListItem[];
  channelIds: string[];
  groupIds: string[];
  groupNamesById: Record<string, string>;
}) {
  if (channelIds.length + groupIds.length === 0) return <p className="text-sm text-muted-foreground">ยังไม่ได้เลือกจอ</p>;

  const title = [groupIds.length > 0 && `${groupIds.length} Group`, channelIds.length > 0 && `${channelIds.length} Channel`]
    .filter(Boolean)
    .join(" + ");
  const reached = toChannelItems(reachedChannels(channels, { channelIds, groupIds }));
  const offlineCount = reached.filter((channel) => channel.status === "offline").length;
  const direct = toChannelItems(channels.filter((channel) => channelIds.includes(channel.id)));
  const playerNames = Object.fromEntries(channels.map((channel) => [channel.id, channel.player?.name]));

  return (
    <div className="flex flex-col gap-3 text-sm">
      <div>
        <p className="text-base font-semibold text-foreground">{title}</p>
        {reached.length > 0 && (groupIds.length > 0 || (offlineCount > 0 && reached.length > 1)) && (
          <p className="text-xs text-muted-foreground">
            {`เล่นบน ${reached.length} Channel${offlineCount > 0 ? ` · ออฟไลน์ ${offlineCount}` : ""}`}
          </p>
        )}
      </div>
      {selectedGroupItems(channels, groupIds, groupNamesById).map((group) => (
        <div key={group.id}>
          <div className="flex items-center gap-2">
            <UsersIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span
              className="min-w-0 flex-1 truncate font-semibold text-foreground"
              title={group.name}
            >
              {group.name}
            </span>
            <span className="shrink-0 text-xs text-muted-foreground">{`${group.channelCount} Channel`}</span>
          </div>
          <div className="ml-2 mt-1 border-l border-border pl-4">
            <ChannelRows rows={toChannelItems(channels.filter((channel) => channel.groups?.some((item) => item.id === group.id)))} />
          </div>
        </div>
      ))}
      {direct.length > 0 && (
        <div className={groupIds.length > 0 ? "border-t border-border pt-3" : ""}>
          <ChannelRows
            rows={direct}
            playerNames={playerNames}
          />
        </div>
      )}
    </div>
  );
}

/** `playerNames` marks the Channels picked one by one: they stand alone, so they show an icon and their Player. */
function ChannelRows({ rows, playerNames }: { rows: ChannelRow[]; playerNames?: Record<string, string | undefined> }) {
  const [isExpanded, setIsExpanded] = useState(false);
  // Offline first: it is the row worth acting on, and only the first few show.
  const sorted = [...rows].sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status));
  const shown = isExpanded ? sorted : sorted.slice(0, MAX_ROWS);

  return (
    <>
      <ul>
        {shown.map((channel) => (
          <li
            key={channel.id}
            className="flex items-start gap-2 py-1"
          >
            {playerNames && <MonitorIcon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />}
            <span className="min-w-0 flex-1">
              <span
                className={`block truncate text-foreground ${playerNames ? "font-semibold" : ""}`}
                title={channel.name}
              >
                {channel.name}
              </span>
              {playerNames?.[channel.id] && <span className="block truncate text-xs text-muted-foreground">{playerNames[channel.id]}</span>}
            </span>
            <span className={`shrink-0 text-xs font-medium leading-5 ${STATUS_TEXT[channel.status].className}`}>
              {STATUS_TEXT[channel.status].label}
            </span>
          </li>
        ))}
      </ul>
      {rows.length > MAX_ROWS && (
        <button
          type="button"
          onClick={() => setIsExpanded((value) => !value)}
          aria-expanded={isExpanded}
          className="min-h-8 rounded text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {isExpanded ? "แสดงน้อยลง" : `ดูทั้งหมด ${rows.length} Channel`}
        </button>
      )}
    </>
  );
}
