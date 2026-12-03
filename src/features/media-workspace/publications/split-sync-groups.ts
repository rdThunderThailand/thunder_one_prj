import type { ChannelListItem } from "../channels/types/index.ts";
import { reachedChannels, type TargetSelection } from "./target-picker.ts";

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

export function splitSyncGroupText(split: SplitSyncGroup): string {
  return `กลุ่มซิงค์ ${split.groupName}: Program นี้เล่นแค่ ${split.reached.join(", ")} ไม่รวม ${split.missing.join(", ")}`;
}

export const SPLIT_SYNC_OBLIGATIONS =
  "จอในกลุ่มจะยังเล่นตรงจังหวะกันก็ต่อเมื่อ Program ของจอที่เหลือเริ่มเวลาเดียวกันเป๊ะ (ไม่ใช้ \"เริ่มทันที\") ความยาว loop เท่ากัน (ถ้าเป็น Layout: ทุก Zone ในทุก Layout ต้องยาวเท่ากัน) และไม่มี Program อื่นซ้อนบนจอชุดนี้ในช่วงเวลานั้น ตอนเริ่มเล่นแต่ละชุดจะสลับเนื้อหาไม่พร้อมกัน แล้วค่อยเข้าจังหวะเดียวกัน";
