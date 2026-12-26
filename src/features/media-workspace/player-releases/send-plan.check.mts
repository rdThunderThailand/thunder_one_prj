// node send-plan.check.mts
import assert from "node:assert/strict";
import type { FleetDevice } from "./device-state.ts";
import { canJoinGroup, leavingGroup, sendSteps, tenantCounts } from "./send-plan.ts";
import type { FleetTargets } from "./update-state.ts";

const device = (ring: string | null, hasOwn: boolean) => ({ ring, device_target: hasOwn ? { release_id: "r" } : null }) as FleetDevice;
const targets = (releaseId: string | null, isPaused = false): FleetTargets =>
  ({ group: { releaseId, version: null, isPaused, members: {} }, rollout: { releaseId: null, version: null } });

assert.deepEqual([canJoinGroup("r", targets("r")), canJoinGroup("r", targets("r", true)), canJoinGroup("r", targets("other")), canJoinGroup("r", targets(null))],
  [true, false, false, false]);

assert.deepEqual(sendSteps(device(null, false), true), ["join"]);
assert.deepEqual(sendSteps(device("pilot", true), true), ["clear", "join"], "clearing after joining would leave it waiting for its hourly check");
assert.deepEqual(sendSteps(device("pilot", true), false), ["set"]);

const mixed = [device("pilot", false), device("pilot", true), device(null, false)];
assert.equal(leavingGroup(mixed, false).length, 1, "a member with its own version left the group before");
assert.equal(leavingGroup(mixed, true).length, 0);

const ofTenant = (tenant_id: string, tenant_name: string | null) => ({ tenant_id, tenant_name }) as FleetDevice;
assert.deepEqual(tenantCounts([ofTenant("a", "A"), ofTenant("b", null), ofTenant("a", "A")]),
  [{ id: "a", name: "A", count: 2 }, { id: "b", name: "ไม่มีชื่อ Tenant", count: 1 }]);
console.log("send-plan ok");
