// node device-detail.check.mts
import assert from "node:assert/strict";
import { compareVersions, isUpdating, newDeviceConflict, NO_TOKEN, reportLabel, thaiError, updateOf, versionChoices, versionLock, versionSupport } from "./device-detail.ts";
import { formatThaiTime, type FleetDevice } from "./device-state.ts";

const check = { app_version: "1.1.0", update_track: "windows-x64", update_install_mode: "windows_managed", os_version: null, checked_at: "x" };
const base: FleetDevice = {
  id: "1", name: "d", tenant_id: "t", tenant_name: "T", registry_status: "active", lifecycle_status: "ACTIVE",
  os_version: null, app_version: "1.1.0", last_heartbeat_at: null, health: "online", ring: null, active_channel: null,
  last_check: check, latest_report: null, reported_version: null, is_recent_check: true, production_outcome: null, target_report: null,
};
const own = (state?: string, error_stage: string | null = null, change: Partial<FleetDevice> = {}) => updateOf({
  ...base,
  device_target: { release_id: "r", version: "1.1.1", release_status: "ready", set_at: "x", report: state ? { state, error_stage, error_code: null, received_at: "y" } : null },
  ...change,
});

assert.ok(compareVersions("1.0.10", "1.0.9") > 0, "numbers, not text");
assert.equal(compareVersions("1.0", "1.0.0.0"), 0);
assert.ok(Number.isNaN(compareVersions("1.0.0-qa", "1.0.0")));

assert.equal(updateOf(base), null);
assert.deepEqual([own()?.step, own()?.label], [0, "รอรอบเช็คอัปเดต"]);
assert.deepEqual([own("downloading")?.step, own("waiting_window")?.step, own("started")?.step], [2, 4, 6]);
assert.equal(own("started")?.tone, "primary", "restarting is not done yet");
assert.equal(own("healthy")?.tone, "success");
assert.equal(own(undefined, null, { last_check: { ...check, app_version: "1.1.1" } })?.tone, "success", "installed by hand counts");
assert.equal(own("failed", "download")?.step, 2, "the Player retries a download itself");
assert.deepEqual([own("failed", "apply")?.tone, own("failed", "apply")?.canRetry], ["error", true]);
assert.equal(own("rolled_back")?.label, "ล้มเหลว");
assert.deepEqual([own("downloading", null, { health: "offline" })?.step, own("downloading", null, { health: "offline" })?.label], [2, "เครื่องออฟไลน์"]);
assert.deepEqual([isUpdating(own()), isUpdating(own("healthy")), isUpdating(null)], [true, false, false]);
assert.equal(updateOf({ ...base, production_outcome: "timed_out" })?.tone, "warning");
assert.equal(updateOf({ ...base, production_outcome: "failed" })?.canRetry, false, "a rollout failure is handled on Rollout");
assert.equal(updateOf({ ...base, ring: "pilot", production_outcome: "healthy" }), null, "a pilot device is not in the rollout");
assert.equal(own("downloading", null, { production_outcome: "timed_out" })?.tone, "primary", "its own version wins over the rollout");

const releases = ["1.0.8", "1.1.1", "1.0.10", "1.1.0"].map((version) => ({ id: version, version }));
assert.deepEqual(versionChoices(base, releases).map((choice) => [choice.version, choice.canPick]), [["1.1.1", true], ["1.1.0", false], ["1.0.10", false], ["1.0.8", false]]);
assert.ok(versionChoices({ ...base, last_check: null }, releases).every((choice) => !choice.canPick));
assert.ok(versionChoices({ ...base, app_version: "1.2.0" }, releases).every((choice) => !choice.canPick), "the heartbeat already reports a newer version than the last check");
assert.equal(versionLock(base), null);
assert.ok(versionLock({ ...base, last_check: null }));
assert.ok(versionLock({ ...base, last_check: { ...check, app_version: "1.0.4" } })?.includes("1.0.5"));

const on = (player_capabilities: Record<string, unknown> | null, app_version = "1.1.1") => ({ ...base, app_version, player_capabilities });
assert.deepEqual(versionSupport([on(null), on({}), on({ web_v1: true }, "1.1.0")], "1.1.1"), [], "nobody reported");
assert.deepEqual(versionSupport([on({ multi_zone_v1: true, web_v1: true }), on({ multi_zone_v1: true })], "1.1.1").map((line) => [line.key, line.state]),
  [["multi_zone_v1", "yes"], ["web_v1", "some"], ["canvas_output_v1", "no"]], "an unreported Video wall is left out");

assert.equal(thaiError("Choose a version newer than 1.1.0."), "เลือกเวอร์ชันที่สูงกว่าเวอร์ชันที่เครื่องใช้อยู่");
assert.equal(thaiError(NO_TOKEN), NO_TOKEN);
assert.equal(thaiError("anything"), "ทำรายการไม่สำเร็จ ลองอีกครั้ง");
assert.match(thaiError("Invalid input: uploaded file size does not match"), /ลบเวอร์ชันนี้แล้วอัปโหลดใหม่/, "trying again cannot help");
assert.match(thaiError("Invalid input: windows-x64/1.2.0/a.nupkg already exists with different content"), /ต้องออกเลขเวอร์ชันใหม่/);
assert.equal(thaiError("The production ring is not open."), "ส่วนนี้ยังไม่เปิดใช้ในระบบจริง");
assert.match(thaiError("The feed is for another version."), /ไฟล์ไม่ผ่านการตรวจ.*The feed is for another version/, "the exact reason stays readable");
assert.equal(thaiError("เลือกไฟล์ใหม่"), "เลือกไฟล์ใหม่", "Thai text passes through");

// Core's own words for a 409 on a new device (createTenantAsset).
assert.equal(newDeviceConflict("Device quota reached (50/50). Please upgrade your plan or unregister unused devices."), "โควตาเครื่องของ Tenant นี้เต็มแล้ว (50/50)");
assert.match(newDeviceConflict('An asset with serial number "Device quota" is already registered in this tenant.'), /^Serial number นี้/);
assert.match(newDeviceConflict('An asset with MAC address "AA:BB" is already registered in this tenant.'), /^MAC address นี้/);
assert.match(newDeviceConflict("An asset with this serial number or MAC address is already registered in this tenant."), /^Serial number หรือ MAC address/);
assert.deepEqual(["downloading", "rolled_back", "brand_new"].map(reportLabel), ["กำลังดาวน์โหลด", "กลับไปใช้เวอร์ชันเดิม", "brand_new"]);
assert.equal(versionSupport([on({ web_v1: true }), on({ canvas_output_v1: true })], "1.1.1")[0].note, "รองรับ 1 จาก 2 เครื่อง");
assert.ok(formatThaiTime("2026-12-22T07:02:00Z").includes("2026"));
console.log("device-detail ok");
