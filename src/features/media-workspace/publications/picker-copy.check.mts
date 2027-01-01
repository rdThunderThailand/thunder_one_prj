/**
 * Runnable check for the picker wording:
 *
 *     node src/features/media-workspace/publications/picker-copy.check.mts
 */
import assert from "node:assert/strict";
import { LAYOUT_TEMPLATES } from "../layouts/templates.ts";
import { pickerCopy } from "./picker-copy.ts";

const th = pickerCopy("th");
const en = pickerCopy("en");

// A new template without Thai wording would show English inside the Thai window.
for (const template of LAYOUT_TEMPLATES) {
  assert.match(th.layout.templateDescription(template), /[ก-๙]/, template.key);
  assert.equal(en.layout.templateDescription(template), template.description);
}

const at = "2026-12-22T05:38:00Z";
assert.match(th.updatedOn(at), /^แก้ไข 22 ธ\.ค\. 2026$/);
assert.equal(en.updatedOn(at), "Updated 22 Dec 2026");
assert.equal(th.dateTime(undefined), "—");
assert.equal(en.playlist.items(1), "1 item");
assert.equal(en.playlist.items(0), "0 items");
