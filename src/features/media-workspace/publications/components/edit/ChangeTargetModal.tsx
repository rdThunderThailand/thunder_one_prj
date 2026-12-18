"use client";

import { useEffect, useMemo, useState } from "react";
import { useAppLocale } from "@/lib/use-app-locale";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { fetchChannelGroups } from "../../../channel-groups/services/channel-groups-api";
import type { ChannelGroup } from "../../../channel-groups/types";
import type { ChannelListItem } from "../../../channels/types";
import { trFor } from "../../delivery-copy";
import { groupMemberIds } from "../../group-picks";
import { useGroupPickClicks } from "../../hooks/useGroupPicks";
import {
  reachedChannels,
  selectionFromTargets,
  targetableChannels,
  targetsFromSelection,
  targetSummary,
  type TargetSelection,
} from "../../target-picker";
import type { ProgramContent } from "../../program-edit";
import type { PublicationTarget } from "../../types";
import { GroupPickList } from "../GroupPickList";
import { SplitSyncGroupNotice } from "../SplitSyncGroupNotice";
import { ChangeTargetChannels, NO_CHANNEL_FILTERS } from "./ChangeTargetChannels";
import { useProgramZoneDurations } from "./useProgramZoneDurations";
import { SelectedTargetPanel } from "./SelectedTargetPanel";

/** Frame 07 "Change Target" (ADR 0136 amendment): the wizard's two tabs, Channels and Channel Groups, staged
 *  locally; Apply replaces `targets` in one patch. */
export function ChangeTargetModal({
  content,
  targets,
  channels: allChannels,
  onClose,
  onApply,
}: {
  content: ProgramContent;
  targets: PublicationTarget[];
  channels: ChannelListItem[];
  onClose: () => void;
  onApply: (targets: PublicationTarget[]) => void;
}) {
  const tr = trFor(useAppLocale());
  const channels = useMemo(() => targetableChannels(allChannels), [allChannels]);
  const [selection, setSelection] = useState<TargetSelection>(() => selectionFromTargets(targets));
  const [groups, setGroups] = useState<ChannelGroup[] | null>(null);
  const [groupsError, setGroupsError] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [filters, setFilters] = useState(NO_CHANNEL_FILTERS);
  // Only the unequal-Zone warning reads it here, and a Playlist has one Zone: skip that fetch.
  const layoutZones = useProgramZoneDurations(content, content.type === "composition");

  useEffect(() => {
    let alive = true;
    fetchChannelGroups()
      .then((data) => alive && setGroups(data))
      .catch(() => alive && setGroupsError(true));
    return () => {
      alive = false;
    };
  }, []);

  const activeGroups = useMemo(() => (groups === null ? null : groups.filter((g) => g.status === "active")), [groups]);
  // Group members include Channels that are not targetable, so the picks see the full list.
  const picks = useGroupPickClicks(allChannels, activeGroups ?? [], selection, (next) => setSelection(next), setStatus);
  const summary = targetSummary(channels, selection);
  const reachedCount = reachedChannels(channels, selection).length;
  const applied = targetsFromSelection(targets, selection, channels, groups ?? []);
  // Selected list shows what Apply will store, so a Group whose name is gone still reads.
  const selectedRows = applied.filter((t) => t.target_type !== "device");
  const tabs = [
    { id: "channels", label: "Channels", count: selection.channelIds.length, title: tr(`เลือกแบบรายจอ ${selection.channelIds.length} จอ`, `${selection.channelIds.length} picked one by one`) },
    { id: "groups", label: "Channel Groups", count: selection.groupIds.length, title: tr(`เลือกแบบทั้งกลุ่ม ${selection.groupIds.length} กลุ่ม`, `${selection.groupIds.length} picked as a whole group`) },
  ];
  const statusLine = status && (
    <p
      role="status"
      className="text-sm text-primary"
    >
      {status}
    </p>
  );

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent className="max-w-6xl gap-0 p-0">
        <DialogHeader className="border-b border-border px-6 py-4">
          <DialogTitle>{tr("เปลี่ยนเป้าหมาย", "Change Target")}</DialogTitle>
          <DialogDescription>{tr("เลือก Channel หรือ Channel Group ที่ต้องการแสดง Program นี้", "Choose the Channel or Channel Group that shows this Program")}</DialogDescription>
        </DialogHeader>
        <div className="grid min-h-[30rem] grid-cols-[minmax(0,1fr)_20rem]">
          <Tabs
            defaultValue="channels"
            className="flex min-w-0 flex-col border-r border-border p-4"
          >
            <TabsList className="self-start">
              {tabs.map((t) => (
                <TabsTrigger
                  key={t.id}
                  value={t.id}
                  className="gap-1.5"
                >
                  {t.label}
                  {t.count > 0 && (
                    <span
                      title={t.title}
                      className="rounded-full bg-accent px-1.5 text-2xs font-semibold text-primary"
                    >
                      {t.count}
                    </span>
                  )}
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent
              value="channels"
              className="mt-3 grid min-h-0 flex-1 grid-cols-[11rem_minmax(0,1fr)] gap-4"
            >
              <ChangeTargetChannels
                channels={channels}
                allChannels={allChannels}
                groups={activeGroups}
                selection={selection}
                zones={layoutZones}
                status={status}
                picks={picks}
                filters={filters}
                onFilters={setFilters}
              />
            </TabsContent>
            <TabsContent
              value="groups"
              className="mt-3 flex flex-col"
            >
              <GroupPickList
                channels={allChannels}
                groups={activeGroups}
                groupsError={groupsError ? tr("โหลด Channel Group ไม่สำเร็จ", "Could not load Channel Groups.") : null}
                selection={selection}
                onTickGroup={picks.onTickGroup}
                onTickChannel={picks.onTickChannel}
                notice={
                  <>
                    {statusLine}
                    <SplitSyncGroupNotice
                      channels={allChannels}
                      selection={selection}
                      zones={layoutZones}
                      showSplits={false}
                    />
                  </>
                }
              />
            </TabsContent>
          </Tabs>
          <SelectedTargetPanel
            rows={selectedRows}
            summary={summary}
            groupChannelCount={(groupId) => groupMemberIds(allChannels, groupId).length}
            onClear={() => {
              setSelection({ channelIds: [], groupIds: [] });
              setStatus(null);
            }}
            onRemove={(target) => {
              // A Channel row is a direct pick: drop just that pick, even when a whole-Group pick also reaches it.
              if (target.target_type === "group") picks.onClearGroup(target.group_id!);
              else {
                setSelection((s) => ({ ...s, channelIds: s.channelIds.filter((id) => id !== target.channel_id) }));
                setStatus(null);
              }
            }}
          />
        </div>
        <DialogFooter className="border-t border-border px-6 py-4">
          <Button
            variant="outline"
            onClick={onClose}
          >
            {tr("ยกเลิก", "Cancel")}
          </Button>
          <Button
            disabled={selectedRows.length === 0}
            onClick={() => onApply(applied)}
          >
            {tr(`นำไปใช้ (${reachedCount} Channel)`, `Apply (${reachedCount} ${reachedCount === 1 ? "channel" : "channels"})`)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
