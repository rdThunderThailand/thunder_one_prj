"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ChevronDownIcon, SearchIcon } from "@/components/ui/icons";
import type { ChannelListItem } from "../../channels/types";
import { canBeProgramTarget } from "../../channels/lifecycle-actions";
import type { ChannelGroup } from "../../channel-groups/types";
import { groupMemberIds, groupPickState } from "../group-picks";
import { splitSyncGroups, splitSyncGroupText } from "../split-sync-groups";
import { reachedChannels, type TargetSelection } from "../target-picker";
import { GroupModeTag, PickBox } from "./GroupPickParts";

/** The Channel Groups list of ADR 0136, shared by the wizard's Groups tab and Change Target: search, the
 *  Group rows (whole / some / none checkbox, expand to members) and the split line. Selection and clicks
 *  come from the caller; `notice` renders right after the hint line. */
export function GroupPickList({
  channels,
  groups,
  groupsError,
  selection,
  onTickGroup,
  onTickChannel,
  notice,
}: {
  channels: readonly ChannelListItem[];
  groups: readonly ChannelGroup[] | null;
  groupsError: string | null;
  selection: TargetSelection;
  onTickGroup: (groupId: string) => void;
  onTickChannel: (channelId: string) => void;
  notice?: ReactNode;
}) {
  const [search, setSearch] = useState("");
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(new Set());

  const reachedIds = useMemo(() => new Set(reachedChannels(channels, selection).map((c) => c.id)), [channels, selection]);
  const splits = useMemo(() => splitSyncGroups(channels, selection), [channels, selection]);
  const q = search.trim().toLowerCase();
  const rows = (groups ?? []).flatMap((group) => {
    const members = channels.filter((c) => groupMemberIds(channels, group.id).includes(c.id));
    const nameHit = q === "" || group.name.toLowerCase().includes(q);
    const shown = nameHit ? members : members.filter((c) => c.name.toLowerCase().includes(q));
    // A Group whose name matches stays listed even with no members (or while Channels load).
    return nameHit || shown.length > 0 ? [{ group, members, shown, nameHit }] : [];
  });
  const toggleOpen = (id: string) =>
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search channel groups..."
          className="w-full rounded-lg border border-border py-2 pl-9 pr-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
        />
      </div>
      <p className="text-xs text-muted-foreground">ติ๊กกลุ่ม = ทุกจอในกลุ่ม · กด ▾ เพื่อเลือกบางจอ</p>

      {notice}

      {groups === null && <p className="text-xs text-muted-foreground">{groupsError ?? "Loading channel groups..."}</p>}
      {groups !== null && groupsError && <p className="text-xs text-error">{groupsError}</p>}
      {groups !== null && groups.length === 0 && (
        <p className="text-xs text-muted-foreground">No Channel Groups available yet — create one first.</p>
      )}
      {groups !== null && groups.length > 0 && rows.length === 0 && (
        <p className="text-xs text-muted-foreground">No channel groups match your search.</p>
      )}

      <div className="flex flex-col gap-2">
        {rows.map(({ group, members, shown, nameHit }) => {
          const pick = groupPickState(channels, selection, group.id);
          const isSync = group.playback_mode === "synchronized";
          const open = openIds.has(group.id) || !nameHit;
          const split = splits.find((s) => s.groupId === group.id);
          const line =
            pick.state === "whole"
              ? `ทั้งกลุ่ม ${pick.total} จอ${isSync ? " · เริ่มเล่นพร้อมกัน" : ""}`
              : pick.state === "some"
                ? `เลือกบางจอ (${pick.picked} จาก ${pick.total})`
                : `${pick.total} channels`;
          return (
            <div
              key={group.id}
              className={`rounded-lg border ${pick.state === "none" ? "border-border" : "border-primary/30 bg-accent"}`}
            >
              <div className="flex items-center gap-3 p-3">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={pick.state === "whole" ? true : pick.state === "some" ? "mixed" : false}
                  aria-label={`Select whole group ${group.name}`}
                  title={pick.state === "whole" ? "เอาออกทั้งกลุ่ม" : "เลือกทั้งกลุ่ม (ทุกจอ)"}
                  onClick={() => onTickGroup(group.id)}
                  className="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
                >
                  <PickBox checked={pick.state === "whole" ? true : pick.state === "some" ? "mixed" : false} />
                </button>
                <button
                  type="button"
                  aria-expanded={open}
                  title={open ? "ซ่อนจอในกลุ่ม" : "ดูจอในกลุ่ม แล้วเลือกบางจอ"}
                  onClick={() => toggleOpen(group.id)}
                  className="flex min-w-0 flex-1 items-center gap-2 rounded text-left hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-foreground">{group.name}</span>
                      <GroupModeTag
                        mode={group.playback_mode}
                        label={isSync ? "Synchronized" : "Independent"}
                      />
                    </span>
                    <span className="block text-xs text-muted-foreground">{line}</span>
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {pick.picked}/{pick.total}
                  </span>
                  <ChevronDownIcon className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
                </button>
              </div>
              {open && (
                <div className="flex flex-col gap-1 px-3 pb-3">
                  {shown.map((member) => (
                    <MemberRow
                      key={member.id}
                      member={member}
                      ticked={reachedIds.has(member.id)}
                      via={member.groups?.find((g) => selection.groupIds.includes(g.id))?.name}
                      onTick={() => onTickChannel(member.id)}
                    />
                  ))}
                  {shown.length < members.length && (
                    <p className="text-xs text-muted-foreground">{shown.length} จาก {members.length} จอ ตรงกับคำค้น</p>
                  )}
                </div>
              )}
              {split && isSync && (
                <p className="px-3 pb-3 text-xs text-muted-foreground">{splitSyncGroupText(split)}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MemberRow({
  member,
  ticked,
  via,
  onTick,
}: {
  member: ChannelListItem;
  ticked: boolean;
  via?: string;
  onTick: () => void;
}) {
  const targetable = canBeProgramTarget(member);
  const title = !targetable
    ? "เลือกจอนี้ไม่ได้ (Channel ไม่ได้ active)"
    : via
      ? `เลือกมาจากทั้งกลุ่ม ${via} · เอาติ๊กออก = แยกจอนี้ออกจากกลุ่ม`
      : ticked
        ? "เอาจอนี้ออก"
        : "เลือกจอนี้";
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={ticked}
      disabled={!targetable}
      title={title}
      onClick={onTick}
      className="flex items-center gap-2 rounded-md px-1.5 py-1 text-left text-sm text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
    >
      <PickBox checked={ticked} />
      <span className="min-w-0 flex-1 truncate">{member.name}</span>
      {via && <span className="shrink-0 text-ui font-medium text-primary">ผ่านกลุ่ม</span>}
    </button>
  );
}
