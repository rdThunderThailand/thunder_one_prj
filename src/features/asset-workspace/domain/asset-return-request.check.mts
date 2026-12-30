import assert from "node:assert/strict";
import {
  canRequestReturn, receiveBody, receiveMissing, returnRequestBody, returnRequestSchema, waitingHref, waitingRows, type ReturnRequest, type ReturnState,
} from "./asset-return-request.ts";
import { receiveReturns } from "../services/asset-assignments-write.ts";
import { assetListQueryString, readAssetListQuery } from "../services/assets-list-query.ts";

// A Core without recalls sends no state: every open request waits for receipt.
const request: ReturnRequest = returnRequestSchema.parse({
  requestedAt: "2026-12-29T03:00:00Z", requestedBy: { id: "p1", name: "Somchai" }, note: null, condition: null, photoCount: 0,
});
assert.equal(request.state, "awaiting_receipt");
assert.equal(request.recalled, false);
const person = { type: "person" };
const row = (status: string, waiting: boolean | ReturnState = false, custody: { type: string } | null = person) =>
  ({ status, custody, return_request: waiting ? { ...request, state: waiting === true ? "awaiting_receipt" as const : waiting } : null, transfer_request: null });

assert.equal(canRequestReturn(row("Assigned")), true);
assert.equal(canRequestReturn(row("Assigned", true)), false);
assert.equal(canRequestReturn(row("In Maintenance")), false);
assert.equal(canRequestReturn(row("Assigned", false, { type: "org_unit" })), false);

assert.equal(canRequestReturn({ ...row("Assigned"), transfer_request: { batchId: "t1", requestedAt: "", requestedBy: { id: "p1", name: "Somchai" }, to: { id: "p2", name: "Suda" }, count: 1 } }), false);

assert.equal(waitingRows([]), "none");
assert.equal(waitingRows([row("Assigned")]), "none");
assert.equal(waitingRows([row("Assigned"), row("Assigned", true)]), "mixed");
assert.equal(waitingRows([row("Assigned", true)]), "awaiting_receipt");
// A recall the holder has not answered can never be received, alone or with others.
assert.equal(waitingRows([row("Assigned", "awaiting_holder")]), "awaiting_holder");
assert.equal(waitingRows([row("Assigned", true), row("Assigned", "awaiting_holder")]), "mixed");
assert.equal(canRequestReturn(row("Assigned", "awaiting_holder")), false);
assert.equal(waitingRows(Array.from({ length: 51 }, () => row("Assigned", true))), "too-many");

// Core refuses unknown and empty keys, so what was not given is left out.
assert.deepEqual(returnRequestBody([
  { id: "a", condition: null, photoFileIds: [] }, { id: "b", condition: "Fair", photoFileIds: ["f1"] },
]), { assets: [{ assetId: "a" }, { assetId: "b", condition: "Fair", photoFileIds: ["f1"] }] });

assert.equal(receiveMissing({ condition: null, note: "", photoFileIds: [] }), "condition");
assert.equal(receiveMissing({ condition: "Good", note: "", photoFileIds: [] }), null);
assert.equal(receiveMissing({ condition: "Damaged", note: "Cracked", photoFileIds: [] }), "photo");
assert.equal(receiveMissing({ condition: "Unusable", note: "  ", photoFileIds: ["f1"] }), "note");
assert.equal(receiveMissing({ condition: "Unusable", note: "Dead", photoFileIds: ["f1"] }), null);

const body = receiveBody([
  { id: "a", updated_at: "t1", condition: "Good", note: "typed before", photoFileIds: ["f0"] },
  { id: "b", updated_at: "t2", condition: "Damaged", note: " Cracked ", photoFileIds: ["f1"] },
]);
assert.deepEqual(body, { assets: [
  { assetId: "a", expectedUpdatedAt: "t1", condition: "Good" },
  { assetId: "b", expectedUpdatedAt: "t2", condition: "Damaged", note: "Cracked", evidenceFileIds: ["f1"] },
] });

// The receipt: one call to its own route, and the answer the dialog acts on.
const signal = new AbortController().signal;
const calls: unknown[][] = [];
const answer = (data: unknown) => (async (...args: unknown[]) => { calls.push(args); return data; }) as never;
assert.deepEqual(await receiveReturns("ctx", body, signal, answer({ receivedCount: 2 })), { ok: true, count: 2 });
assert.deepEqual(calls[0].slice(0, 3), ["POST", "/receive", body]);
assert.deepEqual(await receiveReturns("ctx", body, signal, answer({ assignedCount: 2 })),
  { ok: false, code: "INVALID_RESPONSE", uncertain: true, blocked: [] });

// The filter reaches Core only as "true".
const query = readAssetListQuery({ return_requested: "true", q: "AST-1" });
assert.ok(query.success && assetListQueryString(query.data).includes("return_requested=true"));
assert.equal(readAssetListQuery({ return_requested: "yes" }).success, false);
assert.equal(waitingHref("awaiting_receipt", "AST 1&2"), "/asset-workspace/assets?return_requested=true&q=AST+1%262");
assert.equal(waitingHref("awaiting_holder", "AST-1"), "/asset-workspace/assets?return_recalled=true&q=AST-1");

console.log("asset-return-request checks passed");
