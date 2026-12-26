// Thai copy and formatters for the Overview (v4, approved 2026-12-23). Only the Overview uses these;
// the rest of Asset Workspace follows once its pages move to Thai.
import type { AssetStatus } from "../../domain/asset-status";
import type { AttentionRow } from "../../domain/overview";

export const TH = {
  title: "ภาพรวม",
  subtitle: "สถานะทรัพย์สิน การรับประกัน และข้อมูลเชิงลึกขององค์กร",
  addAsset: "เพิ่มทรัพย์สิน",
  moreActions: "การดำเนินการเพิ่มเติม",
  viewAll: "ดูทั้งหมด",
  totalAssets: "ทรัพย์สินทั้งหมด",
  assets: "ทรัพย์สิน",
  others: "อื่น ๆ",
  noCategory: "ไม่ระบุหมวดหมู่",
  noLocation: "ไม่ระบุสถานที่",
  byCategory: "ทรัพย์สินตามหมวดหมู่",
  allCategories: "หมวดหมู่ทั้งหมด",
  allLocations: "สถานที่ทั้งหมด",
  byLocation: "ทรัพย์สินตามสถานที่",
  onMap: "ทรัพย์สินบนแผนที่",
  needingAttention: "ทรัพย์สินที่ต้องดำเนินการ",
  recentActivities: "กิจกรรมล่าสุด",
  alerts: "การแจ้งเตือน",
  quickActions: "การดำเนินการด่วน",
  noAssetsTitle: "ยังไม่มีทรัพย์สิน",
  noAssetsBody: "จำนวนจะแสดงที่นี่เมื่อลงทะเบียนทรัพย์สินแล้ว",
  nothingAttentionTitle: "ไม่มีรายการที่ต้องดำเนินการ",
  nothingAttentionBody: "ไม่มีประกันที่หมดหรือจะหมดในช่วง 30 วัน และไม่มีทรัพย์สินที่อยู่ระหว่างซ่อมบำรุง",
  noActivityTitle: "ยังไม่มีกิจกรรม",
  noActivityBody: "การเปลี่ยนแปลงของทรัพย์สินจะแสดงที่นี่",
  noAlerts: "ไม่มีการแจ้งเตือน",
  emptyWorkspaceTitle: "ยังไม่มีทรัพย์สินที่ลงทะเบียน",
  emptyWorkspaceBody: "เริ่มต้นด้วยการเพิ่มทรัพย์สิน หรือนำเข้าจากไฟล์ CSV/Excel เพื่อติดตามสถานะ สถานที่ และการรับประกัน",
  errorTitle: "โหลดภาพรวมทรัพย์สินไม่สำเร็จ",
  errorBody: "เกิดข้อผิดพลาดขณะดึงข้อมูลทรัพย์สินขององค์กร กรุณาลองใหม่อีกครั้ง เมนูและการค้นหายังใช้งานได้ตามปกติ",
  widgetErrorTitle: "โหลดข้อมูลส่วนนี้ไม่สำเร็จ",
  widgetErrorBody: "กรุณาลองใหม่อีกครั้ง",
  retry: "ลองอีกครั้ง",
  colAsset: "ทรัพย์สิน",
  colType: "ประเภท",
  colStatus: "สถานะ",
  colLocation: "สถานที่",
  colDue: "ครบกำหนด",
  tabAll: "ทั้งหมด",
  tabWarranty: "ประกัน",
  tabMaintenance: "ซ่อมบำรุง",
  warrantyExpiring: "ประกันใกล้หมด",
  warrantyExpired: "ประกันหมดอายุ",
  warrantyStatus: "สถานะการรับประกัน",
  warrantyActive: "คุ้มครอง",
  warrantySoon: "ใกล้หมดอายุ (90 วัน)",
  warrantyEnded: "หมดอายุ",
  warrantyNone: "ไม่มีประกัน",
  inMaintenance: "ซ่อมบำรุง",
  since: "ตั้งแต่",
  sinceLastMonth: "เทียบเดือนก่อน",
  unchanged: "ไม่เปลี่ยนแปลง",
  autoRefreshOn: "รีเฟรชอัตโนมัติ: เปิด",
  lastUpdated: "อัปเดตล่าสุด",
  timeZone: "เขตเวลา: Asia/Bangkok (UTC+7)",
} as const;

/** Overrides BreakdownBody's English defaults. */
export const TH_BREAKDOWN = {
  others: TH.others,
  assets: TH.assets,
  emptyTitle: TH.noAssetsTitle,
  emptyBody: TH.noAssetsBody,
};

/** Overrides the map's English defaults. */
export const TH_MAP = {
  asset: "ทรัพย์สิน",
  assets: "ทรัพย์สิน",
  noCoordinatesOne: "สถานที่ไม่มีพิกัด",
  noCoordinatesMany: "สถานที่ไม่มีพิกัด",
  emptyTitle: "ยังไม่มีสถานที่บนแผนที่",
  emptyBody: "เพิ่มพิกัดให้สถานที่เพื่อดูทรัพย์สินบนแผนที่",
  unavailableTitle: "แสดงแผนที่ไม่ได้",
  unavailableBody: "ตั้งค่า NEXT_PUBLIC_MAPBOX_TOKEN เพื่อแสดงแผนที่",
  viewAssets: "ดูทรัพย์สินในสาขานี้",
};

export const TH_ACTIONS = {
  register: "ลงทะเบียนทรัพย์สิน",
  assign: "มอบหมายทรัพย์สิน",
  inventory: "เริ่มตรวจนับ",
  warranty: "เพิ่มข้อมูลประกัน",
  import: "นำเข้าข้อมูล",
} as const;

export const TH_STATUS: Record<AssetStatus, string> = {
  Available: "พร้อมใช้",
  Assigned: "ถูกมอบหมาย",
  "In Maintenance": "ซ่อมบำรุง",
  Retired: "ปลดระวาง",
  Disposed: "จำหน่ายออก",
};

export const TH_REASON: Record<AttentionRow["reason"], string> = {
  "Warranty expiring": TH.warrantyExpiring,
  "Warranty expired": TH.warrantyExpired,
  "In Maintenance": TH.inMaintenance,
};

/** "↑ 12 เทียบเดือนก่อน"; nothing until last month has a snapshot. */
export function deltaText(delta: number | null): string | undefined {
  if (delta === null) return undefined;
  if (delta === 0) return TH.unchanged;
  return `${delta > 0 ? "↑" : "↓"} ${Math.abs(delta).toLocaleString()} ${TH.sinceLastMonth}`;
}

/** Alerts: days until or since a warranty ended, days an asset has been in maintenance (the row's label names which). */
export const thDaysLeft = (n: number) => (n === 0 ? "หมดวันนี้" : `เหลือ ${n} วัน`);
export const thDaysAgo = (n: number) => `หมดมา ${n} วัน`;
export const thDaysInMaintenance = (n: number) => (n === 0 ? "วันนี้" : `${n} วัน`);

const TZ = "Asia/Bangkok";
// th-TH is Buddhist-calendar by default: 30 พ.ค. 2569.
const dateFmt = new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
const dayFmt = new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", timeZone: TZ });
const timeFmt = new Intl.DateTimeFormat("th-TH", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: TZ });
const clockFmt = new Intl.DateTimeFormat("th-TH", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone: TZ });
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: TZ });

export const thDate = (iso: string) => dateFmt.format(new Date(iso));
/** "19:15:00" */
export const thTime = (iso: string) => clockFmt.format(new Date(iso));

/** "วันนี้ 10:28" for today, otherwise "22 ธ.ค. 10:28". */
export function thDateTime(iso: string, now = new Date()): string {
  const at = new Date(iso);
  const day = dayKey.format(at) === dayKey.format(now) ? "วันนี้" : dayFmt.format(at);
  return `${day} ${timeFmt.format(at)}`;
}
