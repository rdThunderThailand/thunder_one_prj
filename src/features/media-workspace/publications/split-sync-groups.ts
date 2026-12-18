import type { ChannelListItem } from "../channels/types/index.ts";
import type { ZoneDuration } from "./content-info.ts";
import { formatDuration } from "../playlists/duration.ts";
import type { Tr } from "./delivery-copy.ts";
import { reachedChannels, type TargetSelection } from "./target-picker.ts";

// The wizard is Thai only; the Edit page's dialogs pass their own `tr`.
const thai: Tr = (th) => th;

export type SplitSyncGroup = { groupId: string; groupName: string; reached: string[]; missing: string[] };

/**
 * Synchronized Groups that `selection` reaches only in part. Members come from `channels[].groups`.
 * A Group picked whole is complete. Pass the full Channel list: an inactive member still counts as missing.
 */
export function splitSyncGroups(channels: readonly ChannelListItem[], selection: TargetSelection): SplitSyncGroup[] {
  const reachedIds = new Set(reachedChannels(channels, selection).map((c) => c.id));
  const members = new Map<string, { name: string; channels: ChannelListItem[] }>();
  for (const channel of channels) {
    for (const group of channel.groups ?? []) {
      if (group.playback_mode !== "synchronized") continue;
      const entry = members.get(group.id) ?? { name: group.name, channels: [] };
      entry.channels.push(channel);
      members.set(group.id, entry);
    }
  }

  const names = (list: readonly ChannelListItem[]) => list.map((c) => c.name).sort((a, b) => a.localeCompare(b));
  return [...members.entries()]
    .flatMap(([groupId, { name, channels: all }]) => {
      const reached = all.filter((c) => reachedIds.has(c.id));
      const missing = all.filter((c) => !reachedIds.has(c.id));
      return reached.length > 0 && missing.length > 0
        ? [{ groupId, groupName: name, reached: names(reached), missing: names(missing) }]
        : [];
    })
    .sort((a, b) => a.groupName.localeCompare(b.groupName));
}

export function splitSyncGroupText(split: SplitSyncGroup, tr: Tr = thai): string {
  const missing = split.missing.join(", ");
  return tr(`อยู่ในกลุ่มซิงค์ ${split.groupName} · ไม่รวม ${missing}`, `In sync Group ${split.groupName} · without ${missing}`);
}

export type UnequalZoneWarning = { groupNames: string[]; zones: ZoneDuration[] };

/**
 * ADR 0135 Decision 3: a Layout whose Zones differ in length on a synchronized Group. Every Zone loops
 * to one Zone's length, so some never finish. A Zone with no media (0 s) is ignored.
 */
export function unequalZoneSyncWarning(
  channels: readonly ChannelListItem[],
  selection: TargetSelection,
  zones: readonly ZoneDuration[] | null | undefined,
): UnequalZoneWarning | null {
  const played = (zones ?? []).filter((zone) => zone.seconds > 0);
  // Compare whole seconds, as the text shows them: a sub-second gap cuts nothing a viewer sees.
  if (played.length < 2 || played.every((zone) => Math.round(zone.seconds) === Math.round(played[0].seconds))) return null;

  const names = new Set<string>();
  for (const channel of reachedChannels(channels, selection)) {
    for (const group of channel.groups ?? []) {
      if (group.playback_mode === "synchronized") names.add(group.name);
    }
  }
  return names.size > 0 ? { groupNames: [...names].sort((a, b) => a.localeCompare(b)), zones: played } : null;
}

/** "30 วิ" / "30 s" under a minute, otherwise HH:MM:SS. */
export function formatZoneSeconds(seconds: number, tr: Tr = thai): string {
  return seconds < 60 ? `${Math.round(seconds)} ${tr("วิ", "s")}` : formatDuration(seconds);
}

export function unequalZoneText(w: UnequalZoneWarning, tr: Tr = thai): string {
  const zones = w.zones.map((zone) => `${zone.name} ${formatZoneSeconds(zone.seconds, tr)}`).join(" · ");
  const groups = w.groupNames.join(", ");
  return tr(
    `Zone ใน Layout นี้ยาวไม่เท่ากัน (${zones}) บนจอในกลุ่มซิงค์ ${groups} ทุก Zone จะวนตามความยาวของ Zone เดียว บาง Zone จะเล่นไม่จบ`,
    `The Zones in this Layout differ in length (${zones}). On screens in sync Group ${groups} every Zone loops to the length of one Zone, so some Zones will not finish.`,
  );
}
