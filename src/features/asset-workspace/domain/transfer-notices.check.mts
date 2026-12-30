import assert from "node:assert/strict";
import { transferNoticeItems, transferNoticesSchema } from "./transfer-notices.ts";

const suda = { id: "p2", name: "สุดา" };
const names = (...list: string[]) => list.map((name) => ({ name, assetTag: "AST" }));
const notices = transferNoticesSchema.parse({
  waitingCount: 1,
  waiting: [{ batchId: "b1", requestedBy: { id: "p1", name: "สมชาย" }, to: suda, count: 3, assets: names("Laptop", "Monitor"), requestedAt: "2026-12-30T03:00:00Z" }],
  rejected: [{ batchId: "b2", rejectedBy: suda, to: suda, count: 2, reason: "ยังใช้อยู่", rejectedAt: "2026-12-29T03:00:00Z" }],
  sent: [
    { id: "t1", requested: true, to: suda, count: 2, assets: names("Laptop", "Monitor"), transferredAt: "2026-12-28T03:00:00Z" },
    { id: "t2", requested: false, to: { id: "u1", name: "IT" }, count: 1, assets: names("Phone"), transferredAt: "2026-12-27T03:00:00Z" },
  ],
  received: [{ id: "t3", from: suda, count: 1, assets: [], transferredAt: "2026-12-31T03:00:00Z" }],
});
const items = transferNoticeItems(notices, false);

// Newest first, whatever kind it is.
assert.deepEqual(items.map((item) => item.title), [
  "คุณได้รับโอนย้าย 1 รายการ", "คำขอโอนย้ายจากผู้ถือครอง สมชาย", "คำขอโอนย้าย 2 รายการถูกปฏิเสธ",
  "คำขอโอนย้าย 2 รายการได้รับอนุมัติแล้ว", "Asset Admin โอนย้าย 1 รายการของคุณแล้ว",
]);
// The date comes last, and names are left out when Core sends none.
const notes = ["จาก สุดา", "ขอโอนย้าย 3 รายการให้ สุดา: Laptop, Monitor และอีก 1 รายการ", "เหตุผล: ยังใช้อยู่", "ให้ สุดา: Laptop, Monitor", "ให้ IT: Phone"];
items.forEach((item, index) => assert.ok(item.dateNote.startsWith(`${notes[index]} · `), item.dateNote));
assert.match(items[1].dateNote, /30 ธ\.ค\..*10:00$/);
assert.equal(new Set(items.map((item) => item.id)).size, 5);
assert.ok(items.every((item) => item.bellOnly));

const mine = "/asset-workspace/my-assets";
assert.deepEqual(items.map((item) => item.href), [mine, "/asset-workspace/assets?transfer=b1", mine, mine, mine]);
// An Asset Admin has no My Assets page.
const list = "/asset-workspace/assets";
assert.deepEqual(transferNoticeItems(notices, true).map((item) => item.href), [list, "/asset-workspace/assets?transfer=b1", list, list, list]);

console.log("transfer-notices checks passed");
