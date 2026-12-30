import assert from "node:assert/strict";
import { recallBody, recallChoice, recallSchema } from "./asset-recall.ts";
import { cancelRecalls, recallAssets } from "../services/asset-assignments-write.ts";
import { returnRequestSchema } from "./asset-return-request.ts";

const waiting = returnRequestSchema.parse({ requestedAt: "", requestedBy: { id: "h", name: null }, note: null, condition: null, photoCount: 0 });
const row = (id: string, type: "person" | "org_unit" | null = "person", status = "Assigned") => ({
  id, status, updated_at: `t-${id}`, custody: type && { type, id: "h", name: "Somchai" }, return_request: null as typeof waiting | null,
  transfer_request: null,
});

// Departments' assets are left out and named; alone, they cannot be recalled.
const mixed = recallChoice([row("a"), row("b", "org_unit")]);
assert.ok(mixed.block === null && mixed.people[0].id === "a" && mixed.departments[0].id === "b");
assert.equal(recallChoice([row("b", "org_unit")]).block, "departments");

assert.equal(recallChoice([]).block, "not-assigned");
assert.equal(recallChoice([row("a"), row("c", null, "Available")]).block, "not-assigned");
assert.equal(recallChoice([row("a"), { ...row("d"), return_request: waiting }]).block, "not-assigned");
const transferring = { ...row("e"), transfer_request: { batchId: "t1", requestedAt: "", requestedBy: { id: "p1", name: "Somchai" }, to: { id: "p2", name: "Suda" }, count: 1 } };
assert.equal(recallChoice([row("a"), transferring]).block, "waiting-transfer");
assert.equal(recallChoice([row("c", null, "Available"), transferring]).block, "not-assigned");
const many = (count: number) => Array.from({ length: count }, (_, index) => row(String(index)));
assert.equal(recallChoice(many(50)).block, null);
assert.equal(recallChoice(many(51)).block, "too-many");
// The limit counts only what is sent.
assert.equal(recallChoice([...many(50), row("x", "org_unit")]).block, null);

const body = recallBody([row("a")]);
assert.deepEqual(body, { assets: [{ assetId: "a", expectedUpdatedAt: "t-a" }] });

const signal = new AbortController().signal;
const calls: unknown[][] = [];
const answer = (data: unknown) => (async (...args: unknown[]) => { calls.push(args); return data; }) as never;
assert.deepEqual(await recallAssets("ctx", body, signal, answer({ recalledCount: 1 })), { ok: true, count: 1 });
assert.deepEqual(await cancelRecalls("ctx", { assetIds: ["a"] }, signal, answer({ cancelledCount: 1 })), { ok: true, count: 1 });
assert.deepEqual(calls.map((call) => call.slice(0, 3)), [["POST", "/recall", body], ["POST", "/recall/cancel", { assetIds: ["a"] }]]);

// Core may not name the holder yet; a recall without assets is not one.
const recall = { batchId: "b1", recalledBy: { id: "p2", name: null }, assets: [{ id: "a", name: "Laptop", assetTag: "AST-1", category: null }] };
assert.equal(recallSchema.safeParse(recall).success, true);
assert.equal(recallSchema.safeParse({ ...recall, assets: [] }).success, false);

console.log("asset-recall checks passed");
