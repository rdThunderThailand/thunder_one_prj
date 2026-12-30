import assert from "node:assert/strict";
import {
  directTransferBlock, myTransferRequestsSchema, rejectTransferBody, sharedTransferRequest, transferHref, transferManyBody, transferRequestBlock,
  transferRequestBody, transferRequestBodySchema, transferWaitingCountSchema, type TransferRequest,
} from "./asset-transfer-request.ts";
import { returnRequestSchema } from "./asset-return-request.ts";
import { approveTransferRequest, getTransferRequest, rejectTransferRequest, transferAssets } from "../services/asset-assignments-write.ts";
import { assetListQueryString, readAssetListQuery } from "../services/assets-list-query.ts";
import { assetRowSchema } from "../services/assets-list-types.ts";

const person = { type: "person" as const, id: "p1", name: "Somchai" };
const waiting = (batchId: string): TransferRequest => ({ batchId, requestedAt: "", requestedBy: person, to: { id: "p2", name: "Suda" }, count: 2 });
const returning = returnRequestSchema.parse({ requestedAt: "", requestedBy: person, note: null, condition: null, photoCount: 0 });
// The answer of a Core without transfers: the row has no request.
const core = {
  id: "a", name: "Laptop", assetTag: "AST-1", serialNumber: null, category: null, location: null, lifecycleStatus: "Assigned", condition: "Good",
  custody: person, acquisitionDate: null, registrationDate: "", updatedAt: "t-a", statusSince: "",
};
const row = assetRowSchema.parse(core);
assert.equal(row.transfer_request, null);
assert.equal(assetRowSchema.parse({ ...core, transferRequest: waiting("b1") }).transfer_request?.to.name, "Suda");

// Every ticked asset must be able to move; Core refuses the whole list otherwise.
assert.equal(directTransferBlock([]), "empty");
assert.equal(directTransferBlock([row, { ...row, condition: "Fair" }]), null);
assert.equal(directTransferBlock(Array.from({ length: 50 }, () => row)), null);
assert.equal(directTransferBlock(Array.from({ length: 51 }, () => row)), "too_many");
assert.equal(directTransferBlock([row, { ...row, status: "Available", custody: null }]), "status");
assert.equal(directTransferBlock([{ ...row, custody: null }]), "status");
for (const condition of ["Damaged", "Unusable", null]) assert.equal(directTransferBlock([row, { ...row, condition }]), "condition");
assert.equal(directTransferBlock([row, { ...row, return_request: returning }]), "waiting_return");
// The waiting request is the reason to show, also when the condition would refuse it too.
assert.equal(directTransferBlock([{ ...row, condition: "Damaged", transfer_request: waiting("b1") }]), "waiting_transfer");

// A department's asset can be transferred by an Asset Admin, but no holder can ask for it.
const department = { ...row, custody: { ...person, type: "org_unit" as const } };
assert.equal(directTransferBlock([department]), null);
assert.equal(transferRequestBlock([department]), "status");
assert.equal(transferRequestBlock([row]), null);
assert.equal(transferRequestBlock([{ ...row, condition: "Damaged" }]), "condition");

const inBatch = (batchId: string) => ({ ...row, transfer_request: waiting(batchId) });
const shared = sharedTransferRequest([inBatch("b1"), inBatch("b1")]);
assert.ok(shared.block === null && shared.request.batchId === "b1");
assert.equal(sharedTransferRequest([inBatch("b1"), inBatch("b2")]).block, "mixed");
assert.equal(sharedTransferRequest([row, inBatch("b1")]).block, "mixed");
assert.equal(sharedTransferRequest([row]).block, "none");
assert.equal(sharedTransferRequest([]).block, "none");
assert.equal(transferHref("b1"), "/asset-workspace/assets?transfer=b1");

// Core refuses unknown keys, so what was not given is left out.
const target = { type: "org_unit" as const, id: "u1", name: "IT", secondary: null };
const assets = [{ assetId: "a", expectedUpdatedAt: "t-a" }];
const body = transferManyBody([row], { target, locationId: null, reason: "  " });
assert.deepEqual(body, { target: { type: "org_unit", id: "u1" }, assets });
assert.deepEqual(transferManyBody([row], { target, locationId: "l1", reason: " Move " }),
  { target: { type: "org_unit", id: "u1" }, assets, newLocationId: "l1", reason: "Move" });
assert.deepEqual(transferRequestBody([row], { toUserId: "p2", locationId: null, reason: " New team " }), { toUserId: "p2", reason: "New team", assetIds: ["a"] });

// The server action takes only what Core takes, and drops an account or organization that was slipped in.
const guid = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const asked = { toUserId: guid(1), reason: "Move", assetIds: [guid(2)] };
assert.deepEqual(transferRequestBodySchema.parse({ ...asked, tenantId: guid(8), userId: guid(9) }), asked);
for (const wrong of [
  { toUserId: "x" }, { newLocationId: "../x" }, { reason: "  " }, { reason: "x".repeat(501) }, { assetIds: [] }, { assetIds: ["x"] },
  { assetIds: Array.from({ length: 51 }, (_, n) => guid(n)) },
]) assert.equal(transferRequestBodySchema.safeParse({ ...asked, ...wrong }).success, false);

assert.deepEqual(rejectTransferBody(" Not now "), { reason: "Not now" });

assert.equal(transferWaitingCountSchema.parse({ waitingCount: 3 }), 3);
assert.equal(transferWaitingCountSchema.parse({}), 0);

// The calls: one each to its own route, never sent again.
const signal = new AbortController().signal;
const calls: unknown[][] = [];
const answer = (data: unknown) => (async (...args: unknown[]) => { calls.push(args); return data; }) as never;
const fail = (error: object) => (async (...args: unknown[]) => { calls.push(args); throw Object.assign(new Error("x"), error); }) as never;
assert.deepEqual(await transferAssets("ctx", body, signal, answer({ transferredCount: 1 })), { ok: true, count: 1 });
assert.deepEqual(await approveTransferRequest("ctx", "b1", signal, answer({ transferredCount: 2 })), { ok: true, count: 2 });
assert.deepEqual(await rejectTransferRequest("ctx", "b1", { reason: "No" }, signal, answer({ rejectedCount: 2 })), { ok: true, count: 2 });
assert.deepEqual(calls.map((call) => call.slice(0, 3)), [
  ["POST", "/transfer", body], ["POST", "/transfer-requests/b1/approve", undefined], ["POST", "/transfer-requests/b1/reject", { reason: "No" }],
]);
assert.ok(calls.every((call) => (call[3] as { creation: boolean }).creation));
const blocked = [{ assetId: "a", code: "INVALID_STATE", lifecycleStatus: "Assigned", reason: "condition" }];
assert.deepEqual(await approveTransferRequest("ctx", "b1", signal, fail({ code: "INVALID_STATE", uncertain: false, status: 409, details: { blocked } })),
  { ok: false, code: "INVALID_STATE", uncertain: false, blocked });
assert.deepEqual(await transferAssets("ctx", body, signal, fail({ code: "CONNECTION_FAILED", uncertain: true })),
  { ok: false, code: "CONNECTION_FAILED", uncertain: true, blocked: [] });
assert.equal(calls.length, 5);

const request = {
  batchId: "b1", requestedAt: "2026-12-30T03:00:00Z", reason: "New team", requestedBy: person, from: person, to: { id: "p2", name: "Suda" }, newLocation: null,
  assets: [{ id: "a", name: "Laptop", assetTag: "AST-1", serialNumber: null, category: null, thumbnailUrl: null, status: "Assigned", condition: "Good", location: null }],
};
const read = await getTransferRequest("ctx", "b1", signal, answer(request));
assert.ok(read.ok && read.data.assets[0].assetTag === "AST-1");
assert.deepEqual(calls.at(-1)?.slice(0, 2), ["GET", "/transfer-requests/b1"]);
const closed = await getTransferRequest("ctx", "b1", signal, fail({ code: "NOT_FOUND", uncertain: false }));
assert.ok(!closed.ok && closed.code === "NOT_FOUND");
assert.equal(myTransferRequestsSchema.parse([request]).length, 1);
assert.equal(myTransferRequestsSchema.safeParse(null).success, false);

// The filter reaches Core only as "true".
const query = readAssetListQuery({ transfer_requested: "true" });
assert.ok(query.success && assetListQueryString(query.data).includes("transfer_requested=true"));
assert.equal(readAssetListQuery({ transfer_requested: "yes" }).success, false);

console.log("asset-transfer-request checks passed");
