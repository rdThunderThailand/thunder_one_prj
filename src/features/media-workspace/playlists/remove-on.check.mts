import assert from "node:assert/strict";
import {
  defaultRemoveAt,
  dropDue,
  formatRemoveFull,
  formatRemoveShort,
  futureRemoveAt,
  hasRemoveOnChange,
  isDue,
  lastRemoveAtWhenAllSet,
  removeAtParts,
} from "./remove-on.ts";
import type { DraftItem } from "./types";

const item = (key: string, removeAt?: string): DraftItem => ({
  key,
  mediaAssetId: key,
  durationSeconds: null,
  transition: "cut",
  ...(removeAt ? { removeAt } : {}),
});
// 2026-12-16 10:00 in Bangkok.
const now = Date.parse("2026-12-16T03:00:00Z");
const past = "2026-12-16T02:59:59Z";
const future = "2026-12-31T11:00:00Z"; // 31 Dec 18:00 Bangkok

// due: exactly now counts, a missing time never does.
assert.equal(isDue(undefined, now), false);
assert.equal(isDue(past, now), true);
assert.equal(isDue("2026-12-16T03:00:00Z", now), true);
assert.equal(isDue(future, now), false);

// dropDue keeps order and reports the dropped keys.
const dropped = dropDue([item("a"), item("b", past), item("c", future)], now);
assert.deepEqual(dropped.items.map((i) => i.key), ["a", "c"]);
assert.deepEqual(dropped.droppedKeys, ["b"]);

// changes: set, changed, cleared; a pure reorder or a removed row is not one.
const base = [item("a"), item("b", future)];
assert.equal(hasRemoveOnChange(base, [item("b", future), item("a")]), false);
assert.equal(hasRemoveOnChange(base, [item("a")]), false);
assert.equal(hasRemoveOnChange(base, [item("a", future), item("b", future)]), true);
assert.equal(hasRemoveOnChange(base, [item("a"), item("b", "2027-01-01T00:00:00Z")]), true);
assert.equal(hasRemoveOnChange(base, [item("a"), item("b")]), true);
assert.equal(hasRemoveOnChange(base, [...base, item("c", future)]), true);
assert.equal(hasRemoveOnChange(base, [...base, item("c")]), false);

// every item dated: the latest time, otherwise null.
assert.equal(lastRemoveAtWhenAllSet([]), null);
assert.equal(lastRemoveAtWhenAllSet([item("a", future), item("b")]), null);
assert.equal(lastRemoveAtWhenAllSet([item("a", future), item("b", "2027-01-01T00:00:00Z"), item("c", past)]), "2027-01-01T00:00:00Z");

// default: 30 days from today (Bangkok) at 23:59.
assert.deepEqual(removeAtParts(defaultRemoveAt(now)), { date: "2027-01-15", time: "23:59" });
// Late evening UTC is already tomorrow in Bangkok.
assert.equal(removeAtParts(defaultRemoveAt(Date.parse("2026-12-16T20:00:00Z"))).date, "2027-01-16");

// a past time is not applied.
assert.equal(futureRemoveAt("2026-12-16", "09:59", now), null);
assert.equal(futureRemoveAt("2026-12-16", "10:00", now), null);
assert.equal(futureRemoveAt("2026-12-31", "18:00", now), future.replace("Z", ".000Z"));

// display
assert.equal(formatRemoveShort(future, now), "31 Dec, 18:00");
assert.equal(formatRemoveShort("2027-01-05T03:00:00Z", now), "5 Jan 2027, 10:00");
assert.equal(formatRemoveFull(future), "31/12/2026 18:00");

console.log("remove-on.check: ok");
