import assert from "node:assert/strict";
import { selectionOutcome, singleOnlyHint, statusMenu } from "./selection-actions.ts";

const row = (status: string, condition: string | null, custody: boolean) => ({
  id: "a1", name: "Kiosk", asset_code: "AST-1", serial_number: null, asset_category_id: null, category_name: null,
  location_id: null, location_name: null, status, condition,
  custody: custody ? { type: "person" as const, id: "p1", name: "Somchai" } : null,
  purchase_date: null, created_at: "", updated_at: "", status_since: "", thumbnail_url: null, category_icon: null, current_warranty: null,
  return_request: null, transfer_request: null,
});
const href = (outcome: ReturnType<typeof selectionOutcome>) => ("href" in outcome ? outcome.href : outcome.alternative?.href);

// Available, no holder: Assign and Move open their pages; Transfer offers Assign instead.
assert.equal(href(selectionOutcome(row("Available", "Good", false), "assign")), "/asset-workspace/assets/a1/assign");
assert.equal(href(selectionOutcome(row("Available", "Good", false), "move-location")),
  "/asset-workspace/assets/a1?tab=location&action=move-location");
const transfer = selectionOutcome(row("Available", "Good", false), "transfer");
assert.ok(!("href" in transfer) && transfer.alternative?.label === "Assign instead");

// Assigned: Assign is blocked with Transfer instead; Transfer opens.
const assign = selectionOutcome(row("Assigned", "Good", true), "assign");
assert.ok(!("href" in assign) && assign.alternative?.href === "/asset-workspace/assets/a1/transfer");
assert.equal(href(selectionOutcome(row("Assigned", "Fair", true), "transfer")), "/asset-workspace/assets/a1/transfer");

// Damaged holder: Return instead. Unknown condition: view the asset first.
assert.equal(href(selectionOutcome(row("Assigned", "Damaged", true), "transfer")), "/asset-workspace/assets/a1/return");
assert.equal(href(selectionOutcome(row("Assigned", null, true), "transfer")), "/asset-workspace/assets/a1");

// Disposed can't move; status menu keeps the profile's reasons.
assert.ok(!("href" in selectionOutcome(row("Disposed", null, false), "move-location")));
assert.deepEqual(statusMenu(row("Retired", null, false)).map((item) => item.reason), [null, "Already retired", null]);
assert.equal(statusMenu(row("Assigned", "Good", true))[1].reason, "Return asset first");

// A waiting return refuses a transfer and every status change; the location can still move.
const waiting = { ...row("Assigned", "Good", true), return_request: {
  requestedAt: "", requestedBy: { id: "p1", name: "Somchai" }, note: null, condition: null, photoCount: 0,
  batchId: "b1", recalled: false, confirmedAt: null, state: "awaiting_receipt" as const,
} };
assert.ok(!("href" in selectionOutcome(waiting, "transfer")));
assert.ok("href" in selectionOutcome(waiting, "move-location"));
assert.ok(statusMenu(waiting).every((item) => item.reason));
const recalled = { ...waiting, return_request: { ...waiting.return_request, recalled: true, state: "awaiting_holder" as const } };
assert.ok(!("href" in selectionOutcome(recalled, "transfer")));
assert.ok(statusMenu(recalled).every((item) => item.reason));
assert.ok(statusMenu(recalled).some((item) => item.reason === "Waiting for the holder"));
// A waiting transfer refuses another transfer, also as the offer after a refused Assign. The location and the condition can still change.
const transferring = { ...row("Assigned", "Good", true), transfer_request: { batchId: "t1", requestedAt: "", requestedBy: { id: "p1", name: "Somchai" }, to: { id: "p2", name: "Suda" }, count: 1 } };
assert.equal(href(selectionOutcome(transferring, "transfer")), "/asset-workspace/assets/a1");
assert.equal(href(selectionOutcome(transferring, "assign")), "/asset-workspace/assets/a1");
assert.ok("href" in selectionOutcome(transferring, "move-location"));
assert.deepEqual(statusMenu(transferring), statusMenu(row("Assigned", "Good", true)));
assert.equal(singleOnlyHint("status"), "Select only one asset to update its status");
console.log("selection-actions ok");
