/** Run: node src/features/asset-workspace/domain/category-icons.check.mts */
import assert from "node:assert/strict";
import { CATEGORY_ICON_GROUPS, categoryIconOption, searchCategoryIcons } from "./category-icons.ts";

const keys = CATEGORY_ICON_GROUPS.flatMap((group) => group.icons.map((icon) => icon.key));
assert.equal(keys.length, 60);
assert.equal(new Set(keys).size, keys.length, "keys are unique");
// The same shape Core accepts (asset_categories_icon_key_check).
for (const key of keys) assert.ok(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(key) && key.length <= 50, key);

const found = (query: string) => searchCategoryIcons(query).flatMap((group) => group.icons.map((icon) => icon.key));
assert.deepEqual(found("  "), keys, "an empty search shows every icon");
assert.deepEqual(found("PRINTER"), ["printer"]);
assert.deepEqual(found("เครื่องพิมพ์"), ["printer"]);
assert.deepEqual(found("กล้องวงจรปิด"), ["cctv"]);
assert.deepEqual(found("vehicles"), ["car", "truck", "van", "motorbike", "bus", "bike", "forklift"]);
assert.deepEqual(found("smart pole"), ["utility-pole"], "every word must match");
assert.ok(found("network switch").includes("ethernet-port") && found("led panel").includes("grid-3x3"), "English names still match");
assert.deepEqual(searchCategoryIcons("zzz"), []);

assert.equal(categoryIconOption("printer")?.label, "เครื่องพิมพ์");
for (const none of [null, undefined, "", "not-an-icon", "constructor"]) assert.equal(categoryIconOption(none), undefined);
console.log("Category icon keys, Thai and English search, and unknown-key checks passed.");
