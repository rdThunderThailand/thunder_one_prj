import { compareVersions, runningVersion } from "./device-detail.ts";
import { noCheckReason, type FleetDevice } from "./device-state.ts";

// ADR 0029 amendment 1 items 3, 4 and 8: what the Rollout table says about a device, drawn from facts only.

export type DeviceStatus =
  | "test_group" | "own_version" | "updated" | "failed" | "timed_out" | "unsupported" | "updating"
  | "no_version" | "not_eligible" | "no_check" | "on_version" | "waiting";

/** The statuses of devices that should get the version: the rollout the summary counts. */
export const ROLLOUT_STATUSES = ["updated", "updating", "failed", "timed_out", "unsupported", "waiting"] as const;

export const STATUS_LABEL: Record<DeviceStatus, string> = {
  test_group: "อยู่ในกลุ่มอัปเดต",
  own_version: "ตั้งเวอร์ชันเฉพาะเครื่อง",
  updated: "อัปเดตแล้ว",
  failed: "ล้มเหลว",
  timed_out: "ไม่รายงานในเวลา",
  unsupported: "เครื่องไม่รองรับ",
  updating: "กำลังอัปเดต",
  no_version: "ยังไม่ตั้งเวอร์ชัน",
  not_eligible: "อัปเดตเองไม่ได้",
  no_check: "ยังไม่เช็คอัปเดต",
  on_version: "ใช้เวอร์ชันนี้แล้ว",
  waiting: "รอคิว",
};

export type RolloutTarget = { version: string | null; isPaused: boolean };
export type DeviceRollout = { status: DeviceStatus; label: string; reason: string | null };

const OUTCOME_STATUS = { healthy: "updated", failed: "failed", timed_out: "timed_out", unsupported: "unsupported", in_flight: "updating" } as const;

/** First match wins. The outcome comes before every eligibility test because the cap counts a live offer whatever the device checks later. */
export function rolloutOf(device: FleetDevice, target: RolloutTarget): DeviceRollout {
  const make = (status: DeviceStatus, reason: string | null = null): DeviceRollout => ({
    status,
    reason,
    label: target.isPaused && (status === "updating" || status === "waiting") ? "พักอยู่" : status === "not_eligible" && reason ? `อัปเดตเองไม่ได้: ${reason}` : STATUS_LABEL[status],
  });
  // Core ADR 0039: a version set on the device itself comes before the update group and the rollout.
  if (device.device_target) return make("own_version");
  if (device.ring === "pilot") return make("test_group");
  if (device.production_outcome) return make(OUTCOME_STATUS[device.production_outcome]);
  if (!target.version) return make("no_version");
  const check = device.last_check;
  if (check && check.update_track !== "windows-x64") return make("not_eligible", `อัปเดตผ่าน ${check.update_track}`);
  if (check && check.update_install_mode !== "windows_managed") return make("not_eligible", `โหมดติดตั้ง ${check.update_install_mode}`);
  const tooOld = noCheckReason(device);
  if (tooOld) return make("not_eligible", tooOld);
  if (!check || !device.is_recent_check) return make("no_check");
  // A version that cannot be compared stays waiting. The heartbeat counts too, as everywhere on the page.
  if (compareVersions(runningVersion(device) ?? "", target.version) >= 0) return make("on_version");
  return make("waiting");
}

export const isInRollout = (status: DeviceStatus) => (ROLLOUT_STATUSES as readonly string[]).includes(status);

/** Count per status over the device rows: the table and the summary come from the same helper, so they cannot disagree. */
export function countStatuses(devices: FleetDevice[], target: RolloutTarget) {
  const counts = Object.fromEntries(Object.keys(STATUS_LABEL).map((status) => [status, 0])) as Record<DeviceStatus, number>;
  for (const device of devices) counts[rolloutOf(device, target).status] += 1;
  return counts;
}
