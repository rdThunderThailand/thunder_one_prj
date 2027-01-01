// Thai text and formats of the Assignment History page.
import type { StatusTone } from "../../domain/status-tone.ts";
import type { AssignmentHistoryEvent } from "../../services/asset-assignments-contract.ts";
import type { AssetFilterOptions } from "../../services/assets-list-types.ts";
import { thDate } from "../overview/overview-th.ts";

type Action = AssignmentHistoryEvent["action"];

export const TH_HISTORY = {
  title: "ประวัติการมอบหมาย",
  back: "ทรัพย์สิน",
  filters: "ตัวกรองประวัติการมอบหมาย",
  searchLabel: "ค้นหาประวัติด้วยทรัพย์สิน รหัส หรือผู้ถือครอง",
  searchPlaceholder: "ค้นหาทรัพย์สิน รหัส หรือผู้ถือครอง…",
  dateRange: "ช่วงวันที่",
  from: "ตั้งแต่วันที่",
  to: "ถึงวันที่",
  dateHint: "ใช้ปี ค.ศ. เช่น 25/12/2026",
  dateIncomplete: "กรอกวันที่เป็น วว/ดด/ปปปป (ค.ศ.)",
  dateReversed: "ต้องไม่ก่อนวันที่เริ่มต้น",
  clearDates: "ล้างวันที่",
  apply: "ใช้",
  eventType: "ประเภทรายการ",
  custodian: "ผู้ถือครอง",
  custodianSelected: "ตัวเลือกปัจจุบัน",
  all: "ทั้งหมด",
  clear: "ล้างตัวกรอง",
  caption: "ประวัติการมอบหมาย เรียงจากล่าสุด",
  loading: "กำลังโหลดประวัติการมอบหมาย…",
  updating: "กำลังอัปเดต แสดงผลลัพธ์เดิมจนกว่าจะเสร็จ",
  pagination: "เปลี่ยนหน้าประวัติการมอบหมาย",
  system: "ระบบ",
  unnamed: "ไม่มีชื่อ",
  signInTitle: "เข้าสู่ระบบเพื่อดูประวัติการมอบหมาย",
  invalidTitle: "ตัวกรองไม่ถูกต้อง",
  failedTitle: "โหลดประวัติการมอบหมายไม่สำเร็จ",
  emptyPageTitle: "ไม่มีประวัติในหน้านี้",
  noMatchTitle: "ไม่พบประวัติที่ตรงกับตัวกรอง",
  noMatchBody: "ลองค้นหาด้วยคำอื่น หรือล้างตัวกรอง",
  emptyTitle: "ยังไม่มีประวัติการมอบหมาย",
  emptyBody: "รายการจะแสดงที่นี่เมื่อมีการมอบหมาย โอนย้าย หรือคืนทรัพย์สิน",
} as const;

export const TH_EVENT: Record<Action, string> = { Assign: "มอบหมาย", Transfer: "โอนย้าย", Return: "คืน" };

// The approved design's colours. The older English history tab shows transfers in purple.
export const EVENT_TONE: Record<Action, StatusTone> = { Assign: "blue", Transfer: "yellow", Return: "zinc" };

const day = new Intl.DateTimeFormat("th-TH", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Bangkok" });
const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Bangkok" });

/** "02 ต.ค. 2569 10:20" */
export function thEventTime(iso: string): string {
  const at = new Date(iso);
  return `${day.format(at)} ${time.format(at)}`;
}

/** The date filter's value, from the calendar days in the URL. A hand-typed URL can hold something else. */
export function thRange(from: string, to: string): string {
  const show = (value: string) => Number.isFinite(Date.parse(value)) ? thDate(value) : value;
  if (from && to) return from === to ? show(from) : `${show(from)} – ${show(to)}`;
  if (from) return `ตั้งแต่ ${show(from)}`;
  return to ? `ถึง ${show(to)}` : TH_HISTORY.all;
}

const CUSTODIAN_TYPE = { person: "บุคคล", org_unit: "หน่วยงาน" } as const;

/**
 * Value and options of the custodian filter. The names list has current holders only, so the name of someone who has
 * returned everything comes from the events on the page, where every filtered event has them on one side.
 */
export function thCustodianFilter(type: string | undefined, id: string | undefined,
  holders: AssetFilterOptions["custodyTargets"], events: Pick<AssignmentHistoryEvent, "from" | "to">[]) {
  const value = type || id ? `${type ?? ""}:${id ?? ""}` : "";
  const chosen = (name: string | null) => `${TH_HISTORY.custodian}: ${name || TH_HISTORY.unnamed}`;
  const known = events.flatMap((event) => [event.from, event.to]).find((holder) => holder && `${holder.type}:${holder.id}` === value);
  const typeOnly = !id && (type === "person" || type === "org_unit") ? CUSTODIAN_TYPE[type] : null;
  return {
    value,
    currentLabel: chosen(known ? known.name : typeOnly ?? TH_HISTORY.custodianSelected),
    options: holders.map((holder) => {
      const option = `${holder.type}:${holder.id}`;
      // The closed dropdown shows the chosen option, so that one names the filter, as the design does.
      return { value: option, label: option === value ? chosen(holder.name) : `${holder.name || TH_HISTORY.unnamed} (${CUSTODIAN_TYPE[holder.type]})` };
    }),
  };
}

/** The HTTP status behind a failed read, which is what the shared Thai error text is keyed by. */
export function historyErrorStatus(code: string): number {
  return { VALIDATION: 400, UNAUTHENTICATED: 401, PERMISSION_DENIED: 403 }[code] ?? 500;
}
