/** Run: node src/config/asset-workspace-access.check.mts */
import assert from "node:assert/strict";
import { resolveAssetWorkspaceRole } from "./asset-workspace-access.ts";

const role = (roleTypes: string[] | null, isSuperAdmin = false) => resolveAssetWorkspaceRole({ roleTypes, isSuperAdmin });

// Asset Admin: the types Core lets write.
assert.equal(role(["manager"]), "asset_admin");
assert.equal(role(["company_admin"]), "asset_admin");
assert.equal(role(["super_admin"]), "asset_admin");
// Two roles: the higher one wins, in any order.
assert.equal(role(["employee", "manager"]), "asset_admin");
assert.equal(role(["manager", "department_admin"]), "asset_admin");
// A platform super admin, whatever they hold in this tenant.
assert.equal(role(["employee"], true), "asset_admin");

// Every other active member is an Employee, also with no role at all.
for (const type of ["employee", "department_admin", "operator", "executive_viewer", "viewer_auditor", "tenant"]) {
  assert.equal(role([type]), "employee", type);
}
assert.equal(role([]), "employee");

// Core unreachable: fail open.
assert.equal(role(null), "asset_admin");

console.log("asset-workspace-access: ok");
