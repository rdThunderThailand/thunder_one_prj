import assert from "node:assert/strict";
import { returnNoticeItems, returnNoticesSchema } from "./return-notices.ts";

const notices = returnNoticesSchema.parse({
  waiting: [{ batchId: "b1", requestedBy: { id: "p1", name: "สมชาย" }, count: 2, requestedAt: "2026-12-29T03:00:00Z" }],
  received: [
    { batchId: "b0", count: 1, receivedAt: "2026-12-29T05:00:00Z" },
    { batchId: "b0", count: 3, receivedAt: "2026-12-28T05:00:00Z" },
  ],
});
// A Core without recalls sends neither list.
assert.deepEqual([notices.recalls, notices.declined], [[], []]);
const items = returnNoticeItems(notices, false);

assert.deepEqual(items.map((item) => item.title), [
  "รับคืนทรัพย์สินแล้ว 1 รายการ", "แจ้งคืนทรัพย์สิน 2 รายการ · สมชาย", "รับคืนทรัพย์สินแล้ว 3 รายการ",
]);
// Two receipts of one submit stay two notices, so the bell can tell which one is new.
assert.equal(new Set(items.map((item) => item.id)).size, 3);
assert.ok(items.every((item) => item.bellOnly));
assert.equal(items[1].href, "/asset-workspace/assets?return_requested=true");
assert.match(items[1].dateNote, /29 ธ\.ค\..*10:00/);

const answers = returnNoticesSchema.parse({
  waiting: [], received: [{ batchId: "b0", count: 1, receivedAt: "2026-12-27T05:00:00Z" }],
  recalls: [{ batchId: "b2", recalledBy: { id: "p2", name: "วรพล" }, count: 2, recalledAt: "2026-12-29T03:00:00Z" }],
  declined: [{ batchId: "b3", declinedBy: { id: "p1", name: "สมชาย" }, count: 1, reason: "ยังใช้อยู่", declinedAt: "2026-12-28T03:00:00Z" }],
});
const [recall, declined, received] = returnNoticeItems(answers, false);
assert.equal(recall.title, "คำขอคืนทรัพย์สินจากผู้ดูแลทรัพย์สิน วรพล");
assert.match(recall.dateNote, /^ขอให้คุณส่งคืน 2 รายการ · 29/);
assert.match(declined.dateNote, /^เหตุผล: ยังใช้อยู่ · 28/);
assert.equal(declined.href, "/asset-workspace/assets?custody_type=person&custody_id=p1");
assert.equal(received.href, "/asset-workspace/my-assets");
// An Asset Admin has no My Assets page.
assert.equal(recall.href, "/asset-workspace/my-assets?recall=b2");
assert.deepEqual(returnNoticeItems(answers, true).map((item) => item.href),
  ["/asset-workspace/assets?recall=b2", declined.href, "/asset-workspace/assets"]);

// Asset names come first, the date last. An older Core sends no names.
const named = returnNoticeItems(returnNoticesSchema.parse({
  waiting: [{ ...notices.waiting[0], count: 3, assets: [{ name: "Laptop" }, { name: "Monitor" }] }],
  received: [],
  recalls: [{ ...answers.recalls[0], assets: [{ name: "Laptop" }, { name: "Monitor" }] }],
  declined: [{ ...answers.declined[0], assets: [{ name: "Phone" }] }],
}), false).map((item) => item.dateNote);
assert.match(named[0], /^Laptop, Monitor และอีก 1 รายการ · 29/);
assert.match(named[1], /^ขอให้คุณส่งคืน 2 รายการ: Laptop, Monitor · 29/);
assert.match(named[2], /^Phone · เหตุผล: ยังใช้อยู่ · 28/);

console.log("return-notices checks passed");
