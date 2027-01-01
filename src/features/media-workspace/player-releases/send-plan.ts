import type { FleetDevice } from "./device-state.ts";
import type { FleetTargets } from "./update-state.ts";

// ADR 0145 decision 3: one button, and the page picks how each ticked device gets the version.

/** clear: drop the device's own version. join: add it to the update group. set: put the version on the device alone. */
export type SendStep = "clear" | "join" | "set";

/** Staying in the group is offered only for the version the group installs right now. */
export const canJoinGroup = (releaseId: string, { group }: FleetTargets) => group.releaseId === releaseId && !group.isPaused;

/** Joining wakes the device and clearing does not, so clear comes first: the other way round it waits for its hourly check. */
export function sendSteps(device: FleetDevice, isJoining: boolean): SendStep[] {
  if (!isJoining) return ["set"];
  return device.device_target ? ["clear", "join"] : ["join"];
}

/** Group members that would stop following the group. One with its own version already has. */
export const leavingGroup = (devices: FleetDevice[], isJoining: boolean) =>
  isJoining ? [] : devices.filter((device) => device.ring === "pilot" && !device.device_target);

/** How many of these devices each Tenant has, for the confirm dialogs. */
export const tenantCounts = (devices: FleetDevice[]) =>
  [...Map.groupBy(devices, (device) => device.tenant_id)].map(([id, list]) => ({ id, name: list[0].tenant_name ?? "ไม่มีชื่อ Tenant", count: list.length }));

/** Past this many devices the dialog warns and offers one Tenant first. It never blocks (ADR 0145 decision 4). */
export const WARN_ABOVE = 20;
