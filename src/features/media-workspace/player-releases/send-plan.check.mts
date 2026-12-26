// node send-plan.check.mts
import assert from "node:assert/strict";
import type { FleetDevice } from "./device-state.ts";
import { canJoinGroup, leavingGroup, sendSteps } from "./send-plan.ts";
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
console.log("send-plan ok");
