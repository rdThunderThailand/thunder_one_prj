import assert from "node:assert/strict";
import { bellFeed } from "./bell-feed.ts";
import type { ReturnNoticeItem } from "./return-notices.ts";

const notice = (id: string, at: string): ReturnNoticeItem => ({ id, at, kind: "task", title: id, dateNote: "", href: "/", bellOnly: true });
const returns = [notice("r2", "2026-12-30T03:00:00Z"), notice("r1", "2026-12-28T03:00:00Z")];
const transfers = [notice("t1", "2026-12-29T03:00:00Z")];
const work = { items: [{ id: "w1" }], available: true };
const none = { items: [], available: true };
const ids = (feed: { items: { id: string }[] }) => feed.items.map((item) => item.id);

// Both sources by date, then My Work.
assert.deepEqual(ids(bellFeed([returns, transfers], work)), ["r2", "t1", "r1", "w1"]);
// A failed read hides nothing else.
assert.deepEqual(ids(bellFeed([null, transfers], work)), ["t1", "w1"]);
assert.equal(bellFeed([null, null], work).available, true);
assert.equal(bellFeed([returns, null], { items: [], available: false }).available, true);
// Nothing to show: "all caught up" only when nothing failed.
assert.equal(bellFeed([[], []], none).available, true);
assert.equal(bellFeed([[], null], none).available, false);
assert.equal(bellFeed([[], []], { items: [], available: false }).available, false);

console.log("bell-feed checks passed");
