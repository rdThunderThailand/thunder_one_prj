import assert from "node:assert/strict";
import { assetListQueryString, readAssetListSearch, withListDefaults } from "./assets-list-query.ts";
import { kpiFromCounts } from "../domain/overview.ts";
import { assetSummarySchema } from "./assets-list-types.ts";
import { firstAssetListQuery, isFreshSeed, markSeedShown } from "./assets-list-seed.ts";

const defaults = { pageSize: 50, sort: "status_since" } as const;
const category = "11111111-1111-4111-8111-111111111111";

/** What the browser asks for, as in AssetsListView. */
function browserKey(search: string) {
  const parsed = readAssetListSearch(search);
  return parsed.success ? assetListQueryString(withListDefaults(parsed.data, search, defaults)) : null;
}
/** Next's `searchParams` for the same URL. */
function pageParams(search: string) {
  const params = new URLSearchParams(search);
  return Object.fromEntries([...new Set(params.keys())].map((key) => {
    const values = params.getAll(key);
    return [key, values.length > 1 ? values : values[0]];
  }));
}

for (const search of [
  "", "page=2", "pageSize=10", "page_size=100", "sort=created_at", "q=two+words", "q=", "q=%20", "q=a%26b%3Dc", "scan=1", "view=list", "view=list&page=2", "view=list&pageSize=50", "view=list&pageSize=15", "view=list&page=2&pageSize=15", "page=2&pageSize=6", "page=2&pageSize=50", "tab=locations",
  `category_id=${category}&include_child_categories=true`, "status=Available&condition=Good",
  // Invalid for the browser, so the server must not load a list either.
  "page=0", "status=Nope", "custody_id=x", "page=1&page=2", "category_id=not-a-guid",
]) {
  const query = firstAssetListQuery(pageParams(search), defaults);
  assert.equal(query && assetListQueryString(query), browserKey(search), `server and browser differ for "${search}"`);
}
assert.equal(firstAssetListQuery({}, undefined)?.pageSize, 12);
assert.equal(firstAssetListQuery({ view: "list" }, undefined)?.pageSize, 15);
assert.equal(firstAssetListQuery({ q: undefined })?.q, undefined);

// Only the exact request, only once, and only while it is new.
const seed = { key: "page=1", at: Date.now(), data: Promise.resolve(1) };
assert.equal(isFreshSeed(seed, "page=1", seed.at + 59_000), true);
assert.equal(isFreshSeed(seed, "page=1", seed.at + 60_000), false);
assert.equal(isFreshSeed(seed, "page=2"), false);
assert.equal(isFreshSeed(seed, "page=1"), true);
assert.equal(isFreshSeed(null, "page=1"), false);
markSeedShown(seed);
assert.equal(isFreshSeed(seed, "page=1"), false);
assert.equal(isFreshSeed({ ...seed }, "page=1"), true);

// The tiles: Disposed and unknown statuses are not in the total; a bad last month only hides the change line.
const byStatus = (counts: number[]) => ["Available", "Assigned", "In Maintenance", "Retired", "Disposed"].map((status, i) => ({ status, count: counts[i] }));
const now = { byStatus: byStatus([120, 162, 2, 2, 5]), unmapped: 3 };
const tilesOf = (lastMonth: unknown) => {
  const { counts, lastMonth: last } = assetSummarySchema.parse({ ...now, lastMonth });
  return kpiFromCounts(counts, last);
};
const lastMonth = { month: "2026-11", byStatus: byStatus([119, 163, 1, 2, 9]) };
assert.equal(tilesOf(lastMonth).total, 286);
assert.equal(tilesOf(lastMonth).totalDelta, 1);
assert.deepEqual(tilesOf(lastMonth).tiles.map((tile) => tile.delta), [1, -1, 1, 0]);
for (const bad of [undefined, null, "x", {}, { byStatus: [] }, { byStatus: [{ status: "Available", count: 1 }] }, { byStatus: byStatus([-1, 0, 0, 0, 0]) }]) {
  assert.equal(tilesOf(bad).total, 286);
  assert.equal(tilesOf(bad).totalDelta, null);
}
assert.equal(assetSummarySchema.safeParse({ ...now, byStatus: [] }).success, false);

console.log("Asset list first data checks passed.");
