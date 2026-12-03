import assert from "node:assert/strict";
import type { ChannelListItem } from "../channels/types/index.ts";
import { SPLIT_SYNC_OBLIGATIONS, splitSyncGroupText, splitSyncGroups } from "./split-sync-groups.ts";
import { selectionFromTargets } from "./target-picker.ts";

type GroupRef = { id: string; name: string; playback_mode: "synchronized" | "independent" };
const S: GroupRef = { id: "S", name: "S", playback_mode: "synchronized" };
const T: GroupRef = { id: "T", name: "T", playback_mode: "synchronized" };
const I: GroupRef = { id: "I", name: "I", playback_mode: "independent" };
const channel = (id: string, name: string, groups: GroupRef[]) => ({ id, name, lifecycle: "active", groups }) as never as ChannelListItem;

// Named so that insertion order is not alphabetical; c1 sits in both S and the independent Group I.
const channels = [
  channel("c1", "Zeta", [S, I]),
  channel("c2", "Alpha", [S]),
  channel("c3", "Mid", [S]),
  channel("c4", "Four", [T]),
  channel("c5", "Five", [T]),
  channel("c6", "Six", [I]),
];
const pick = (channelIds: string[], groupIds: string[] = []) => splitSyncGroups(channels, { channelIds, groupIds });

const first = pick(["c1", "c2"]);
assert.deepEqual(first, [{ groupId: "S", groupName: "S", reached: ["Alpha", "Zeta"], missing: ["Mid"] }]);
assert.deepEqual(pick(["c1"], ["S"]), []); // Group picked whole plus a member
assert.deepEqual(pick(["c1", "c2", "c3"]), []); // every member picked directly
const viaIndependent = pick([], ["I"]);
assert.equal(viaIndependent.length, 1); // an independent Group cannot slip past the warning
assert.equal(viaIndependent[0].groupId, "S");
assert.deepEqual(viaIndependent[0].reached, ["Zeta"]);
assert.deepEqual(pick(["c6"]), []);
assert.deepEqual(
  splitSyncGroups(
    channels,
    selectionFromTargets([
      { target_type: "channel", channel_id: "c1", name: "Zeta" },
      { target_type: "channel", channel_id: "c2", name: "Alpha" },
    ]),
  ),
  first,
); // saved targets
assert.deepEqual(pick(["c1", "c4"]).map((s) => s.groupId), ["S", "T"]);

// An inactive member still counts as missing (the full list is passed, never targetableChannels).
const withInactive = [...channels.slice(0, 2), { ...channels[2], lifecycle: "inactive" } as ChannelListItem];
assert.deepEqual(splitSyncGroups(withInactive, { channelIds: ["c1", "c2"], groupIds: [] })[0].missing, ["Mid"]);

assert.equal(splitSyncGroupText(first[0]), "กลุ่มซิงค์ S: Program นี้เล่นแค่ Alpha, Zeta ไม่รวม Mid");
assert.ok(SPLIT_SYNC_OBLIGATIONS.includes("เริ่มเวลาเดียวกันเป๊ะ"));
console.log("split-sync-groups ok");
