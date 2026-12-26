import type { FleetDevice } from "./device-state.ts";
import { STAGES, type DeviceProgress } from "./rollout-device-status.ts";

// ADR 0142: what the All devices page says about one device's own version, its update and what each version supports. Thai first.

export type ReleaseOption = { id: string; version: string };

/** Compares dotted versions number by number, missing parts as 0. NaN when either is not a plain version. */
export function compareVersions(a: string, b: string): number {
  const [x, y] = [a, b].map((value) => value.split(".").map((part) => (/^\d+$/.test(part) ? Number(part) : NaN)));
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const diff = (x[i] ?? 0) - (y[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/** The higher of the last update check and the device record: a heartbeat can be days ahead of the check (ADR 0145). */
export function runningVersion(device: FleetDevice): string | null {
  const checked = device.last_check?.app_version ?? null;
  const recorded = device.app_version;
  if (!checked || !recorded) return checked ?? recorded;
  return compareVersions(recorded, checked) > 0 ? recorded : checked;
}

/** What the update group offers one of its members. `report` belongs to this offer, never to an older one. */
export type GroupOffer = { version: string; isPaused: boolean; report: NonNullable<FleetDevice["device_target"]>["report"] };

export type DeviceUpdate = DeviceProgress & { title: string; detail: string; reportedAt: string | null; canRetry: boolean };

const WAITING = ["รอรอบเช็คอัปเดต", "เครื่องจะรับเวอร์ชันใหม่เมื่อเช็คอัปเดตครั้งถัดไป"];
const STAGE_TEXT: Record<(typeof STAGES)[number], [string, string]> = {
  checking: ["กำลังตรวจสอบ", "เครื่องรับคำสั่งแล้ว กำลังตรวจข้อมูลเวอร์ชัน"],
  downloading: ["กำลังดาวน์โหลด", "จอยังเล่นตามปกติระหว่างดาวน์โหลด"],
  verified: ["ตรวจไฟล์ผ่านแล้ว", "ไฟล์ครบและพร้อมติดตั้ง"],
  waiting_window: ["รอช่วงเวลาติดตั้ง", "เครื่องจะติดตั้งเมื่อถึงช่วงเวลาที่ตั้งไว้ในเครื่อง"],
  installing: ["กำลังติดตั้ง", "จออาจหยุดเล่นชั่วครู่"],
  started: ["กำลังเปิดใหม่", "รอ Player ยืนยันว่าทำงานปกติ"],
};

/** The update this device is in: the version set on it alone, else its group's offer, else its place in the rollout. Null when there is none. */
export function updateOf(device: FleetDevice, group: GroupOffer | null = null): DeviceUpdate | null {
  const own = device.device_target;
  const target = own ?? group;
  const outcome = target || device.ring ? null : device.production_outcome;
  if (!target && !outcome) return null;
  const total = STAGES.length;
  const report = target ? target.report : device.target_report;
  const base = {
    total,
    title: own ? `เปลี่ยนเวอร์ชันเป็น ${own.version}` : group ? `อัปเดตตามกลุ่มเป็น ${group.version}` : "อัปเดตตามกลุ่ม",
    reportedAt: report?.received_at ?? null,
    canRetry: false,
  };
  const running = runningVersion(device);
  const isDone = target ? report?.state === "healthy" || (!!running && compareVersions(running, target.version) >= 0) : outcome === "healthy";
  if (isDone) return { ...base, step: total, tone: "success", label: "อัปเดตแล้ว", detail: "เครื่องยืนยันว่าใช้เวอร์ชันนี้แล้ว" };
  if (own?.release_status === "revoked" || report?.state === "revoked") {
    return { ...base, step: 0, tone: "error", label: "เวอร์ชันนี้ถูกถอนแล้ว", detail: "เลือกเวอร์ชันอื่น หรือกลับไปใช้ตามกลุ่มอัปเดต" };
  }
  // The Player retries a download by itself, so a download failure is still a download.
  const isDownloadRetry = report?.state === "failed" && report.error_stage === "download";
  const isFailed = target ? report?.state === "rolled_back" || (report?.state === "failed" && !isDownloadRetry) : outcome === "failed";
  if (isFailed) return { ...base, step: total, tone: "error", label: "ล้มเหลว", detail: "ติดตั้งไม่สำเร็จ เครื่องยังใช้เวอร์ชันเดิม", canRetry: !!target };
  if (outcome === "unsupported" || report?.state === "unsupported") {
    return { ...base, step: total, tone: "neutral", label: "เครื่องไม่รองรับ", detail: "เครื่องนี้ติดตั้งเวอร์ชันนี้ไม่ได้" };
  }
  if (outcome === "timed_out") {
    return { ...base, step: total, tone: "warning", label: "ไม่มีรายงานในเวลาที่กำหนด", detail: "ตรวจว่าเครื่องเปิดอยู่และต่ออินเทอร์เน็ต" };
  }
  if (report?.state === "awaiting_user_action") {
    return { ...base, step: 3, tone: "warning", label: "รอคนกดยืนยันที่หน้าจอ", detail: "ต้องมีคนกดยืนยันที่เครื่องก่อนจึงจะติดตั้งต่อ" };
  }
  const stage = STAGES.findIndex((name) => name === (isDownloadRetry ? "downloading" : report?.state));
  const step = stage + 1;
  if (!own && group?.isPaused && stage < 0) {
    return { ...base, step, tone: "neutral", label: "กลุ่มอัปเดตพักอยู่", detail: "เครื่องจะได้รับเวอร์ชันนี้เมื่อกลุ่มอัปเดตทำต่อ" };
  }
  if (device.health === "offline") {
    return { ...base, step, tone: "neutral", label: "เครื่องออฟไลน์", detail: "จะทำต่อเมื่อเครื่องกลับมาออนไลน์" };
  }
  const [label, detail] = stage < 0 ? WAITING : STAGE_TEXT[STAGES[stage]];
  return { ...base, step, tone: "primary", label, detail };
}

/** Still moving, so the page keeps asking for news. */
export const isUpdating = (update: DeviceUpdate | null) => !!update && (update.tone === "primary" || update.label === "รอคนกดยืนยันที่หน้าจอ");

export type VersionChoice = ReleaseOption & { canPick: boolean; tag: string };

/** Admitted releases, newest first. Only a newer version can be set: today's Player refuses a lower one (ADR 0142). */
export function versionChoices(device: FleetDevice, releases: ReleaseOption[]): VersionChoice[] {
  const current = device.last_check?.app_version;
  return [...releases].sort((a, b) => compareVersions(b.version, a.version)).map((release) => {
    const diff = current ? compareVersions(release.version, current) : NaN;
    const tag = diff > 0 ? "อัปเกรด" : diff === 0 ? "ใช้อยู่" : diff < 0 ? "ยังดาวน์เกรดไม่ได้" : "";
    return { ...release, canPick: diff > 0, tag };
  });
}

/** Why no version can be set on this device, or null. Core refuses the same cases. */
export function versionLock(device: FleetDevice): string | null {
  const check = device.last_check;
  if (!check) return "เครื่องนี้ยังไม่เคยเช็คอัปเดต จึงยังตั้งเวอร์ชันไม่ได้";
  if (check.update_track !== "windows-x64" || check.update_install_mode !== "windows_managed") return "เครื่องนี้ติดตั้งอัปเดตเองไม่ได้";
  if (compareVersions(check.app_version, "1.0.5") < 0) return "ต้องติดตั้ง 1.0.5 ที่เครื่องด้วยตัวเองก่อน จึงจะอัปเดตจากที่นี่ได้";
  return null;
}

export type SupportLine = { key: string; label: string; state: "yes" | "no" | "some" };

const FEATURES = [
  // An absent key here blocks nothing, so it counts as "did not say" (same rule as Channel detail).
  { key: "multi_zone_v1", label: "หลาย Zone", isAbsentNo: false },
  { key: "video_wall_v1", label: "Video wall", isAbsentNo: false },
  { key: "web_v1", label: "YouTube live", isAbsentNo: true },
  { key: "canvas_output_v1", label: "ตั้งตำแหน่ง Canvas", isAbsentNo: true },
];

/** What the devices running `version` reported. Empty when none reported: that is "not known", never "cannot". */
export function versionSupport(devices: FleetDevice[], version: string): SupportLine[] {
  const reported = devices.flatMap(({ app_version, player_capabilities: capabilities }) =>
    app_version === version && capabilities && Object.keys(capabilities).length > 0 ? [capabilities] : []);
  if (reported.length === 0) return [];
  return FEATURES.flatMap<SupportLine>(({ key, label, isAbsentNo }) => {
    const said = isAbsentNo ? reported : reported.filter((capabilities) => typeof capabilities[key] === "boolean");
    if (said.length === 0) return [];
    const yes = said.filter((capabilities) => capabilities[key] === true).length;
    if (yes === said.length) return [{ key, label, state: "yes" }];
    if (yes === 0) return [{ key, label, state: "no" }];
    return [{ key, label: `${label} · รองรับ ${yes} จาก ${said.length} เครื่อง`, state: "some" }];
  });
}

/** The answer of revealDeviceToken when every token of the device is revoked. */
export const NO_TOKEN = "เครื่องนี้ไม่มี Token ที่ใช้ได้";

const REASONS: [RegExp, string][] = [
  [/not sent an update check/, "เครื่องนี้ยังไม่เคยเช็คอัปเดต"],
  [/cannot install updates by itself/, "เครื่องนี้ติดตั้งอัปเดตเองไม่ได้"],
  [/newer than/, "เลือกเวอร์ชันที่สูงกว่าเวอร์ชันที่เครื่องใช้อยู่"],
  [/1\.0\.5 by hand/, "ต้องติดตั้ง 1.0.5 ที่เครื่องด้วยตัวเองก่อน"],
  [/release was revoked/, "เวอร์ชันนี้ถูกถอนแล้ว"],
  [/unregistered from its tenant/, "เครื่องนี้ถูกยกเลิกการลงทะเบียนแล้ว จึงออก Token ใหม่ไม่ได้"],
  [/does not serve/, "Thunder One ไม่ได้ดูแล Tenant ของเครื่องนี้ จึงตั้งตำแหน่ง Canvas ไม่ได้"],
  [/no longer exists/, "ไม่พบเครื่องนี้แล้ว รีเฟรชหน้าอีกครั้ง"],
  [/administrator access/, "ต้องเป็นผู้ดูแลระบบระดับ platform"],
  [/Could not connect/, "เชื่อมต่อระบบไม่ได้ ลองอีกครั้ง"],
];

/** The shared actions answer in English; this page is Thai. */
export const thaiError = (error: string) =>
  error === NO_TOKEN ? error : REASONS.find(([pattern]) => pattern.test(error))?.[1] ?? "ทำรายการไม่สำเร็จ ลองอีกครั้ง";

export const HEALTH = {
  online: { variant: "success", label: "ออนไลน์" },
  warning: { variant: "warning", label: "สัญญาณขาดช่วง" },
  offline: { variant: "neutral", label: "ออฟไลน์" },
} as const;
