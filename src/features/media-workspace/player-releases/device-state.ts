// ADR 0028 §11 items 3 and 4: what the All devices page shows and which devices it lets a super admin add.

export type FleetDevice = {
  id: string;
  name: string;
  tenant_id: string;
  tenant_name: string | null;
  registry_status: string;
  lifecycle_status: string | null;
  os_version: string | null;
  app_version: string | null;
  last_heartbeat_at: string | null;
  health: "online" | "warning" | "offline";
  ring: string | null;
  active_channel: { id: string; name: string } | null;
  last_check: { app_version: string; update_track: string; update_install_mode: string; os_version: string | null; checked_at: string } | null;
  latest_report: { state: string; occurred_at: string } | null;
  reported_version: string | null;
  // ADR 0029 amendment 1: rollout facts from player_update_devices_list.
  is_recent_check: boolean | null;
  production_outcome: "in_flight" | "healthy" | "failed" | "timed_out" | "unsupported" | null;
  target_report: { state: string; error_stage: string | null; error_code: string | null; received_at: string } | null;
  /** Canvas output block (Core 20261218093000); absent from an older Core. Read with parseScreenCanvas. */
  canvas?: unknown;
  // Core ADR 0039; absent from an older Core.
  player_capabilities?: Record<string, unknown> | null;
  /** The version set on this device alone, which replaces its update group's. */
  device_target?: {
    release_id: string;
    version: string;
    release_status: "ready" | "revoked";
    set_at: string;
    report: { state: string; error_stage: string | null; error_code: string | null; received_at: string } | null;
  } | null;
};

export type ResolvedVersion = { version: string; source: "update report" | "update check" | "device record" };

const RETIRED = new Set(["DECOMMISSIONED", "RETIRED", "DISPOSED"]);

const THAI_TIME = new Intl.DateTimeFormat("th-TH-u-ca-gregory", { dateStyle: "medium", timeStyle: "short", hourCycle: "h23", timeZone: "Asia/Bangkok" });
export const formatThaiTime = (value: string | null | undefined) => (value ? THAI_TIME.format(new Date(value)) : "ไม่เคย");

const REGISTRY: Record<string, string> = { registered: "ลงทะเบียนแล้ว", active: "ใช้งานอยู่", pending: "รอเปิดใช้งาน", unregistered: "ยกเลิกแล้ว" };
export const registryLabel = (status: string) => REGISTRY[status] ?? status;

/** Same order as the Pilot page: the newest report's running version, then the last update-check, then the device record. */
export function resolveVersion(device: FleetDevice): ResolvedVersion | null {
  if (device.reported_version) return { version: device.reported_version, source: "update report" };
  if (device.last_check) return { version: device.last_check.app_version, source: "update check" };
  if (device.app_version) return { version: device.app_version, source: "device record" };
  return null;
}

/** ADR 0028 amendment 5 item 6: the update-check's version, else the device record's. Never the update report, which a hand install does not refresh. */
export const currentVersion = (device: FleetDevice) => device.last_check?.app_version ?? device.app_version;

export const osOf = (device: FleetDevice) => device.last_check?.os_version ?? device.os_version;

export const isWindows = (device: FleetDevice) => /windows/i.test(osOf(device) ?? "");

// The Player never starts its check loop below this Windows build (1809), so such a device stays without an update-check.
const MIN_WINDOWS_BUILD = 17763;

/** Why a device that never sent an update-check cannot send one, or null. Display only: it does not block adding the device. */
export function noCheckReason(device: Pick<FleetDevice, "last_check" | "os_version">): string | null {
  const build = device.last_check ? null : /windows.*\b10\.0\.(\d+)/i.exec(device.os_version ?? "")?.[1];
  return build && Number(build) < MIN_WINDOWS_BUILD ? `Windows build ${build} is too old (needs ${MIN_WINDOWS_BUILD} or newer)` : null;
}

export type CheckStatus = "pass" | "fail" | "unknown";

/** One line of the modal's checklist. `reason` is the short blocker text, used only when the check fails. */
export type PilotCheck = { label: string; status: CheckStatus; reason: string; note: string };

/** A short reason for the row and a sentence that says what the device reported and what to do. */
export type PilotBlocker = { reason: string; detail: string };

const PASS_MODE = "windows_managed";
const PASS_TRACK = "windows-x64";

/**
 * Every guard in the order they apply, each passing, failing or unknown (no update-check to judge by). A One guard
 * only: Core accepts any Media Device. Without an update-check the OS is a hint and never blocks, because
 * update-check eligibility rests on install mode and track (Decision 9).
 */
export function pilotChecks(device: FleetDevice): PilotCheck[] {
  const check = device.last_check;
  const checkedAt = check ? formatThaiTime(check.checked_at) : "";
  const isConnected = ["active", "registered"].includes(device.registry_status) || !!device.last_heartbeat_at || !!check;
  const isRetired = !!device.lifecycle_status && RETIRED.has(device.lifecycle_status.toUpperCase());
  const status = (isFail: boolean, isKnown = true): CheckStatus => (isFail ? "fail" : isKnown ? "pass" : "unknown");
  return [
    {
      label: "ยังไม่อยู่ในกลุ่มอัปเดต",
      status: status(!!device.ring),
      reason: "อยู่ในกลุ่มอัปเดตแล้ว",
      note: device.ring ? `อยู่ในกลุ่ม ${device.ring} ถ้าจะเพิ่มใหม่ ให้เอาออกในหน้า Pilot ก่อน` : "ไม่อยู่ในกลุ่มใด",
    },
    {
      // ADR 0028 amendment 7: the Player picker's rule. Core writes pending, then active; registered is legacy seed data.
      label: "ยังลงทะเบียนกับ Tenant",
      status: status(device.registry_status === "unregistered"),
      reason: "ยกเลิกการลงทะเบียนแล้ว",
      note: device.registry_status === "unregistered"
        ? "เครื่องนี้ถูกยกเลิกการลงทะเบียน ลงทะเบียนใหม่ก่อนเพิ่ม"
        : `สถานะการลงทะเบียน: ${registryLabel(device.registry_status)}`,
    },
    {
      label: "เคยเชื่อมต่อกับ Core",
      status: status(!isConnected),
      reason: "ไม่เคยเชื่อมต่อ",
      note: isConnected
        ? "พบสัญญาณจากเครื่อง การเช็คอัปเดต หรือการลงทะเบียนที่ใช้งานอยู่"
        : `สถานะการลงทะเบียน: ${registryLabel(device.registry_status)} และยังไม่มีสัญญาณจากเครื่อง เปิดใช้งาน Player ที่เครื่องให้เชื่อมต่อก่อนหนึ่งครั้ง`,
    },
    {
      label: "ยังใช้งานอยู่",
      status: status(isRetired),
      reason: "เลิกใช้งานแล้ว",
      note: isRetired ? `สถานะเครื่อง: ${device.lifecycle_status} เพิ่มได้เฉพาะเครื่องที่ยังใช้งานอยู่` : `สถานะเครื่อง: ${device.lifecycle_status ?? "ไม่ได้ตั้งไว้"}`,
    },
    {
      label: `อัปเดตผ่าน track ${PASS_TRACK}`,
      status: status(!!check && check.update_track !== PASS_TRACK, !!check),
      reason: `อัปเดตผ่าน ${check?.update_track} ไม่ใช่ ${PASS_TRACK}`,
      note: !check
        ? "ยังไม่เคยเช็คอัปเดต จึงยังไม่ทราบ แต่เพิ่มได้"
        : check.update_track !== PASS_TRACK
          ? `การเช็คอัปเดตล่าสุด (${checkedAt}) รายงาน track ${check.update_track} แต่กลุ่มอัปเดตมีเฉพาะ ${PASS_TRACK}`
          : `การเช็คอัปเดตล่าสุด (${checkedAt}) รายงาน ${check.update_track}`,
    },
    {
      label: "ติดตั้งอัปเดตเองได้",
      status: status(!!check && check.update_install_mode !== PASS_MODE, !!check),
      reason: `โหมดติดตั้ง ${check?.update_install_mode}`,
      note: !check
        ? "ยังไม่เคยเช็คอัปเดต จึงยังไม่ทราบ แต่เพิ่มได้"
        : check.update_install_mode !== PASS_MODE
          ? `การเช็คอัปเดตล่าสุด (${checkedAt}) รายงานโหมด ${check.update_install_mode} เครื่องต้องติดตั้งอัปเดตเองได้ (${PASS_MODE})`
          : `การเช็คอัปเดตล่าสุด (${checkedAt}) รายงาน ${check.update_install_mode}`,
    },
    {
      label: "ไม่ได้ใช้ 1.0.4",
      status: status(currentVersion(device) === "1.0.4"),
      reason: "ต้องติดตั้ง 1.0.5 ที่เครื่องก่อน",
      note: currentVersion(device) === "1.0.4"
        ? "เครื่องใช้ 1.0.4 ซึ่งรับเฉพาะอัปเดตที่มีลายเซ็น ติดตั้ง 1.0.5 ที่เครื่องก่อนแล้วค่อยเพิ่ม"
        : `เวอร์ชัน: ${currentVersion(device) ?? "ไม่ทราบ"}`,
    },
  ];
}

/** The first failing check, or null when the device can be ticked. */
export function pilotBlocker(device: FleetDevice): PilotBlocker | null {
  const failed = pilotChecks(device).find((item) => item.status === "fail");
  return failed ? { reason: failed.reason, detail: failed.note } : null;
}

/** Counts the version strings exactly as reported, so `1.0` and `1.0.0.0` count apart. Largest group first. */
export function countVersions(devices: FleetDevice[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const device of devices) {
    const key = resolveVersion(device)?.version ?? "Unknown";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

// ponytail: fixed Asia/Bangkok so server and client render the same text; use the viewer's zone if users span zones.
const TIME = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", hourCycle: "h23", timeZone: "Asia/Bangkok" });
export const formatTime = (value: string | null | undefined) => (value ? TIME.format(new Date(value)) : "Never");
