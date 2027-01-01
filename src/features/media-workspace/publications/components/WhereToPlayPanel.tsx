"use client";

import { useEffect, useMemo, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { classifyApiError } from "@/lib/api/api-error";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../delivery-copy";
import { fetchChannelGroups } from "../../channel-groups/services/channel-groups-api";
import type { ChannelGroup } from "../../channel-groups/types";
import type { ZoneDuration } from "../content-info";
import { ChannelsStep, type ChannelsStepProps } from "./ChannelsStep";
import { GroupsStep } from "./GroupsStep";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";

type TabId = "channels" | "groups";

/** The picker's shared state: the active Channel Groups (fetched once here) and the status line that
 *  shows until the next click. */
export type WherePickerShared = {
  groups: ChannelGroup[] | null;
  groupsError: string | null;
  status: string | null;
  onStatus: (status: string | null) => void;
};

/** Frame 3 "1. Where to Play" — two tabs (ADR 0136): Channels (per-screen picks) and Channel Groups
 *  (whole-Group picks, or some members). A Channel picked directly and one reached through a Group
 *  are independent intents (ADR 0074 §6); the tabs promote and demote between them on a click. */
export function WhereToPlayPanel({ zones, ...props }: ChannelsStepProps & { zones?: readonly ZoneDuration[] | null }) {
  const locale = useAppLocale();
  const tr = trFor(locale);
  const [tab, setTab] = useState<TabId>("channels");
  const [groups, setGroups] = useState<ChannelGroup[] | null>(null);
  const [groupsFailure, setGroupsFailure] = useState<unknown>(null);
  const [status, setStatus] = useState<string | null>(null);
  const channelCount = usePublicationDraftStore((s) => s.channelIds.length);
  const groupCount = usePublicationDraftStore((s) => s.groupIds.length);

  useEffect(() => {
    let alive = true;
    fetchChannelGroups()
      .then((data) => alive && setGroups(data.filter((g) => g.status === "active")))
      .catch((caught) => alive && setGroupsFailure(caught));
    return () => {
      alive = false;
    };
  }, []);

  const shared: WherePickerShared = useMemo(
    () => ({
      groups,
      groupsError: groupsFailure
        ? classifyApiError(groupsFailure, trFor(locale)("โหลด Channel Groups ไม่สำเร็จ", "Could not load Channel Groups.")).message
        : null,
      status,
      onStatus: setStatus,
    }),
    [groups, groupsFailure, status, locale],
  );
  const tabs: { id: TabId; label: string; count: number; title: string }[] = [
    { id: "channels", label: "Channels", count: channelCount, title: tr(`เลือกแบบรายจอ ${channelCount} จอ`, `${channelCount} picked one by one`) },
    { id: "groups", label: "Channel Groups", count: groupCount, title: tr(`เลือกแบบทั้งกลุ่ม ${groupCount} กลุ่ม`, `${groupCount} picked as a whole Group`) },
  ];

  return (
    <Tabs
      value={tab}
      onValueChange={(value) => setTab(value as TabId)}
      className="flex min-h-0 flex-1 flex-col gap-3"
    >
      <TabsList className="grid h-auto w-full grid-cols-2 gap-1 p-0.5">
        {tabs.map((t) => (
          <TabsTrigger
            key={t.id}
            value={t.id}
            className="gap-1.5 px-2 py-1.5 text-xs hover:text-foreground"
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
        className="mt-0"
      >
        <ChannelsStep
          {...props}
          zones={zones}
          shared={shared}
        />
      </TabsContent>
      <TabsContent
        value="groups"
        className="mt-0"
      >
        <GroupsStep
          channels={props.channels ?? []}
          zones={zones}
          shared={shared}
        />
      </TabsContent>
    </Tabs>
  );
}
