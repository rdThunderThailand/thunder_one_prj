/** Run: node src/features/asset-workspace/domain/category-form.check.mts */
import assert from "node:assert/strict";
import { activeCategoryParents, categoryErrorFields, characterCount, emptyCategoryDraft, validateCategoryDraft } from "./category-form.ts";
import type { AssetCategory } from "./asset-category.ts";

const seededId = "c1111111-1111-1111-1111-111111111111";
assert.equal(emptyCategoryDraft.isSerialRequired, false);
const empty = validateCategoryDraft({ ...emptyCategoryDraft, name: "  " });
assert.ok(!empty.ok && empty.fields.name);
const normalized = validateCategoryDraft({ ...emptyCategoryDraft, name: "  Computer  ", code: " lap-01 ", description: "  Laptops  ", parentId: seededId });
assert.deepEqual(normalized, { ok: true, input: {
  name: "Computer", code: "lap-01", parentId: seededId, description: "Laptops", isSerialRequired: false,
} });
const generated = validateCategoryDraft({ ...emptyCategoryDraft, name: "Display", code: "   " });
assert.deepEqual(generated, { ok: true, input: { name: "Display", parentId: null, description: null, isSerialRequired: false } });
if (generated.ok) {
  assert.equal("code" in generated.input, false, "Core generates the code; frontend never guesses it");
  assert.equal("status" in generated.input, false, "new status is owned by Core");
}
const withIcon = validateCategoryDraft({ ...emptyCategoryDraft, name: "Display", iconKey: "monitor" });
assert.ok(withIcon.ok && withIcon.input.iconKey === "monitor");
assert.ok(generated.ok && !("iconKey" in generated.input), "no icon chosen sends nothing, so a Core without icons still saves");
for (const [field, value] of [
  ["name", "x".repeat(256)], ["code", "a".repeat(101)], ["code", "contains spaces"],
  ["code", "CAT/1"], ["parentId", "../../other-tenant"], ["description", "x".repeat(501)],
] as const) {
  const invalid = validateCategoryDraft({ ...emptyCategoryDraft, name: "Valid", [field]: value });
  assert.ok(!invalid.ok && invalid.fields[field], field);
}
assert.ok(validateCategoryDraft({ ...emptyCategoryDraft, name: "อุปกรณ์", code: "CAT_A-01", isSerialRequired: true }).ok);
assert.ok(validateCategoryDraft({ ...emptyCategoryDraft, name: "😀".repeat(255), description: "😀".repeat(500) }).ok,
  "character limits match PostgreSQL code points rather than UTF-16 units");
assert.equal(characterCount("😀"), 1);

const parent = (name: string, status: "Active" | "Inactive"): AssetCategory => ({
  id: seededId, name, status, code: "CAT-A", parentId: null, parent: null, description: null,
  isSerialRequired: false, ownAssetCount: 0, assetCount: 0, childCount: 0, updatedAt: "2026-11-07T00:00:00Z",
});
const options = Object.freeze([parent("Zulu", "Active"), parent("Inactive", "Inactive"), parent("Alpha", "Active")]);
assert.deepEqual(activeCategoryParents(options).map((category) => category.name), ["Alpha", "Zulu"]);
assert.equal(options[0].name, "Zulu", "sorting does not mutate read data");
const tree = [
  { ...parent("Computer & Hardware", "Active"), id: "c2", parentId: "c1" },
  { ...parent("Zulu", "Active"), id: "c3" },
  { ...parent("IT Accessory", "Active"), id: "c1" },
];
assert.deepEqual(activeCategoryParents(tree).map((category) => category.label),
  ["IT Accessory", "IT Accessory › Computer & Hardware", "Zulu"], "children are labelled and listed under their parent");
assert.deepEqual(categoryErrorFields("DUPLICATE_NAME", null), { name: true });
assert.deepEqual(categoryErrorFields("DUPLICATE_CODE", null), { code: true });
assert.deepEqual(categoryErrorFields("INVALID_PARENT", null), { parentId: true });
assert.deepEqual(categoryErrorFields("HIERARCHY_LOOP", null), { parentId: true });
for (const details of [{ parentId: ["private SQL detail"] }, { fieldErrors: { parentId: ["private SQL detail"] } }]) {
  assert.deepEqual(categoryErrorFields("VALIDATION", details), { parentId: true }, "Core's own text is never passed on");
}
assert.deepEqual(categoryErrorFields("VALIDATION", { unexpected: ["secret"] }), {});
assert.deepEqual(categoryErrorFields("PERMISSION_DENIED", null), {});
console.log("Category draft, payload, Unicode limits, active parents, and safe field feedback checks passed.");
