import assert from "node:assert/strict";
import type { ChannelListItem } from "../channels/types/index.ts";
import { groupMemberIds, groupPickState, tickChannel, tickGroup, viaGroupIds } from "./group-picks.ts";

type GroupRef = { id: string; name: string; playback_mode: "synchronized" | "independent" };
const S: GroupRef = { id: "S", name: "S", playback_mode: "synchronized" };
const T: GroupRef = { id: "T", name: "T", playback_mode: "synchronized" };
const I: GroupRef = { id: "I", name: "I", playback_mode: "independent" };
const H: GroupRef = { id: "H", name: "H", playback_mode: "synchronized" };
const channel = (id: string, groups: GroupRef[], lifecycle = "active") =>
  ({ id, name: id, lifecycle, groups }) as never as ChannelListItem;

// c1 sits in both S and the independent Group I; h2 is inactive (hidden from the Channels list).
const channels = [
  channel("c1", [S, I]),
  channel("c2", [S]),
  channel("c3", [S]),
  channel("c4", [T]),
  channel("c5", [T]),
  channel("c6", [I]),
  channel("h1", [H]),
  channel("h2", [H], "inactive"),
];
const pickable = new Set(["S", "T", "I", "H"]);
const sel = (channelIds: string[], groupIds: string[] = []) => ({ channelIds, groupIds });
const sorted = (ids: string[]) => [...ids].sort();
const same = (actual: { channelIds: string[]; groupIds: string[] }, channelIds: string[], groupIds: string[]) => {
  assert.deepEqual(sorted(actual.channelIds), sorted(channelIds));
  assert.deepEqual(sorted(actual.groupIds), sorted(groupIds));
};
const promotedIds = (r: ReturnType<typeof tickChannel>) => r.promoted.map((g) => g.id);

assert.deepEqual(sorted(groupMemberIds(channels, "S")), ["c1", "c2", "c3"]);
assert.deepEqual(sorted(groupMemberIds(channels, "H")), ["h1", "h2"]); // inactive member counts

// Tick the members one by one: the last one promotes S (c1 is in I too, but I misses c6).
const afterTwo = tickChannel(channels, tickChannel(channels, sel([]), "c2", pickable).selection, "c3", pickable);
same(afterTwo.selection, ["c2", "c3"], []);
assert.deepEqual(afterTwo.promoted, []);
const promote = tickChannel(channels, afterTwo.selection, "c1", pickable);
same(promote.selection, [], ["S"]);
assert.deepEqual(promotedIds(promote), ["S"]);

// Untick a member reached through a whole pick: demote to the other members.
const demote = tickChannel(channels, sel([], ["S"]), "c2", pickable);
same(demote.selection, ["c1", "c3"], []);
assert.deepEqual(demote.promoted, []);
assert.deepEqual(viaGroupIds(channels, sel([], ["S"]), "c2"), ["S"]);
assert.deepEqual(viaGroupIds(channels, sel(["c2"], []), "c2"), []);

// A plain untick; and a Group that is not pickable never promotes.
same(tickChannel(channels, sel(["c4"]), "c4", pickable).selection, [], []);
const notPickable = tickChannel(channels, sel(["c4"]), "c5", new Set(["S"]));
same(notPickable.selection, ["c4", "c5"], []);
assert.deepEqual(notPickable.promoted, []);

// c1 reached through S and I: one untick demotes both.
const both = tickChannel(channels, sel([], ["S", "I"]), "c1", pickable);
same(both.selection, ["c2", "c3", "c6"], []);

// An independent Group promotes too; S reaches 1 of 3 so it does not.
const independent = tickChannel(channels, sel(["c6"]), "c1", pickable);
same(independent.selection, [], ["I"]);
assert.deepEqual(promotedIds(independent), ["I"]);

// A hidden (inactive) member blocks the promote; the Group checkbox still picks it whole.
const hidden = tickChannel(channels, sel([]), "h1", pickable);
same(hidden.selection, ["h1"], []);
assert.deepEqual(hidden.promoted, []);
same(tickGroup(channels, sel([]), "H"), [], ["H"]);

// tickGroup: whole -> off and its members' channel picks go; other picks stay.
same(tickGroup(channels, sel(["c2", "c4"], ["S"]), "S"), ["c4"], []);
same(tickGroup(channels, sel(["c2", "c4"]), "S"), ["c4"], ["S"]);

// groupPickState
assert.deepEqual(groupPickState(channels, sel([], ["S"]), "S"), { state: "whole", picked: 3, total: 3 });
assert.deepEqual(groupPickState(channels, sel(["c1", "c2"]), "S"), { state: "some", picked: 2, total: 3 });
assert.deepEqual(groupPickState(channels, sel([]), "S"), { state: "none", picked: 0, total: 3 });
assert.deepEqual(groupPickState(channels, sel(["h1"]), "H"), { state: "some", picked: 1, total: 2 });

console.log("group-picks ok");
