import assert from "node:assert/strict";
import { returnNoticeItems, returnNoticesSchema } from "./return-notices.ts";

const notices = returnNoticesSchema.parse({
  waiting: [{ batchId: "b1", requestedBy: { id: "p1", name: "สมชาย" }, count: 2, requestedAt: "2026-12-29T03:00:00Z" }],
  received: [
    { batchId: "b0", count: 1, receivedAt: "2026-12-29T05:00:00Z" },
    { batchId: "b0", count: 3, receivedAt: "2026-12-28T05:00:00Z" },
  ],
});
const items = returnNoticeItems(notices);

assert.deepEqual(items.map((item) => item.title), [
  "รับคืนทรัพย์สินแล้ว 1 รายการ", "แจ้งคืนทรัพย์สิน 2 รายการ · สมชาย", "รับคืนทรัพย์สินแล้ว 3 รายการ",
]);
// Two receipts of one submit stay two notices, so the bell can tell which one is new.
assert.equal(new Set(items.map((item) => item.id)).size, 3);
assert.ok(items.every((item) => item.bellOnly));
assert.equal(items[1].href, "/asset-workspace/assets?return_requested=true");
assert.match(items[1].dateNote, /29 ธ\.ค\..*10:00/);

console.log("return-notices checks passed");
