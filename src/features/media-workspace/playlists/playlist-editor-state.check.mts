import assert from "node:assert/strict";
import {
  addItems,
  defaultPlayback,
  duplicateItem,
  emptyEditorState,
  isInTrash,
  itemStartSeconds,
  moveItem,
  replaceItem,
  totalItemsDurationSeconds,
} from "./playlist-editor-state.ts";
import type { DraftItem } from "./types";

const items: DraftItem[] = ["a", "b", "c", "d"].map((id) => ({ key: `k-${id}`, mediaAssetId: id, durationSeconds: null, transition: "cut" as const }));

// move down, move up, no-op cases.
assert.deepEqual(moveItem(items, 0, 2).map((i) => i.mediaAssetId), ["b", "c", "a", "d"]);
assert.deepEqual(moveItem(items, 3, 1).map((i) => i.mediaAssetId), ["a", "d", "b", "c"]);
assert.equal(moveItem(items, 1, 1), items);
assert.equal(moveItem(items, 0, -1), items);
assert.equal(moveItem(items, 0, 4), items);
assert.equal(moveItem(items, 9, 0), items);

const empty = emptyEditorState();
assert.deepEqual(empty.items, []);
assert.equal(empty.name, "");
assert.equal(empty.playback.playMode, "sequential");
assert.equal(defaultPlayback().transitionDuration, 1);
assert.equal(defaultPlayback().defaultTransition, "cut"); // ADR 0062 §5, amended v1.3.3

// addItems: appends in selection order, repeats allowed (ADR 0103), video → null / image →
// default duration, every row gets its own key.
const pb = defaultPlayback();
const added = addItems(items, [{ id: "e", kind: "video" }, { id: "b", kind: "image" }, { id: "f", kind: "image" }], pb);
assert.deepEqual(added.map((i) => i.mediaAssetId), ["a", "b", "c", "d", "e", "b", "f"]);
assert.equal(added[4].durationSeconds, null);
assert.equal(added[6].durationSeconds, pb.defaultImageDuration ?? 10);
assert.equal(new Set(added.map((i) => i.key)).size, added.length);
assert.equal(addItems(items, [], pb), items);

// addItems with a placement: the copies take the spot, the rest shift down, the selection repeats whole.
const place = (position: number, quantity: number, ...ids: string[]) =>
  addItems(items, ids.map((id) => ({ id })), pb, { position, quantity });
assert.deepEqual(place(2, 3, "x").map((i) => i.mediaAssetId), ["a", "x", "x", "x", "b", "c", "d"]);
assert.deepEqual(place(1, 2, "x", "y").map((i) => i.mediaAssetId), ["x", "y", "x", "y", "a", "b", "c", "d"]);
assert.deepEqual(place(5, 1, "x").map((i) => i.mediaAssetId), ["a", "b", "c", "d", "x"]);
assert.equal(new Set(place(2, 3, "x").map((i) => i.key)).size, 7);

// addItems with a Remove on time: every added copy gets it, the rows already there are not touched (ADR 0139).
const removeAt = "2027-01-15T16:59:00.000Z";
assert.deepEqual(
  addItems(items, [{ id: "x" }, { id: "y" }], pb, { position: 2, quantity: 2, removeAt }).map((i) => i.removeAt),
  [undefined, removeAt, removeAt, removeAt, removeAt, undefined, undefined, undefined],
);
assert.equal("removeAt" in place(1, 1, "x")[0], false);

// duplicateItem: the copy keeps its overrides, lands right after, under a new key.
const withOverride = items.map((i) => (i.key === "k-b" ? { ...i, durationSeconds: 7, notes: "x" } : i));
const duped = duplicateItem(withOverride, "k-b");
assert.deepEqual(duped.map((i) => i.mediaAssetId), ["a", "b", "b", "c", "d"]);
assert.equal(duped[2].durationSeconds, 7);
assert.equal(duped[2].notes, "x");
assert.notEqual(duped[2].key, "k-b");
assert.equal(duplicateItem(items, "missing"), items);

// replaceItem: only the chosen row changes, even when its asset repeats; overrides stay, the deleted-file mark goes.
const repeated = duplicateItem(
  items.map((i) => (i.key === "k-b" ? { ...i, kind: "image" as const, durationSeconds: 7, notes: "x", fileDeleted: true } : i)),
  "k-b",
);
const replaced = replaceItem(repeated, "k-b", { id: "new", title: "New", kind: "image" }, pb);
assert.deepEqual(replaced.map((i) => i.mediaAssetId), ["a", "new", "b", "c", "d"]);
assert.deepEqual(replaced.map((i) => i.key), repeated.map((i) => i.key));
assert.equal(replaced[1].durationSeconds, 7); // image → image
assert.equal(replaced[1].notes, "x");
assert.equal(replaced[1].title, "New");
assert.equal(replaced[1].fileDeleted, undefined);
assert.equal(replaced[2], repeated[2]);
const toVideo = replaceItem(repeated, "k-b", { id: "clip", kind: "video" }, pb);
assert.equal(toVideo[1].durationSeconds, null);
assert.equal(replaceItem(toVideo, "k-b", { id: "pic", kind: "image" }, pb)[1].durationSeconds, 10);
assert.deepEqual(replaceItem(items, "missing", { id: "new" }, pb), items);

assert.deepEqual(itemStartSeconds([
  { key: "k-a", mediaAssetId: "asset-a", durationSeconds: 10, transition: "cut" },
  { key: "k-b", mediaAssetId: "asset-b", durationSeconds: null, transition: "cut" },
  { key: "k-c", mediaAssetId: "asset-c", durationSeconds: 5, transition: "cut" },
], [{ id: "asset-b", duration_seconds: 20 }], { ...pb, repeat: "loop" }), [0, 10, 30]);

// ADR 0094: a fade overlaps the start of its incoming item and adds no time, so the editor's total
// is media-only for `once` and `loop` alike — the loop_duration the device receives.
const fadeItems = ["a", "b", "c"].map((id) => ({ key: id, mediaAssetId: id, durationSeconds: 10, transition: "fade" as const }));
assert.equal(totalItemsDurationSeconds(fadeItems, [], { ...pb, repeat: "once" }), 30);
assert.deepEqual(itemStartSeconds(fadeItems, [], { ...pb, repeat: "once" }), [0, 10, 20]);
assert.equal(totalItemsDurationSeconds(fadeItems, [], { ...pb, repeat: "loop" }), 30);

// Remove on (ADR 0139): Replace Media clears it, Duplicate keeps it.
const dated = items.map((i) => (i.key === "k-b" ? { ...i, removeAt: "2026-12-31T11:00:00Z" } : i));
assert.equal(replaceItem(dated, "k-b", { id: "new", kind: "image" }, pb)[1].removeAt, undefined);
assert.equal(duplicateItem(dated, "k-b")[2].removeAt, "2026-12-31T11:00:00Z");

// In Trash: missing from a loaded library. An empty library (loading, failed) says nothing, and a deleted file has its own badge.
assert.equal(isInTrash(items[0], [{ id: "b" }]), true);
assert.equal(isInTrash(items[1], [{ id: "b" }]), false);
assert.equal(isInTrash(items[0], []), false);
assert.equal(isInTrash({ ...items[0], fileDeleted: true }, [{ id: "b" }]), false);

console.log("playlist-editor-state.check.mts OK");
