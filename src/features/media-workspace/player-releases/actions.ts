"use server";

import { env } from "@/config/env";
import { getAuthToken, getSession } from "@/features/auth/services/get-session";
import type { CanvasOutputRequest } from "../channels/canvas-output";
import { newDeviceConflict, NO_TOKEN, NOT_SURE_REGISTERED } from "./device-detail";
import { CAPTURE_INTERVALS, type FleetDevice } from "./device-state";

type Selection = { name: string; version: string; files: { name: string; size: number }[] };
type Command =
  | (Selection & { action: "prepare" })
  | (Selection & { action: "register"; id: string; description: string })
  | { action: "download"; id: string; file: string };

type Release = {
  id: string;
  display_name: string;
  /** Our team's note about the version. Null when there is none, absent from an older Core. */
  description?: string | null;
  version: string;
  created_at: string;
  files: { name: string; size: number; sha256: string }[];
  // player_releases.download_id is unique, so PostgREST embeds one object or null, never an array.
  admitted: { id: string; status: "ready" | "revoked"; admitted_at: string } | null;
};

type Device = { id: string; name: string; tenant_id: string; app_version: string | null; last_heartbeat_at: string | null };
type PilotMember = {
  ring: string;
  added_at: string;
  device: Device | null;
  last_check: { app_version: string; checked_at: string } | null;
  latest_report: { release_id: string | null; state: string; running_version: string | null; error_stage: string | null; error_code: string | null; received_at: string } | null;
};
type Target = { release_id: string | null; paused: boolean; policy_revision: number; updated_at: string } | null;

export type RolloutStatus = {
  release_id: string | null;
  version: string | null;
  paused: boolean;
  pause_reason: string | null;
  policy_revision: number;
  in_flight_cap: number;
  failure_limit: number;
  updated_at: string;
} | null;

export type DeviceHistory = {
  last_check: {
    app_version: string; update_track: string; update_install_mode: string; silent_install_supported: boolean | null;
    capability_reason: string | null; updater_version: string | null; os_version: string | null; free_bytes: number | null; checked_at: string;
  } | null;
  reports: {
    id: string; state: string; from_version: string | null; target_version: string | null; running_version: string | null;
    error_stage: string | null; error_code: string | null; media_rendered: boolean | null;
    occurred_at: string; received_at: string;
  }[];
};

type Result<T> = { data: T } | { error: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PILOT_TARGET = "player-update/targets/pilot/windows-x64";
const PRODUCTION_TARGET = "player-update/targets/production/windows-x64";

/** Calls a Core Player release admin route, or another Core route under `root`. A 400 shows Core's own reason when `showReason` is set. */
async function coreRequest<T>(
  path: string,
  init: { method: string; body?: unknown; showReason?: boolean; conflict?: string | ((reason: string) => string); tenantId?: string; denied?: string; missing?: string; failed?: string; root?: string } = { method: "GET" },
): Promise<Result<T>> {
  const session = await getSession();
  if (session === "forbidden" || !session.isSuperAdmin) return { error: "Player releases require platform administrator access." };
  const token = await getAuthToken();
  if (!token || !env.coreApiUrl || !env.coreApiKey) return { error: "Could not connect to Player releases." };
  try {
    const response = await fetch(`${env.coreApiUrl}/api/core/v1/${init.root ?? "media"}/${path}`, {
      method: init.method,
      headers: {
        Authorization: `Bearer ${token}`,
        "x-api-key": env.coreApiKey,
        "Content-Type": "application/json",
        // A tenant-scoped Media route (not player-update/*) needs the device's own tenant.
        ...(init.tenantId ? { "x-tenant-id": init.tenantId } : {}),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
    });
    const payload = await response.json();
    if (response.ok && payload.success) return { data: payload.data as T };
    const reason = typeof payload.error === "string" && payload.error.startsWith("Invalid input: ")
      ? payload.error.slice("Invalid input: ".length)
      : "";
    if (response.status === 400 && init.showReason && reason) return { error: `${reason[0].toUpperCase()}${reason.slice(1)}.` };
    if (response.status === 409) return { error: typeof init.conflict === "function" ? init.conflict(String(payload.error)) : init.conflict ?? "This version is already registered." };
    if (response.status === 400) return { error: "Check the release details and upload all selected files." };
    if (response.status === 403 && init.denied) return { error: init.denied };
    if (response.status === 401 || response.status === 403) return { error: "Player releases require platform administrator access." };
    if (response.status === 404) return { error: init.missing ?? "This item no longer exists. Refresh the page." };
    return { error: init.failed ?? "Could not complete the Player release request. Try again." };
  } catch {
    return { error: init.failed ?? "Could not connect to Player releases. Try again." };
  }
}

function command<T>(body: Command) {
  return coreRequest<T>("player-releases", { method: "POST", body });
}

function byId<T>(id: string, run: () => Promise<Result<T>>): Promise<Result<T>> {
  return UUID.test(id) ? run() : Promise.resolve({ error: "This item no longer exists. Refresh the page." });
}

export async function listPlayerReleases() {
  return coreRequest<Release[]>("player-releases");
}

export async function preparePlayerRelease(selection: Selection) {
  return command<{ id: string; uploads: { name: string; url: string }[] }>({ ...selection, action: "prepare" });
}

export async function registerPlayerRelease(id: string, selection: Selection, description: string) {
  return command<{ id: string }>({ ...selection, action: "register", id, description });
}

export async function downloadPlayerRelease(id: string, file: string) {
  return command<{ url: string }>({ action: "download", id, file });
}

/** ADR 0028 §4 (amendment 4): Core checks the vpk feed, builds an unsigned manifest, copies the files to the public bucket and records the release. */
export async function admitPlayerRelease(downloadId: string) {
  return byId(downloadId, () => coreRequest<{ id: string }>(`player-releases/${downloadId}/admit`, {
    method: "POST", showReason: true, conflict: "This release was already admitted with different files. Refresh the page.",
  }));
}

/** ADR 0028 §8: one way; a target on this release is cleared in the same step. */
export async function revokePlayerRelease(admittedId: string) {
  return byId(admittedId, () => coreRequest<null>(`player-releases/admitted/${admittedId}/revoke`, { method: "POST" }));
}

/** ADR 0028 §11 amendment 2: display name only, in any status. */
export async function renamePlayerRelease(downloadId: string, name: string) {
  return byId(downloadId, () => coreRequest<null>(`player-releases/${downloadId}`, { method: "PATCH", body: { name } }));
}

/** Core ADR 0043: an empty text removes the note. */
export async function describePlayerRelease(downloadId: string, description: string) {
  return byId(downloadId, () => coreRequest<null>(`player-releases/${downloadId}`, { method: "PATCH", body: { description } }));
}

/** ADR 0028 §11 amendment 2: only a release that is not approved; its version can then be uploaded again. */
export async function deletePlayerRelease(downloadId: string) {
  return byId(downloadId, () => coreRequest<null>(`player-releases/${downloadId}`, {
    method: "DELETE", conflict: "This release was approved or its files are already public, so it cannot be deleted. Refresh the page.",
  }));
}

// Pilot page (ADR 0028 §11): one ring, one track.

export async function listPilotMembers() {
  return coreRequest<PilotMember[]>("player-update/devices");
}

/** ADR 0028 §11 item 4: every Media Device of every tenant; the page filters and counts. */
export async function listAllDevices() {
  return coreRequest<FleetDevice[]>("player-update/all-devices");
}

/**
 * Saves or clears where a device draws its Canvas, through the device's own tenant: Core's
 * screens/{id}/canvas-output only takes a tenant Thunder One serves, which a platform super admin may enter.
 */
export async function setDeviceCanvasOutput(assetId: string, tenantId: string, request: CanvasOutputRequest) {
  if (!UUID.test(tenantId)) return { error: "This item no longer exists. Refresh the page." };
  if (request.kind === "none") return { data: null };
  const path = `screens/${assetId}/canvas-output`;
  const denied = "Thunder One does not serve this device's tenant, so its canvas output cannot be set here.";
  return byId(assetId, () => request.kind === "clear"
    ? coreRequest<unknown>(path, { method: "DELETE", tenantId, denied })
    : coreRequest<unknown>(path, { method: "PUT", body: request.body, showReason: true, tenantId, denied }));
}

/** Adds a device to a tenant. Core issues its token in the same call; the page reads it through requestDeviceToken, which is audited. */
export async function registerDevice(tenantId: string, device: { name: string; serialNumber: string; macAddress: string }): Promise<Result<{ id: string }>> {
  const name = device.name.trim();
  if (!UUID.test(tenantId) || !name) return { error: "เลือก Tenant และใส่ชื่อเครื่องก่อน" };
  const result = await coreRequest<{ asset: { id: string } }>(`${tenantId}/assets`, {
    method: "POST",
    body: { device_name: name, serial_number: device.serialNumber, mac_address: device.macAddress },
    root: "tenants",
    conflict: newDeviceConflict,
    missing: "ไม่พบ Tenant นี้แล้ว รีเฟรชหน้าแล้วเลือกอีกครั้ง",
    failed: NOT_SURE_REGISTERED,
  });
  // Only the id: Core answers with the whole credentials row, which must not reach the browser.
  return "error" in result ? result : { data: { id: result.data.asset.id } };
}

/** The device's name everywhere in the platform, through its own tenant. */
export async function renameDevice(assetId: string, tenantId: string, name: string) {
  if (!UUID.test(tenantId)) return { error: "This item no longer exists. Refresh the page." };
  return byId(assetId, () => coreRequest<unknown>(`${tenantId}/assets/${assetId}`, { method: "PATCH", body: { name }, root: "tenants" }));
}

/** Core ADR 0039: the version of one device, instead of its update group's. Null goes back to the group. */
export async function setDeviceTarget(assetId: string, releaseId: string | null) {
  if (releaseId !== null && !UUID.test(releaseId)) return { error: "Choose an admitted release." };
  return byId(assetId, () => coreRequest<{ policy_revision: number | null }>(`player-update/devices/${assetId}/target`, {
    method: "PUT", body: { release_id: releaseId }, showReason: true,
  }));
}

/** ADR 0134: how often the Player takes a picture of its screen on its own; 0 is off. */
export async function setDeviceCaptureInterval(assetId: string, seconds: number) {
  if (!CAPTURE_INTERVALS.includes(seconds)) return { error: "Choose a listed interval." };
  return byId(assetId, () => coreRequest<{ capture_interval_seconds: number }>(`player-update/devices/${assetId}/capture-interval`, {
    method: "PUT", body: { interval_seconds: seconds }, showReason: true,
  }));
}

/** Core ADR 0039: `reveal` reads the working token; `rotate` revokes it and answers a new one. Core audits both. */
export async function requestDeviceToken(assetId: string, action: "reveal" | "rotate") {
  return byId(assetId, () => coreRequest<{ token: string }>(`player-update/devices/${assetId}/token`, {
    method: "POST", body: { action }, showReason: true, missing: action === "reveal" ? NO_TOKEN : undefined,
  }));
}

export async function addPilotMember(assetId: string) {
  return byId(assetId, () => coreRequest<null>(`player-update/ring-members/${assetId}`, { method: "PUT", body: { ring: "pilot" }, showReason: true }));
}

export async function removePilotMember(assetId: string) {
  return byId(assetId, () => coreRequest<null>(`player-update/ring-members/${assetId}`, { method: "DELETE" }));
}

export async function getPilotTarget() {
  return coreRequest<Target>(PILOT_TARGET);
}

export async function setPilotTarget(releaseId: string | null) {
  if (releaseId !== null && !UUID.test(releaseId)) return { error: "Choose an admitted release." };
  return coreRequest<{ policy_revision: number }>(PILOT_TARGET, { method: "PUT", body: { release_id: releaseId }, showReason: true });
}

export async function pausePilotTarget(isPaused: boolean) {
  return coreRequest<{ policy_revision: number }>(PILOT_TARGET, { method: "PUT", body: { paused: isPaused }, showReason: true });
}

// Rollout page (ADR 0029): the production ring, every device not in the update group.

export async function getRolloutStatus() {
  return coreRequest<RolloutStatus>("player-update/rollouts/production/windows-x64");
}

/** Core ADR 0043 decision 7: Core refuses every change of the rollout while it is shut. An older Core does not say, and then it counts as open. */
export async function isRolloutOpen() {
  const result = await coreRequest<{ open?: boolean } | null>(PRODUCTION_TARGET);
  return "error" in result || result.data?.open !== false;
}

export async function setProductionTarget(releaseId: string | null) {
  if (releaseId !== null && !UUID.test(releaseId)) return { error: "Choose an admitted release." };
  return coreRequest<{ policy_revision: number }>(PRODUCTION_TARGET, { method: "PUT", body: { release_id: releaseId }, showReason: true });
}

export async function pauseProductionTarget(isPaused: boolean) {
  return coreRequest<{ policy_revision: number }>(PRODUCTION_TARGET, { method: "PUT", body: { paused: isPaused }, showReason: true });
}

export async function setProductionLimits(inFlightCap: number, failureLimit: number) {
  return coreRequest<{ policy_revision: null }>(PRODUCTION_TARGET, {
    method: "PUT", body: { in_flight_cap: inFlightCap, failure_limit: failureLimit }, showReason: true,
  });
}

/** ADR 0029 amendment 1 item 7: the drawer's data, loaded when it opens. */
export async function getDeviceHistory(assetId: string) {
  return byId(assetId, () => coreRequest<DeviceHistory>(`player-update/devices/${assetId}/reports`));
}
