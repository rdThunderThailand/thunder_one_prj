import { compareVersions, runningVersion, updateOf, versionLock, type DeviceUpdate, type GroupOffer } from "./device-detail.ts";
import { currentVersion, hasConnected, isRetired, isWindows, noCheckReason, osOf, PASS_MODE, PASS_TRACK, type FleetDevice } from "./device-state.ts";

// ADR 0145 decision 2: which of four groups a device is in for the chosen version, and why some cannot update.

export type BlockReason = "gone" | "never" | "no_os" | "no_build" | "on_site" | "no_check";

/** In the order they are tested, with what someone has to do first. */
export const BLOCK_REASONS: Record<BlockReason, { label: string; todo: string }> = {
  gone: { label: "ยกเลิกการลงทะเบียนหรือเลิกใช้แล้ว", todo: "ลงทะเบียนใหม่กับ Tenant" },
  never: { label: "ไม่เคยเชื่อมต่อ", todo: "เปิดเครื่องให้เชื่อมต่อหนึ่งครั้ง" },
  no_os: { label: "ไม่รู้ระบบปฏิบัติการ", todo: "รอเครื่องออนไลน์และรายงานข้อมูลเข้ามา" },
  no_build: { label: "ยังไม่มีชุดติดตั้งสำหรับชนิดเครื่องนี้", todo: "รอชุดติดตั้งของ Windows รุ่นเก่าและ Android" },
  on_site: { label: "ต้องไปติดตั้งที่เครื่องก่อน", todo: "ติดตั้ง Player ที่อัปเดตเองได้หนึ่งครั้ง ครั้งต่อไปส่งจากหน้านี้ได้" },
  no_check: { label: "ยังไม่เคยเช็คอัปเดต", todo: "เปิดเครื่องให้ Player เช็คอัปเดตหนึ่งครั้ง" },
};

// 1.0.4 and older take signed updates only.
const canSelfUpdate = (version: string) => /^\d+\.\d+\.\d+$/.test(version) && compareVersions(version, "1.0.5") >= 0;

/** Why this device cannot update by itself, or null. Stricter than versionLock: Core does not check a retired device. */
export function blockReason(device: FleetDevice): BlockReason | null {
  const check = device.last_check;
  const version = currentVersion(device);
  if (device.registry_status === "unregistered" || isRetired(device)) return "gone";
  if (!hasConnected(device)) return "never";
  if (!check && !osOf(device)) return "no_os";
  if (check ? check.update_track !== PASS_TRACK : !isWindows(device) || noCheckReason(device)) return "no_build";
  if ((version && !canSelfUpdate(version)) || (check && check.update_install_mode !== PASS_MODE)) return "on_site";
  return versionLock(device) ? "no_check" : null;
}

/** How many of these devices would download `version` if it became theirs. The others run it already or cannot update by themselves. */
export const countReach = (devices: FleetDevice[], version: string) =>
  devices.filter((device) => !blockReason(device) && compareVersions(runningVersion(device) ?? "0", version) < 0).length;

export type DeviceKind = "windows" | "windows_old" | "android";

/** The kind of installer a device needs, or null when it never said. */
export function kindOf(device: FleetDevice): DeviceKind | null {
  if (device.last_check?.update_track === PASS_TRACK) return "windows";
  if (/android/i.test(osOf(device) ?? "")) return "android";
  if (!isWindows(device)) return null;
  return noCheckReason(device) ? "windows_old" : "windows";
}

type Report = GroupOffer["report"];

/** The update group and the rollout, as far as a device's update depends on them. */
export type FleetTargets = {
  group: { releaseId: string | null; version: string | null; isPaused: boolean; members: Record<string, Report> };
  rollout: { releaseId: string | null; version: string | null };
};

type MemberRow = { added_at: string; device: { id: string } | null; latest_report: (NonNullable<Report> & { release_id: string | null }) | null };
type TargetRow = { release_id: string | null; paused: boolean; updated_at: string } | null;

/** Keeps a member's report only when it is about the group's version and came after that version was sent to it. */
export function fleetTargets(target: TargetRow, members: MemberRow[], releases: { id: string; version: string }[], rollout: { release_id: string | null; version: string | null } | null): FleetTargets {
  const releaseId = target?.release_id ?? null;
  const sentAt = (member: MemberRow) => Math.max(Date.parse(member.added_at), Date.parse(target?.updated_at ?? member.added_at));
  return {
    group: {
      releaseId,
      version: releases.find((release) => release.id === releaseId)?.version ?? null,
      isPaused: target?.paused ?? false,
      members: Object.fromEntries(members.flatMap((member) => {
        const report = member.latest_report;
        const isOfThisOffer = !!report && report.release_id === releaseId && Date.parse(report.received_at) >= sentAt(member);
        return member.device ? [[member.device.id, isOfThisOffer ? report : null]] : [];
      })),
    },
    rollout: { releaseId: rollout?.release_id ?? null, version: rollout?.version ?? null },
  };
}

/** What the update group offers this device, or null when it is outside the group, has its own version, or the group has none. */
export function groupOfferOf(device: FleetDevice, { group }: FleetTargets): GroupOffer | null {
  if (device.device_target || device.ring !== "pilot" || !group.version) return null;
  return { version: group.version, isPaused: group.isPaused, report: group.members[device.id] ?? null };
}

type Applied = { releaseId: string | null; version: string; report: Report; offer: GroupOffer | null };

/** The version a device is offered, from the first of the three it belongs to. It never falls through (ADR 0145 decision 3). */
function appliedTo(device: FleetDevice, targets: FleetTargets): Applied | null {
  const own = device.device_target;
  if (own) return own.release_status === "revoked" ? null : { releaseId: own.release_id, version: own.version, report: own.report, offer: null };
  if (device.ring === "pilot") {
    const offer = groupOfferOf(device, targets);
    return offer && { releaseId: targets.group.releaseId, version: offer.version, report: offer.report, offer };
  }
  // A device still waiting for a rollout slot has no outcome yet, so nothing was sent to it.
  const { rollout } = targets;
  if (!device.production_outcome || !rollout.version) return null;
  return { releaseId: rollout.releaseId, version: rollout.version, report: device.target_report, offer: null };
}

export type Sent = { version: string; releaseId: string | null; update: DeviceUpdate; isFollowingGroup: boolean };
export type DeviceState =
  | { bucket: "blocked"; reason: BlockReason }
  | { bucket: "sent"; sent: Sent }
  | { bucket: "current" }
  | { bucket: "ready"; sent: Sent | null };
export type Bucket = DeviceState["bucket"];

const CONFIRMED_MS = 48 * 60 * 60 * 1000;

/** First match wins. A device busy with an older version is ready, so a fix can follow a bad release at once. */
export function deviceState(device: FleetDevice, chosen: string, targets: FleetTargets, now: number): DeviceState {
  const reason = blockReason(device);
  if (reason) return { bucket: "blocked", reason };
  const running = runningVersion(device) ?? "0";
  const applied = appliedTo(device, targets);
  const update = applied && updateOf(device, applied.offer);
  const isPending = !!applied && compareVersions(applied.version, running) > 0;
  const sent = applied && update ? { version: applied.version, releaseId: applied.releaseId, update, isFollowingGroup: applied.offer !== null } : null;
  if (sent && applied && compareVersions(applied.version, chosen) >= 0) {
    const isJustConfirmed = applied.report?.state === "healthy" && now - Date.parse(applied.report.received_at) < CONFIRMED_MS;
    if (isPending || isJustConfirmed) return { bucket: "sent", sent };
  }
  if (compareVersions(running, chosen) >= 0) return { bucket: "current" };
  return { bucket: "ready", sent: isPending ? sent : null };
}

const TONE_ORDER = { error: 0, warning: 1, neutral: 2, primary: 3, success: 4 } as const;

/** What needs someone first: failed, then stuck, then moving, then done. */
export const bySentOrder = (a: Sent, b: Sent) => TONE_ORDER[a.update.tone] - TONE_ORDER[b.update.tone];
