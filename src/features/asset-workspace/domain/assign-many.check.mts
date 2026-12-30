import assert from "node:assert/strict";
import { assignManyBody, canAssignAll, readBlocked } from "./assign-many.ts";
import { assignAssets } from "../services/asset-assignments-write.ts";

const row = (id: string, status = "Available", held = false) => ({
  id, status, condition: "Good", updated_at: `at-${id}`, custody: held ? { type: "person" as const, id: "p1", name: "Somchai" } : null,
});

// Every selected asset must be free; one that is not blocks the button.
assert.equal(canAssignAll([]), false);
assert.equal(canAssignAll([row("a")]), true);
assert.equal(canAssignAll([row("a"), row("b")]), true);
assert.equal(canAssignAll([row("a"), row("b", "Assigned", true)]), false);
assert.equal(canAssignAll([row("a"), row("b", "In Maintenance")]), false);

// Core's schema is strict: nothing but the target and the assets.
const body = assignManyBody([row("a"), row("b")], { type: "org_unit", id: "u1" });
assert.deepEqual(body, {
  target: { type: "org_unit", id: "u1" },
  assets: [{ assetId: "a", expectedUpdatedAt: "at-a" }, { assetId: "b", expectedUpdatedAt: "at-b" }],
});

const blocked = [{ assetId: "b", code: "STALE", lifecycleStatus: "Assigned" }, { assetId: "c", code: "NOT_FOUND", lifecycleStatus: null }];
assert.deepEqual(readBlocked({ blocked }), blocked);
// Transfers also say why; a reason from a newer Core counts as none and keeps the asset in the list.
const refused = { assetId: "d", code: "INVALID_STATE", lifecycleStatus: "Assigned" };
assert.deepEqual(readBlocked({ blocked: [{ ...refused, reason: "same_holder" }, { ...refused, reason: null }, { ...refused, reason: "new" }] })
  .map((asset) => asset.reason), ["same_holder", null, null]);
assert.deepEqual(readBlocked(undefined), []);
assert.deepEqual(readBlocked({ blocked: [] }), []);

// The request: one call, and the answer the dialog acts on.
const signal = new AbortController().signal;
const calls: unknown[][] = [];
const answer = (data: unknown) => (async (...args: unknown[]) => { calls.push(args); return data; }) as never;
const fail = (error: object) => (async () => { throw Object.assign(new Error("x"), error); }) as never;
const send = (transport: never) => assignAssets("ctx", body, signal, transport);

assert.deepEqual(await send(answer({ assignedCount: 2 })), { ok: true, count: 2 });
assert.equal(calls.length, 1);
assert.deepEqual(calls[0].slice(0, 3), ["POST", "/assign", body]);
assert.equal((calls[0][3] as { creation: boolean }).creation, true);
assert.deepEqual(await send(fail({ code: "INVALID_STATE", uncertain: false, status: 409, details: { blocked } })),
  { ok: false, code: "INVALID_STATE", uncertain: false, blocked });
// The proxy refuses without a code, so the status decides.
assert.deepEqual(await send(fail({ code: "REQUEST_FAILED", uncertain: false, status: 403 })),
  { ok: false, code: "PERMISSION_DENIED", uncertain: false, blocked: [] });
assert.deepEqual(await send(fail({ code: "REQUEST_FAILED", uncertain: false, status: 401 })),
  { ok: false, code: "UNAUTHENTICATED", uncertain: false, blocked: [] });
// An answer nobody can read may hide a saved assignment.
assert.deepEqual(await send(answer({ nope: true })), { ok: false, code: "INVALID_RESPONSE", uncertain: true, blocked: [] });
assert.deepEqual(await send(fail({})), { ok: false, code: "CONNECTION_FAILED", uncertain: true, blocked: [] });

console.log("assign-many checks passed");
