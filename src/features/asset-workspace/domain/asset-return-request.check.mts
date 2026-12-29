import assert from "node:assert/strict";
import {
  canRequestReturn, receiveBody, receiveHref, receiveMissing, returnRequestBody, waitingRows, type ReturnRequest,
} from "./asset-return-request.ts";
import { receiveReturns } from "../services/asset-assignments-write.ts";
import { assetListQueryString, readAssetListQuery } from "../services/assets-list-query.ts";

const request: ReturnRequest = {
  requestedAt: "2026-12-29T03:00:00Z", requestedBy: { id: "p1", name: "Somchai" }, note: null, condition: null, photoCount: 0,
};
const person = { type: "person" };
const row = (status: string, waiting = false, custody: { type: string } | null = person) =>
  ({ status, custody, return_request: waiting ? request : null });

assert.equal(canRequestReturn(row("Assigned")), true);
assert.equal(canRequestReturn(row("Assigned", true)), false);
assert.equal(canRequestReturn(row("In Maintenance")), false);
assert.equal(canRequestReturn(row("Assigned", false, { type: "org_unit" })), false);

assert.equal(waitingRows([]), "none");
assert.equal(waitingRows([row("Assigned")]), "none");
assert.equal(waitingRows([row("Assigned"), row("Assigned", true)]), "mixed");
assert.equal(waitingRows([row("Assigned", true)]), "all");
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
assert.equal(receiveHref("AST 1&2"), "/asset-workspace/assets?return_requested=true&q=AST+1%262");

console.log("asset-return-request checks passed");
