// node update-state.check.mts
import assert from "node:assert/strict";
import { runningVersion, versionLock } from "./device-detail.ts";
import type { FleetDevice } from "./device-state.ts";
import { blockReason, bySentOrder, countReach, deviceState, fleetTargets, kindOf, type FleetTargets, type Sent } from "./update-state.ts";

const NOW = Date.parse("2026-12-25T12:00:00Z");
const RECENT = "2026-12-25T02:00:00Z";
const OLD = "2026-12-20T02:00:00Z";
const check = { app_version: "1.1.0", update_track: "windows-x64", update_install_mode: "windows_managed", os_version: "Windows 10.0.19045", checked_at: RECENT };
const base: FleetDevice = {
  id: "1", name: "d", tenant_id: "t", tenant_name: "T", registry_status: "active", lifecycle_status: "ACTIVE",
  os_version: "Windows 10.0.19045", app_version: "1.1.0", last_heartbeat_at: RECENT, health: "online", ring: null, active_channel: null,
  last_check: check, latest_report: null, reported_version: null, is_recent_check: true, production_outcome: null, target_report: null, device_target: null,
};
const report = (state: string, received_at = RECENT, error_stage: string | null = null) => ({ state, error_stage, error_code: null, received_at });
const own = (version: string, change: Partial<NonNullable<FleetDevice["device_target"]>> = {}) =>
  ({ device_target: { release_id: `r${version}`, version, release_status: "ready" as const, set_at: OLD, report: null, ...change } });
const targets = (version: string | null, change: Partial<FleetTargets["group"]> = {}, rollout: string | null = null): FleetTargets =>
  ({ group: { releaseId: version && `r${version}`, version, isPaused: false, members: {}, ...change }, rollout: { releaseId: rollout && `r${rollout}`, version: rollout } });
const none = targets(null);
const state = (change: Partial<FleetDevice>, chosen = "1.2.0", fleet = none) => deviceState({ ...base, ...change }, chosen, fleet, NOW);
const sent = (change: Partial<FleetDevice>, chosen = "1.2.0", fleet = none): Sent => {
  const found = state(change, chosen, fleet);
  assert.ok(found.bucket === "sent", `expected sent, got ${found.bucket}`);
  return found.sent;
};

// The six reasons, in order.
const reason = (change: Partial<FleetDevice>) => blockReason({ ...base, ...change });
const never = { last_check: null, last_heartbeat_at: null, registry_status: "pending" };
assert.equal(reason({}), null);
assert.equal(reason({ registry_status: "unregistered" }), "gone");
assert.equal(reason({ lifecycle_status: "retired" }), "gone", "a retired device that did check is not ready");
assert.equal(reason(never), "never");
assert.equal(reason({ last_check: null, os_version: null }), "no_os");
assert.equal(reason({ last_check: null, os_version: "Android 11" }), "no_build");
assert.equal(reason({ last_check: null, os_version: "Windows 10.0.14393" }), "no_build");
assert.equal(reason({ last_check: { ...check, update_track: "android" } }), "no_build");
assert.equal(reason({ last_check: { ...check, app_version: "1.0.4" } }), "on_site");
assert.equal(reason({ last_check: { ...check, update_install_mode: "manual" } }), "on_site");
assert.equal(reason({ last_check: null, app_version: "1.0.0.0" }), "on_site", "four parts is a Player from before updates");
assert.equal(reason({ last_check: null, app_version: "1.1.0" }), "no_check");
assert.equal(reason({ last_check: null, app_version: null }), "no_check");
for (const change of [{}, never, { last_check: null }, { last_check: { ...check, app_version: "1.0.4" } }, { last_check: { ...check, update_track: "x" } }]) {
  const device = { ...base, ...change };
  if (versionLock(device)) assert.ok(blockReason(device), "whatever Core refuses is never ready");
}

// The version a device runs.
assert.equal(runningVersion({ ...base, app_version: "1.3.0" }), "1.3.0", "the heartbeat is ahead of the check");
assert.equal(runningVersion({ ...base, app_version: "1.0.0" }), "1.1.0");
assert.equal(runningVersion({ ...base, last_check: null }), "1.1.0");
assert.equal(state({ app_version: "1.3.0" }).bucket, "current");

// No version on its way.
assert.equal(state({}).bucket, "ready");
assert.equal(state({}, "1.1.0").bucket, "current");
assert.equal(state({ ring: "pilot" }, "1.2.0", none).bucket, "ready", "a group with no version sends nothing");
assert.equal(state({ ...own("1.2.0", { release_status: "revoked" }), ring: "pilot" }, "1.2.0", targets("1.2.0")).bucket, "ready", "a withdrawn own version does not fall through to the group");

// Its own version.
assert.equal(sent(own("1.2.0")).update.label, "รอรอบเช็คอัปเดต");
assert.equal(sent(own("1.2.0", { report: report("failed", RECENT, "apply") })).update.canRetry, true);
assert.equal(sent(own("1.2.0", { report: report("failed", RECENT, "download") })).update.label, "กำลังดาวน์โหลด");
assert.equal(sent({ ...own("1.2.0", { report: report("healthy") }), app_version: "1.2.0" }).update.tone, "success", "confirmed in the last 48 hours");
assert.equal(state({ ...own("1.2.0", { report: report("healthy", OLD) }), app_version: "1.2.0" }).bucket, "current", "confirmed long ago");
assert.equal(sent(own("1.3.0")).version, "1.3.0", "a newer version is already on its way");
const busy = state(own("1.2.0"), "1.2.1");
assert.ok(busy.bucket === "ready" && busy.sent?.version === "1.2.0", "a fix can follow a version that is still being sent");

// The update group's version.
const member = { ring: "pilot" };
assert.deepEqual([sent(member, "1.2.0", targets("1.2.0")).isFollowingGroup, sent(member, "1.2.0", targets("1.2.0")).releaseId], [true, "r1.2.0"]);
assert.equal(sent(member, "1.2.0", targets("1.2.0", { isPaused: true })).update.label, "กลุ่มอัปเดตพักอยู่");
assert.equal(sent(member, "1.2.0", targets("1.2.0", { members: { 1: report("failed", RECENT, "apply") } })).update.canRetry, true);
assert.equal(state({ ...member, last_check: { ...check, app_version: "1.0.4" } }, "1.2.0", targets("1.2.0")).bucket, "blocked", "a member that cannot update is not on its way");
assert.equal(state({ ...member, app_version: "1.2.0" }, "1.2.0", targets("1.2.0")).bucket, "current");

// The rollout.
assert.equal(state({}, "1.2.0", targets(null, {}, "1.2.0")).bucket, "ready", "waiting for a slot is not sent yet");
assert.equal(sent({ production_outcome: "timed_out" }, "1.2.0", targets(null, {}, "1.2.0")).update.tone, "warning");

// A report counts only when it is about the group's version and came after it was sent.
const group = (release_id: string, received_at: string) => fleetTargets(
  { release_id: "r", paused: false, updated_at: "2026-12-24T00:00:00Z" },
  [{ added_at: "2026-12-01T00:00:00Z", device: { id: "1" }, latest_report: { release_id, ...report("failed", received_at) } }],
  [{ id: "r", version: "1.2.0" }], null).group;
assert.equal(group("r", RECENT).version, "1.2.0");
assert.equal(group("r", RECENT).members["1"]?.state, "failed");
assert.equal(group("other", RECENT).members["1"], null);
assert.equal(group("r", OLD).members["1"], null);

assert.deepEqual([kindOf(base), kindOf({ ...base, last_check: null, os_version: "Windows 10.0.14393" }), kindOf({ ...base, last_check: null, os_version: "Android 9" }), kindOf({ ...base, last_check: null, os_version: null })],
  ["windows", "windows_old", "android", null]);
const order = [sent({ ...own("1.2.0", { report: report("healthy") }) }), sent(own("1.2.0")), sent(own("1.2.0", { report: report("rolled_back") }))].sort(bySentOrder);
assert.deepEqual(order.map((item) => item.update.tone), ["error", "primary", "success"]);

// What saving a version for many devices really reaches.
const mixed = [base, { ...base, app_version: "1.2.0" }, { ...base, registry_status: "unregistered" }, { ...base, last_check: null, os_version: "Android 9" }];
assert.equal(countReach(mixed, "1.2.0"), 1, "not the one on it already, nor those that cannot update");
assert.equal(countReach(mixed, "1.0.0"), 0);
console.log("update-state ok");
