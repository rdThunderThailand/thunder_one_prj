"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EditIcon, UsersIcon, XIcon } from "@/components/ui/icons";
import type { Tr } from "@/lib/shell-tr";
import { useAppLocale } from "@/lib/use-app-locale";
import { channelTypeLabel, formatChannelLastSeen } from "../channel-logic";
import { fetchChannel } from "../services/channels-api";
import { canvasOutputSummary, type ScreenCanvas } from "../canvas-output";
import { fetchScreenCanvas } from "../services/canvas-output-api";
import { ChannelCaptureSection } from "../../channel-captures/ChannelCaptureSection";
import { trFor } from "../../publications/delivery-copy";
import { fetchPublication } from "../../publications/services/publications-api";
import { mediaStatus } from "../../media-status";
import type { ChannelListItem } from "../types";
import type { NowNextFeed } from "../use-now-next-rows";
import { ChannelGroupsPickerModal } from "./ChannelGroupsPickerModal";
import { ChannelNowPlaying } from "./ChannelNowPlaying";
import { ChannelStructureTree } from "./ChannelStructureTree";
import { PlayerVersion } from "./PlayerVersion";

function formatDateTime(iso: string | null, tr: Tr): string {
  if (!iso) return "–";
  const date = new Date(iso);
  return `${date.toLocaleDateString(tr("th-TH-u-ca-gregory", "en-GB"), { day: "2-digit", month: "short", year: "numeric" })} ${date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
}

function DetailItem({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-ui font-semibold uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-foreground">{value}</dd>
    </div>
  );
}

export function ChannelDetailPanel({
  channel,
  nowNext,
  showAddToGroup = false,
  onClose,
  onChanged,
}: {
  channel: ChannelListItem;
  nowNext: NowNextFeed;
  showAddToGroup?: boolean;
  onClose: () => void;
  onChanged: (updated: ChannelListItem) => void;
}) {
  const tr = trFor(useAppLocale());
  const [createdAt, setCreatedAt] = useState<string | null>(null);
  // Keyed by (device, publication) so a stale result from a previous selection never renders
  // under a new one — the alternative, resetting state at the top of the effect, is a
  // synchronous setState-in-effect the lint config here forbids.
  const [viaGroupsResult, setViaGroupsResult] = useState<{ key: string; groups: string[] } | null>(null);
  const [managingGroups, setManagingGroups] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchChannel(channel.id)
      .then((detail) => alive && setCreatedAt(detail.created_at))
      .catch(() => alive && setCreatedAt(null));
    return () => {
      alive = false;
    };
  }, [channel.id]);

  const publicationId = nowNext.data?.rows.find((row) => row.channel?.id === channel.id)?.current?.publications[0]?.id;
  const deviceId = channel.player?.id;
  const viaGroupsKey = deviceId && publicationId ? `${deviceId}:${publicationId}` : null;

  useEffect(() => {
    let alive = true;
    if (!viaGroupsKey || !publicationId || !deviceId) return;
    fetchPublication(publicationId)
      .then((detail) => {
        if (!alive) return;
        const target = detail.targets?.find((t) => t.device_id === deviceId);
        if (target?.via_groups?.length) setViaGroupsResult({ key: viaGroupsKey, groups: target.via_groups });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [viaGroupsKey, publicationId, deviceId]);

  const viaGroups = viaGroupsResult?.key === viaGroupsKey ? viaGroupsResult.groups : null;

  // Canvas output is set on the edit page; the rail only shows it. Keyed by device like viaGroups above.
  const [canvasResult, setCanvasResult] = useState<{ deviceId: string; canvas: ScreenCanvas | undefined } | null>(null);
  useEffect(() => {
    let alive = true;
    if (!deviceId) return;
    fetchScreenCanvas(deviceId)
      .then((canvas) => alive && setCanvasResult({ deviceId, canvas }))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [deviceId, channel.updated_at]);
  const canvas = deviceId && canvasResult?.deviceId === deviceId ? canvasResult.canvas : undefined;

  const status = mediaStatus(channel.health ?? "no_player");
  const lifecycle = mediaStatus(channel.lifecycle);
  const groups = channel.groups ?? [];
  const screens = channel.display_config?.screens ?? [];
  const notSet = tr("ยังไม่ได้ตั้ง", "Not set");
  const resolution =
    screens.length > 1
      ? `${channel.expected_resolution ?? notSet} (${screens.length} × ${screens[0]!.resolution})`
      : (channel.expected_resolution ?? notSet);
  const panelId = `channel-detail-panel-${channel.id}`;
  const titleId = `channel-detail-title-${channel.id}`;

  return (
    <Card
      id={panelId}
      role="region"
      aria-labelledby={titleId}
      data-testid="channel-detail-panel"
      className="relative overflow-hidden p-5 xl:sticky xl:top-0 xl:self-start"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id={titleId} className="min-w-0 truncate text-lg font-semibold text-foreground">
          {channel.name}
        </h2>
        <button
          type="button"
          aria-label={tr("ปิดรายละเอียด Channel", "Close channel detail")}
          onClick={onClose}
          className="shrink-0 rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
        >
          <XIcon />
        </button>
      </div>
      <div className="mt-1 flex items-center gap-2">
        <Badge color={status.color} variant="pill">{status.label}</Badge>
        <Badge color={lifecycle.color} variant="pill">{lifecycle.label}</Badge>
      </div>
      {channel.player && (
        <p className="mt-2 text-xs text-muted-foreground">
          {channel.player.name} · {formatChannelLastSeen(channel.player.last_heartbeat_at, undefined, tr)}
        </p>
      )}
      {channel.description && (
        <p className="mt-2 text-sm leading-5 text-muted-foreground">{channel.description}</p>
      )}

      <div className="mt-4 flex items-center gap-2">
        {showAddToGroup && (
          <button
            type="button"
            onClick={() => setManagingGroups(true)}
            className={buttonClasses("primary", "min-w-0 flex-1 gap-1 whitespace-nowrap px-1.5 text-2xs")}
          >
            <UsersIcon />
            {tr("เพิ่มเข้า Group", "Add to Group")}
          </button>
        )}
        <Link
          href={`/media-workspace/channels/${channel.id}/edit`}
          className={buttonClasses("secondary", "min-w-0 flex-1 gap-1 whitespace-nowrap px-1.5 text-2xs")}
        >
          <EditIcon />
          {tr("แก้ไข Channel", "Edit Channel")}
        </Link>
      </div>

      <ChannelNowPlaying
        channel={channel}
        feed={nowNext}
        viaGroups={viaGroups}
      />

      <ChannelCaptureSection
        key={channel.id}
        channel={channel}
        timezone={nowNext.data?.display_timezone}
      />

      <div className="mt-4 border-t border-border pt-4">
        <h3 className="mb-2 text-2xs font-bold uppercase tracking-wide text-muted-foreground">
          {tr("โครงสร้าง Channel", "Channel Structure")}
        </h3>
        <ChannelStructureTree channel={channel} />
      </div>

      <div className="mt-4 border-t border-border pt-4">
        <div className="flex items-center justify-between">
          <h3 className="text-2xs font-bold uppercase tracking-wide text-muted-foreground">
            Groups ({groups.length})
          </h3>
          <button
            type="button"
            onClick={() => setManagingGroups(true)}
            className="text-xs font-medium text-primary hover:text-primary"
          >
            {tr("จัดการ →", "Manage →")}
          </button>
        </div>
        {groups.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">{tr("ยังไม่อยู่ใน Group ใด", "No Groups yet")}</p>
        ) : (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {groups.map((group) => (
              <Badge key={group.id} variant="pill" color="indigo">{group.name}</Badge>
            ))}
          </div>
        )}
      </div>

      {managingGroups && (
        <ChannelGroupsPickerModal
          channel={channel}
          onClose={() => setManagingGroups(false)}
          onSaved={(updated) => {
            setManagingGroups(false);
            onChanged(updated);
          }}
        />
      )}

      <div className="mt-4 border-t border-border pt-4">
        <h3 className="mb-3 text-2xs font-bold uppercase tracking-wide text-muted-foreground">
          {tr("ข้อมูล Channel", "Channel Information")}
        </h3>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
          <DetailItem label={tr("ประเภท", "Type")} value={channelTypeLabel(channel)} />
          <DetailItem label={tr("สถานที่", "Location")} value={channel.location?.name ?? tr("ยังไม่ได้กำหนด", "Unassigned")} />
          <DetailItem label={tr("ความละเอียด", "Resolution")} value={resolution} />
          {channel.player?.app_version !== undefined && (
            <DetailItem label={tr("เวอร์ชันเครื่องเล่น", "Player version")} value={<PlayerVersion player={channel.player} />} />
          )}
          {canvas && <DetailItem label={tr("จอที่แสดงผล", "Canvas output")} value={canvasOutputSummary(canvas, tr)} />}
          <DetailItem label={tr("สร้างเมื่อ", "Created")} value={formatDateTime(createdAt, tr)} />
          <DetailItem label={tr("แก้ไขล่าสุด", "Last Updated")} value={formatDateTime(channel.updated_at, tr)} />
        </dl>
      </div>
    </Card>
  );
}
