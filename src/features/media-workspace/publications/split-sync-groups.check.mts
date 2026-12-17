import assert from "node:assert/strict";
import type { ChannelListItem } from "../channels/types/index.ts";
import { splitSyncGroupText, splitSyncGroups, unequalZoneSyncWarning, unequalZoneText } from "./split-sync-groups.ts";
import { formatDuration } from "../playlists/duration.ts";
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

assert.equal(splitSyncGroupText(first[0]), "อยู่ในกลุ่มซิงค์ S · ไม่รวม Mid");

// ADR 0135 Decision 3: unequal Zones on a synchronized Group.
const z = (name: string, seconds: number) => ({ id: name, name, seconds });
const unequal = [z("main", 30), z("side", 20)];
const warn = (channelIds: string[], groupIds: string[], zones: Parameters<typeof unequalZoneSyncWarning>[2]) =>
  unequalZoneSyncWarning(channels, { channelIds, groupIds }, zones);
assert.deepEqual(warn(["c1"], [], unequal), { groupNames: ["S"], zones: unequal }); // split pick; c1 is also in independent I
assert.deepEqual(warn([], ["S"], unequal)?.groupNames, ["S"]); // whole Group warns
assert.equal(warn(["c1"], [], [z("main", 30), z("side", 30)]), null);
assert.equal(warn(["c1"], [], [z("main", 30), z("side", 0)]), null); // empty Zone ignored
assert.equal(warn(["c1"], [], [z("main", 30.03), z("side", 30)]), null); // same whole second
assert.equal(warn(["c1"], [], null), null);
assert.equal(warn(["c6"], [], unequal), null); // independent only
assert.deepEqual(warn(["c1", "c4"], [], unequal)?.groupNames, ["S", "T"]);
assert.equal(
  unequalZoneText({ groupNames: ["S"], zones: unequal }),
  "Zone ใน Layout นี้ยาวไม่เท่ากัน (main 30 วิ · side 20 วิ) บนจอในกลุ่มซิงค์ S ทุก Zone จะวนตามความยาวของ Zone เดียว บาง Zone จะเล่นไม่จบ",
);
assert.ok(unequalZoneText({ groupNames: ["S"], zones: [z("main", 90), z("side", 20)] }).includes(`main ${formatDuration(90)}`));
assert.ok(formatDuration(90) === "00:01:30");
assert.ok(unequalZoneText({ groupNames: ["S"], zones: unequal }, (_th, en) => en).includes("(main 30 s · side 20 s)"));
console.log("split-sync-groups ok");
