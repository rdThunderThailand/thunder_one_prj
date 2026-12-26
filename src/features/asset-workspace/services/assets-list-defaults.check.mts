import assert from "node:assert/strict";
import { assetView, fitSmallScreen, followsScreen, readAssetListSearch, withListDefaults } from "./assets-list-query.ts";

const defaults = { pageSize: 50, sort: "status_since" } as const;
const read = (search: string) => {
  const parsed = readAssetListSearch(search);
  assert.ok(parsed.success);
  return parsed.data;
};

// Cards open first and always read 12; the org page size is for the list.
assert.equal(assetView(""), "cards");
assert.equal(assetView("view=nope"), "cards");
assert.equal(withListDefaults(read(""), "", undefined).pageSize, 12);
assert.equal(withListDefaults(read(""), "", undefined).sort, "created_at");
const start = withListDefaults(read("status=Available"), "status=Available", defaults);
assert.equal(start.pageSize, 12);
assert.equal(start.sort, "status_since");
assert.equal(start.status, "Available");

// The list: page 1 reads 15 rows for the screen to fit, or the org's 50 or 100. 25 is also Core's answer for "never chosen".
const listSize = (pageSize?: 25 | 50 | 100) =>
  withListDefaults(read("view=list"), "view=list", pageSize && { pageSize, sort: "created_at" }).pageSize;
assert.deepEqual([listSize(), listSize(25), listSize(50), listSize(100)], [15, 15, 50, 100]);
const rowSize = (search: string) => withListDefaults(read(`view=list&${search}`), `view=list&${search}`).pageSize;
// Later pages carry their size; an older link without one keeps its 10.
assert.deepEqual(["page=2&pageSize=10", "page=2&pageSize=15", "page=2"].map(rowSize), [10, 15, 10]);
// A picked size wins, also 10 and 15 on page 1.
assert.deepEqual(["pageSize=10", "pageSize=15", "pageSize=25"].map(rowSize), [10, 15, 25]);

// 6 of the 12 cards on a smaller screen, paged by 6: page 2 then starts at the 7th card.
const rows = Array.from({ length: 12 }, (_, index) => index);
const first = { rows, page: 1, pageSize: 12, total: 13, totalPages: 2 };
assert.deepEqual(fitSmallScreen(first, ""), { rows: rows.slice(0, 6), page: 1, pageSize: 6, total: 13, totalPages: 3 });
assert.equal(fitSmallScreen(first, "pageSize=12").pageSize, 6);
assert.equal(fitSmallScreen({ ...first, page: 2 }, "page=2&pageSize=12").pageSize, 12);
assert.equal(fitSmallScreen({ ...first, pageSize: 50 }, "").rows.length, 12);

// 10 of the 15 rows on a smaller screen, paged by 10: the 5 hidden ones open page 2.
const listRows = Array.from({ length: 15 }, (_, index) => index);
const firstRows = { rows: listRows, page: 1, pageSize: 15, total: 31, totalPages: 3 };
const small = { rows: listRows.slice(0, 10), page: 1, pageSize: 10, total: 31, totalPages: 4 };
assert.deepEqual(fitSmallScreen(firstRows, "view=list"), small);
// Page 1 stays as it is while page 2 loads.
assert.deepEqual(fitSmallScreen(firstRows, "view=list&page=2&pageSize=10"), small);
// Picked 15, saved 50 and later pages are never cut.
for (const picked of ["view=list&pageSize=15", "view=list&page_size=15", "view=list&page=2&pageSize=15"]) {
  assert.equal(fitSmallScreen(firstRows, picked), firstRows);
}
for (const other of [{ ...firstRows, page: 2 }, { ...firstRows, pageSize: 50 }, { ...firstRows, pageSize: 10 }]) {
  assert.equal(fitSmallScreen(other, "view=list"), other);
}
assert.equal(followsScreen({ page: 1, pageSize: 15 }, "view=list"), true);
assert.equal(followsScreen({ page: 1, pageSize: 15 }, "view=list&pageSize=15"), false);

// The URL wins, key by key.
assert.equal(withListDefaults(read("view=list&pageSize=25"), "view=list&pageSize=25", defaults).pageSize, 25);
assert.equal(withListDefaults(read("pageSize=10"), "pageSize=10", defaults).sort, "status_since");
assert.equal(withListDefaults(read("sort=created_at"), "sort=created_at", defaults).sort, "created_at");
assert.equal(withListDefaults(read("view=list&sort=created_at"), "view=list&sort=created_at", defaults).pageSize, 50);
// An old bookmarked page_size counts as the URL naming a size.
assert.equal(withListDefaults(read("view=list&page_size=100"), "view=list&page_size=100", defaults).pageSize, 100);

// Cards: page 1 always reads 12 for the screen to fit; later pages keep 6 or 12 and nothing else.
const cardSize = (search: string) => withListDefaults(read(search), search, defaults).pageSize;
assert.deepEqual(["pageSize=50", "pageSize=6", "page_size=100", "page=1&pageSize=6"].map(cardSize), [12, 12, 12, 12]);
assert.deepEqual(["page=2&pageSize=6", "page=2&pageSize=12", "page=2&pageSize=50", "page=2"].map(cardSize), [6, 12, 12, 12]);

console.log("Asset list org defaults checks passed.");
