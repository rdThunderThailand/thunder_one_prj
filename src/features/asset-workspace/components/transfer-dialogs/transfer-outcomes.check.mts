import assert from "node:assert/strict";
import type { BlockedAsset } from "../../domain/assign-many.ts";
import { locationLine, sameHolderText, sentAt } from "./transfer-dialogs-th.ts";
import { transferOutcome, type Refused } from "./transfer-outcomes.ts";

const assets = [{ id: "a", name: "MacBook", asset_code: "AST-1" }, { id: "b", name: "Dell", asset_code: "AST-2" }];
const refused = (code: string, more: Partial<Refused> = {}): Refused => ({ ok: false, code, uncertain: false, blocked: [], ...more });
const blocked = (assetId: string, reason: BlockedAsset["reason"], code = "INVALID_STATE"): BlockedAsset =>
  ({ assetId, code, lifecycleStatus: "Assigned", reason });

// Refused assets: each is named with its own reason; a stale one says that its data changed.
const mixed = refused("INVALID_STATE", { blocked: [blocked("b", "waiting_return"), blocked("a", null, "STALE")] });
const direct = transferOutcome("transfer", mixed, assets);
assert.deepEqual(direct.lines, ["AST-2 Dell: มีคำขอคืนที่รออยู่", "AST-1 MacBook: ข้อมูลเปลี่ยนไป"]);
assert.equal(direct.lock, "all");
assert.match(direct.text, /ไม่บันทึกรายการใด/);

// The same at an approval locks only the approval, so the request can still be rejected.
assert.equal(transferOutcome("approve", mixed, assets).lock, "action");
assert.match(transferOutcome("approve", mixed, assets).text, /ยังปฏิเสธคำขอได้/);

// Changed data without a list of assets is still not worth sending again.
assert.equal(transferOutcome("transfer", refused("STALE"), assets).lock, "all");
assert.match(transferOutcome("transfer", refused("STALE"), assets).text, /^ข้อมูลเปลี่ยนไป/);

// The new holder or location is gone: choose again, or reject the request.
assert.equal(transferOutcome("transfer", refused("NOT_FOUND"), assets).lock, "fields");
assert.equal(transferOutcome("approve", refused("NOT_FOUND"), assets).lock, "action");

// A holder's request goes back to its fields; one that is closed already can only be left, and the page is read again.
assert.equal(transferOutcome("request", refused("NOT_FOUND"), assets).lock, "fields");
assert.equal(transferOutcome("cancel", refused("NOT_FOUND"), assets).lock, "all");
assert.match(transferOutcome("cancel", refused("NOT_FOUND"), assets).text, /ถูกยกเลิกแล้ว/);
const notHeld = refused("NOT_FOUND", { blocked: [blocked("a", null, "NOT_FOUND")] });
assert.equal(transferOutcome("request", notHeld, assets).lock, "all");
assert.deepEqual(transferOutcome("request", notHeld, assets).lines, ["AST-1 MacBook: ข้อมูลเปลี่ยนไป"]);

// A lost answer locks everything, whatever the code is.
for (const action of ["transfer", "approve", "reject", "request", "cancel"] as const) {
  assert.equal(transferOutcome(action, refused("INVALID_STATE", { uncertain: true }), assets).lock, "all");
  assert.equal(transferOutcome(action, refused("INTERNAL"), assets).lock, "none");
}
assert.match(transferOutcome("transfer", refused("UNAUTHENTICATED"), assets).text, /เซสชันหมดอายุ/);
assert.match(transferOutcome("reject", refused("PERMISSION_DENIED"), assets).text, /ไม่มีสิทธิ์/);

// Several places are listed once each.
assert.equal(locationLine(["ชั้น 3", "ชั้น 3", null], "ชั้น 5"), "ชั้น 3, ยังไม่ระบุสถานที่ → ชั้น 5");
assert.equal(locationLine(["ชั้น 3", "ชั้น 4"], null), "ชั้น 3, ชั้น 4 (ไม่เปลี่ยน)");

assert.equal(sameHolderText({ name: "สมชาย" }, []), undefined);
const held = ["A", "B", "C", "D"].map((name) => ({ name }));
assert.match(sameHolderText({ name: "สมชาย" }, held) ?? "", /^สมชาย ถือครอง A, B, C และอีก 1 รายการ อยู่แล้ว/);

assert.equal(sentAt("2026-12-28T03:15:00Z"), "28 ธ.ค. 2569 10:15");
console.log("transfer-outcomes: ok");
