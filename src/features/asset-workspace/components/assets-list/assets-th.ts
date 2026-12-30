// Thai text of the Assets page. Parts shared with English pages take it through props and default to English.
import type { AssetCondition } from "../../domain/asset-condition";
import type { FolderTab } from "../../domain/asset-folders";
import { WARRANTY_TONE, type StatusTone } from "../../domain/status-tone";
import type { AssetListRow } from "../../services/assets-list-types";
import { TH_STATUS, thDaysLeft } from "../overview/overview-th";
import type { AssetsFiltersText } from "./AssetsFilterSelect";
import type { AssetsPaginationText } from "./AssetsPagination";
import type { AssetsRowMenuText } from "./AssetsRowMenu";

const number = new Intl.NumberFormat("en-GB");

export const TH = {
  folders: "โฟลเดอร์ทรัพย์สิน",
  folderTabs: {
    categories: "หมวดหมู่",
    locations: "สถานที่",
    custodians: "ผู้ถือครอง",
  } satisfies Record<FolderTab, string>,
  allAssets: "ทรัพย์สินทั้งหมด",
  allAssigned: "ถูกมอบหมายทั้งหมด",
  orgUnits: "หน่วยงาน",
  people: "บุคคล",
  noFolders: {
    categories: "ยังไม่มีหมวดหมู่ที่มีทรัพย์สิน",
    locations: "ยังไม่มีสถานที่ที่มีทรัพย์สิน",
    custodians: "ยังไม่มีผู้ถือครองทรัพย์สิน",
  } satisfies Record<FolderTab, string>,
  foldersLoading: "กำลังโหลดโฟลเดอร์…",
  foldersFailed: "โหลดจำนวนในโฟลเดอร์ไม่สำเร็จ",
  foldersFailedHint: "รายการทรัพย์สินและตัวกรองยังใช้งานได้ตามปกติ",
  selectedFolder: "โฟลเดอร์ที่เลือก",
  items: (count: number) => `${number.format(count)} รายการ`,
  retry: "ลองอีกครั้ง",
  retrying: "กำลังลองใหม่…",
  title: "ทรัพย์สิน",
  subtitle: "ดูและจัดการทรัพย์สินทั้งหมดขององค์กร",
  scan: "สแกน QR",
  register: "ลงทะเบียนทรัพย์สิน",
  registerMethod: "เลือกวิธีลงทะเบียน",
  registerSingle: "ทรัพย์สินรายการเดียว",
  registerSingleHint: "ลงทะเบียนทรัพย์สินทีละขั้นตอน",
  registerBulk: "หลายรายการ",
  registerBulkHint: "ลงทะเบียนหลายรายการด้วยการนำเข้าไฟล์หรือเทมเพลต",
  assignmentHistory: "ประวัติการมอบหมาย",
  more: "เพิ่มเติม",
  exportAssets: "ส่งออกทรัพย์สิน",
  exportAssetsHint: "ส่งออกทรัพย์สินตามตัวกรองปัจจุบันเป็น CSV",
  template: "ดาวน์โหลดเทมเพลตนำเข้า",
  templatePending: "กำลังเตรียมเทมเพลต…",
  templateHint: "ไฟล์ Excel สำหรับลงทะเบียนหลายรายการ",
  labels: "พิมพ์ / ดาวน์โหลดป้ายทรัพย์สิน",
  labelsHint: "เลือกทรัพย์สินเพื่อสร้างป้าย",
  importHistory: "ประวัติการนำเข้า",
  importHistoryHint: "ดูรายการนำเข้าทั้งหมด",
  exportFailed: "เตรียมการส่งออกไม่สำเร็จ กรุณารีเฟรชรายการแล้วลองอีกครั้ง",
  totals: "จำนวนทรัพย์สินขององค์กร",
  totalsLoading: "กำลังโหลดจำนวนทรัพย์สิน…",
  warrantyLoading: "กำลังโหลดสถานะการรับประกัน…",
  totalsFailed: "โหลดจำนวนทรัพย์สินไม่สำเร็จ",
  unmapped: (count: number) => `มี ${number.format(count)} รายการที่ไม่ทราบสถานะ จึงไม่นับรวมในทรัพย์สินทั้งหมดและจำนวนตามสถานะ`,
  filtersFailed: "โหลดตัวเลือกตัวกรองไม่สำเร็จ",
  importId: "รหัสการนำเข้า",
  importLoading: "กำลังโหลดรายละเอียดการนำเข้า…",
  importRetry: "โหลดรายละเอียดการนำเข้าอีกครั้ง",
  view: "มุมมอง",
  views: { cards: "มุมมองการ์ด", list: "มุมมองรายการ" },
  sort: "ลำดับทรัพย์สิน",
  sorts: { created_at: "เรียงตาม: ลงทะเบียนล่าสุด", status_since: "เรียงตาม: อยู่ในสถานะนานสุด" },
  listLabel: "ทรัพย์สินขององค์กร",
  results: "รายการทรัพย์สิน",
  loading: "กำลังโหลดทรัพย์สิน…",
  updating: "กำลังอัปเดต แสดงผลลัพธ์เดิมจนกว่าจะเสร็จ",
  updateFailed: "อัปเดตรายการไม่สำเร็จ กำลังแสดงผลลัพธ์เดิม",
  loadFailed: "โหลดทรัพย์สินไม่สำเร็จ",
  unavailable: "ยังแสดงรายการทรัพย์สินไม่ได้ กรุณาลองอีกครั้งด้านบน",
  denied: "คุณไม่มีสิทธิ์เข้าถึง",
  signInTitle: "เข้าสู่ระบบเพื่อดูทรัพย์สิน",
  signIn: "เข้าสู่ระบบ",
  emptyPageTitle: "ไม่มีทรัพย์สินในหน้านี้",
  emptyPageBody: "ผลลัพธ์อาจเปลี่ยนไป กรุณากลับไปหน้าแรก",
  firstPage: "ไปหน้าแรก",
  emptyTitle: "ไม่พบทรัพย์สิน",
  emptyFiltered: "ไม่มีทรัพย์สินที่ตรงกับมุมมองนี้ ลองปรับตัวกรอง",
  emptyAll: "องค์กรนี้ยังไม่มีทรัพย์สินที่คุณเข้าถึงได้",
  asset: "ทรัพย์สิน",
  location: "สถานที่",
  custodian: "ผู้ถือครอง",
  status: "สถานะ",
  condition: "สภาพ",
  warranty: "การรับประกัน",
  manage: "จัดการ",
  noWarranty: "ไม่มีประกัน",
  unnamed: "ทรัพย์สินไม่มีชื่อ",
  unnamedCustodian: "ผู้ถือครองไม่มีชื่อ",
  unassigned: "ยังไม่มอบหมาย",
  select: (name: string) => `เลือก ${name}`,
  selectPage: "เลือกทรัพย์สินทั้งหมดในหน้านี้",
  viewAsset: (name: string) => `ดู ${name}`,
  editAsset: (name: string) => `แก้ไข ${name}`,
  selectedActions: "การดำเนินการกับทรัพย์สินที่เลือก",
  selected: (count: number) => `เลือก ${number.format(count)} รายการ`,
  clearSelection: "ล้างการเลือก",
  moreSelected: "การดำเนินการเพิ่มเติมกับทรัพย์สินที่เลือก",
  labelsSelected: "พิมพ์ / ดาวน์โหลดป้าย",
  exportSelected: "ส่งออกรายการที่เลือก",
  updateStatus: "อัปเดตสถานะ",
  recallNotAssigned: "เรียกคืนได้เฉพาะทรัพย์สินที่ถูกมอบหมาย",
  recallDepartments: "ทรัพย์สินของหน่วยงานเรียกคืนไม่ได้ ใช้ «คืนโดยตรง» ในเมนูของรายการ",
  recallWaiting: "รอผู้ถือครองยืนยันส่งคืน หรือยกเลิกการเรียกคืนก่อน",
  /** While a request waits, the receipt is the only way to return or change the asset. */
  returnWaiting: "มีคำขอคืนรออยู่ ใช้ «รับคืน»",
  returnMixed: "เลือกเฉพาะรายการที่มีสถานะการคืนเดียวกัน",
  returnTooMany: "ทำได้ครั้งละไม่เกิน 50 รายการ",
  transferWaiting: "มีคำขอโอนย้ายที่รออนุมัติ",
  transferMixed: "เลือกเฉพาะรายการในคำขอโอนย้ายเดียวกัน",
  addToInventory: "เพิ่มเข้าตรวจนับ",
  addToFolder: "เพิ่มเข้าโฟลเดอร์",
  notAvailableYet: "ยังไม่เปิดให้ใช้งาน",
  notForThisAsset: "ใช้คำสั่งนี้กับทรัพย์สินรายการนี้ไม่ได้ในตอนนี้",
  singleOnly: "เลือกทรัพย์สินเพียงรายการเดียวเพื่อใช้คำสั่งนี้",
} as const;

export const TH_CONDITION: Record<AssetCondition, string> = {
  Good: "ดี",
  Fair: "พอใช้",
  Damaged: "ชำรุด",
  Unusable: "ใช้งานไม่ได้",
};

export const TH_FILTERS: AssetsFiltersText = {
  section: "ตัวกรองทรัพย์สิน",
  searchLabel: "ค้นหาทรัพย์สินด้วยชื่อ รหัส หรือหมายเลขซีเรียล",
  searchPlaceholder: "ค้นหาชื่อ รหัส ซีเรียล…",
  category: TH.folderTabs.categories,
  allCategories: "ทุกหมวดหมู่",
  location: TH.location,
  allLocations: "ทุกสถานที่",
  status: TH.status,
  allStatuses: "ทุกสถานะ",
  custodian: TH.custodian,
  allCustodians: "ทั้งหมด",
  condition: TH.condition,
  allConditions: "ทุกสภาพ",
  returning: "การคืน",
  allReturning: "ทั้งหมด",
  waiting: "รอรับคืน",
  waitingHolder: "รอผู้ถือครองยืนยันส่งคืน",
  more: "ตัวกรอง",
  clear: "ล้างตัวกรอง",
  current: "ตัวเลือกปัจจุบัน",
  unnamed: (id) => `ไม่มีชื่อ (${id})`,
  withChildren: (name) => `${name} และหมวดหมู่ย่อย`,
  person: "บุคคล",
  orgUnit: "หน่วยงาน",
  values: { ...TH_STATUS, ...TH_CONDITION },
};

export const TH_PAGINATION: AssetsPaginationText = {
  range: (start, end, total) => `แสดง ${number.format(start)} ถึง ${number.format(end)} จาก ${number.format(total)} รายการ`,
  pageSize: "จำนวนรายการต่อหน้า",
  perPage: "รายการต่อหน้า",
  nav: "เปลี่ยนหน้าทรัพย์สิน",
  topNav: "เปลี่ยนหน้าทรัพย์สิน (ด้านบน)",
  page: (page) => `หน้า ${page}`,
  previous: "ก่อนหน้า",
  next: "ถัดไป",
};

export const TH_ROW_MENU: AssetsRowMenuText = {
  menu: (name) => `การดำเนินการของ ${name}`,
  title: "การดำเนินการ",
  unnamed: TH.unnamed,
  view: "ดูรายละเอียด",
  edit: "แก้ไข",
  actions: {
    assign: "มอบหมาย",
    transfer: "โอนย้าย",
    "review-transfer": "ตรวจสอบคำขอ",
    return: "คืนโดยตรง",
    receive: "รับคืน",
    recall: "เรียกคืน",
    "cancel-recall": "ยกเลิกการเรียกคืน",
    "move-location": "ย้ายสถานที่",
    "change-status": "เปลี่ยนสถานะ / สภาพ",
    retire: "ปลดระวาง",
    dispose: "จำหน่ายออก",
  },
  // Keyed by the reasons of lifecycleMenu(); a new one shows in English until it is added here.
  reasons: {
    "Receive the return first": "ต้องรับคืนก่อน",
    "Waiting for the holder": "รอผู้ถือครองยืนยัน",
    "Disposed assets can't change": "จำหน่ายออกแล้ว เปลี่ยนไม่ได้",
    "Already retired": "ปลดระวางแล้ว",
    "Not available": "ใช้ไม่ได้",
    "Return asset first": "ต้องรับคืนก่อน",
    "Change status to Available first": "ต้องเปลี่ยนเป็นพร้อมใช้ก่อน",
    "Already disposed": "จำหน่ายออกแล้ว",
    "Only available when Retired": "ใช้ได้เมื่อปลดระวางแล้ว",
  },
};

export const TH_RETRY = { retry: TH.retry, retrying: TH.retrying };

/** Core's and the browser's own messages are English, so the page words them by status. */
export function thError(status: number): string {
  if (status === 400) return "ตัวกรองไม่ถูกต้อง กรุณาล้างตัวกรองแล้วลองอีกครั้ง";
  if (status === 401) return "เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง";
  if (status === 403) return "บทบาทของคุณไม่มีสิทธิ์ดูข้อมูลนี้ ติดต่อผู้ดูแลระบบทรัพย์สินหากต้องการใช้งาน";
  return "ระบบทรัพย์สินไม่ตอบสนองตามปกติ กรุณาลองอีกครั้ง";
}

/** Retired and disposed assets take no custodian, so "not assigned yet" would mislead. */
export function thCustodian(row: Pick<AssetListRow, "custody" | "status">): string {
  if (row.custody) return row.custody.name || TH.unnamedCustodian;
  return row.status === "Retired" || row.status === "Disposed" ? "—" : TH.unassigned;
}

export const TH_WARRANTY = { Active: "คุ้มครอง", "Expiring Soon": "ใกล้หมดอายุ", Expired: "หมดอายุ" } as const;
const endDay = new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", year: "2-digit", timeZone: "UTC" });
const bangkokDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" });
const utcDay = (day: string) => Date.parse(`${day.slice(0, 10)}T00:00:00Z`);

/** `null`: no warranty. `detail`: "หมด 11 ก.พ. 70", or the days left when it ends soon. */
export function thWarranty(warranty: AssetListRow["current_warranty"], now = new Date()): { label: string; tone: StatusTone; detail: string | null } | null {
  if (!warranty || !Object.hasOwn(TH_WARRANTY, warranty.status)) return null;
  const status = warranty.status as keyof typeof TH_WARRANTY;
  const end = warranty.endDate ? utcDay(warranty.endDate) : NaN;
  const detail = !Number.isFinite(end) ? null
    : status === "Expiring Soon" ? thDaysLeft(Math.round((end - utcDay(bangkokDay.format(now))) / 86_400_000))
      : `หมด ${endDay.format(end)}`;
  return { label: TH_WARRANTY[status], tone: WARRANTY_TONE[status], detail };
}
