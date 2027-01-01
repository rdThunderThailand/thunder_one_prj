/** Run: node src/features/asset-workspace/domain/assignment-redirect.check.mts */
import assert from "node:assert/strict";
import { assignmentRedirect } from "./assignment-redirect.ts";
import { readAssignmentHistoryQuery } from "./assignment-history.ts";
import { readAssetListSearch } from "../services/assets-list-query.ts";

const ASSETS = "/asset-workspace/assets";
const id = "11111111-1111-4111-8111-111111111111";
const queryOf = (href: string | null) => new URL(href ?? "", "http://localhost").searchParams;

assert.equal(assignmentRedirect(), `${ASSETS}?status=Assigned`);
assert.equal(assignmentRedirect([], { tab: "current", page: "3", pageSize: "25", q: "", other: "x" }), `${ASSETS}?status=Assigned`);

const list = assignmentRedirect([], { q: "a & b", category_id: id, location_id: id, custody_type: "person", custody_id: id, page: "2" });
const parsed = readAssetListSearch(queryOf(list).toString());
assert.ok(parsed.success, "the Assets page accepts the query");
assert.deepEqual([parsed.data.status, parsed.data.q, parsed.data.category_id, parsed.data.location_id, parsed.data.custody_type, parsed.data.custody_id, parsed.data.page],
  ["Assigned", "a & b", id, id, "person", id, 1]);
// A status in the old address cannot replace the fixed one, and a repeated name is dropped.
assert.equal(assignmentRedirect([], { status: "Retired", q: ["a", "b"] }), `${ASSETS}?status=Assigned`);

assert.equal(assignmentRedirect([], { tab: "history" }), `${ASSETS}/assignment-history`);
const filters = { q: "x", event_type: "Return", date_from: "2026-01-01", date_to: "2026-02-01", page: "2", pageSize: "50" };
const history = assignmentRedirect([], { tab: "history", ...filters, category_id: id });
assert.ok(history?.startsWith(`${ASSETS}/assignment-history?`));
assert.deepEqual(Object.fromEntries(queryOf(history)), filters);
assert.ok(readAssignmentHistoryQuery(filters).ok);

assert.equal(assignmentRedirect(["assign"], { q: "x" }), `${ASSETS}/assign`);
assert.equal(assignmentRedirect([id]), `${ASSETS}/${id}`);
assert.equal(assignmentRedirect([id], { tab: "history", history: "location", other: "x" }), `${ASSETS}/${id}?tab=history&history=location`);
for (const action of ["assign", "transfer", "return", "change-status", "retire", "dispose", "label"]) {
  assert.equal(assignmentRedirect([id, action], { tab: "x" }), `${ASSETS}/${id}/${action}`);
}
assert.equal(assignmentRedirect([id, "return"], { condition: "Damaged" }), `${ASSETS}/${id}/return?condition=Damaged`);

// Never existed under Assignments; the first four are real pages under Assets.
for (const path of [["register"], ["import"], ["assignment-history"], [id, "edit"], [id, "unknown"], ["assign", "x"], [id, "return", "x"], ["not-an-id"]]) {
  assert.equal(assignmentRedirect(path), null, path.join("/"));
}

console.log("assignment-redirect checks passed");
