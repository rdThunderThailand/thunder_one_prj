import assert from "node:assert/strict";
import { requestLine } from "./my-transfers-th.ts";
import { newHoldersFrom, newHoldersQuery } from "./new-holders.ts";

// Core's member row, with the fields that must never reach the browser.
const member = (id: string, full_name: string | null, job_title: string | null = null) => ({
  id: `membership-${id}`, user_id: id, tenant_id: "t", status: "active", employee_code: "E1", job_title, notes: "private", role_code: "admin",
  user: { id, email: `${id}@example.com`, full_name, first_name_th: null, last_name_th: null, avatar_url: null },
});
const found = newHoldersFrom({ count: 5, data: [member("me", "Me"), member("a", " Somchai ", "Engineer"), member("b", "Unknown", " "), member("c", null)] }, "me");
assert.deepEqual(found, {
  people: [
    { id: "a", name: "Somchai", jobTitle: "Engineer" }, { id: "b", name: null, jobTitle: null }, { id: "c", name: null, jobTitle: null },
  ],
  more: true,
});
assert.doesNotMatch(JSON.stringify(found), /@|private|membership|admin|E1/);

// Leaving out the caller is not "more", nobody is not a failure, and another shape is a failure.
assert.deepEqual(newHoldersFrom({ count: 1, data: [member("me", "Me")] }, "me"), { people: [], more: false });
assert.deepEqual(newHoldersFrom({ count: 0, data: [] }, "me"), { people: [], more: false });
for (const answer of [undefined, null, [], { data: [] }, { count: 1, data: [{ id: "x" }] }]) assert.equal(newHoldersFrom(answer, "me"), null);

// The text cannot add a condition to Core's filter or a parameter to the address.
const params = (search: unknown) => Object.fromEntries(new URLSearchParams(newHoldersQuery(search) ?? "failed"));
assert.deepEqual(params("  "), { status: "active", limit: "20" });
assert.deepEqual(params(" สมชาย ก. "), { search: "สมชาย ก.", status: "active", limit: "20" });
assert.deepEqual(params('a,id.eq.1)("\\%*&status=invited'), { search: "a id.eq.1 &status=invited", status: "active", limit: "20" });
for (const search of [undefined, 5, { a: 1 }, "x".repeat(101)]) assert.equal(newHoldersQuery(search), null);

const assets = (count: number) => Array.from({ length: count }, (_, n) => ({
  id: String(n), name: `A${n + 1}`, assetTag: `T${n + 1}`, serialNumber: null, category: null, thumbnailUrl: null, status: "Assigned", condition: "Good", location: null,
}));
const line = (count: number) => requestLine({ assets: assets(count), requestedAt: "2026-12-28T03:15:00Z" });
const sent = " · ส่งเมื่อ 28 ธ.ค. 2569 10:15";
assert.equal(line(1), `A1 (T1)${sent}`);
assert.equal(line(2), `A1 (T1) และ A2 (T2)${sent}`);
assert.equal(line(3), `A1 (T1), A2 (T2) และ A3 (T3)${sent}`);
assert.equal(line(50), `A1 (T1), A2 (T2), A3 (T3) และอีก 47 รายการ${sent}`);
console.log("my-transfers: ok");
