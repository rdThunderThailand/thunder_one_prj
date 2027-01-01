import assert from "node:assert/strict";
import { blockerSummary, isDeleteBlocked, isInUse, trashHolders, trashUsageLoadingCopy, usageSummary } from "./asset-usage.ts";

const empty = { playlists: [], layouts: [], programs: [], coverOf: [], history: false };
const used = {
  ...empty,
  playlists: [{ id: "p1", name: "Lobby" }, { id: "p2", name: "Menu" }],
  programs: [{ id: "g1", name: "Morning", status: "active" as const, startsAt: null, endsAt: null, onAir: true }],
};

assert.equal(isInUse(undefined), false);
assert.equal(isInUse(empty), false);
// a cover or past broadcast alone is not Usage — trashing it must not warn
assert.equal(isInUse({ ...empty, coverOf: [{ id: "p1", name: "Lobby" }], history: true }), false);
assert.equal(isInUse(used), true);

assert.equal(usageSummary(empty), "");
assert.equal(usageSummary(used), "2 Playlists · 1 Program");

// held only from Trash: named, but it is not Usage, so nothing warns
const inTrash = { ...empty, trashedPlaylists: [{ id: "p3", name: "Old" }], trashedLayouts: [{ id: "c1", name: "Wall" }] };
assert.equal(isInUse(inTrash), false);
assert.equal(usageSummary(inTrash), "2 in Trash");
assert.equal(usageSummary({ ...used, trashedLayouts: inTrash.trashedLayouts }), "2 Playlists · 1 Program · 1 in Trash");
assert.deepEqual(trashHolders(inTrash).map((item) => `${item.noun} ${item.name}`), ["Playlist Old", "Layout Wall"]);
// an older Core does not send the two lists
assert.deepEqual(trashHolders(empty), []);

assert.equal(blockerSummary({ playlists: [], layouts: [], programs: [], history: true }), "");
assert.equal(
  blockerSummary({ playlists: [{ id: "p1", name: "Lobby" }], layouts: [{ id: "c1", name: "L" }], programs: [], history: true }),
  "1 Playlist · 1 Layout",
);

assert.equal(trashUsageLoadingCopy(1), "Checking where this file is used…");
assert.equal(trashUsageLoadingCopy(2), "Checking where these files are used…");

assert.equal(isDeleteBlocked({ deleted: false }), true);
assert.equal(isDeleteBlocked({ deleted: true }), false);
// an older Core route drops the result: treat as done, the refresh shows the truth
assert.equal(isDeleteBlocked({}), false);

console.log("asset-usage.check ok");
