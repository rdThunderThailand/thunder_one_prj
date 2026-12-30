// Thai text of the transfer dialogs. The design's words are copied as drawn; words for states it does not draw follow them.
import type { TransferRefusal } from "../../domain/assign-many.ts";
import type { TransferBlock } from "../../domain/asset-transfer-request.ts";
import type { AssignTarget } from "../../domain/assignment-assign.ts";
import type { TreeSelectText } from "../register-asset/RegistrationTreeSelect.tsx";

const number = new Intl.NumberFormat("en-GB");
const items = (count: number) => `${number.format(count)} รายการ`;
const day = new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Bangkok" });
const time = new Intl.DateTimeFormat("th-TH", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Bangkok" });

/** The whole request waits, so the badge is the same for every asset in it. */
export const TRANSFER_WAITING = "รออนุมัติโอนย้าย";
const KEEP_LOCATION = "ใช้สถานที่เดิม";
const UNCHANGED = "(ไม่เปลี่ยน)";
export const UNNAMED_HOLDER = "ผู้ถือครองไม่มีชื่อ";

export const TH_TRANSFER = {
  retry: "ลองอีกครั้ง",
  back: "ย้อนกลับ",
  cancel: "ยกเลิก",
  closeAndRefresh: "ปิดและโหลดรายการใหม่",
  unchanged: UNCHANGED,
  details: {
    title: "โอนย้าย",
    subtitle: (count: number) => `โอนย้ายทรัพย์สินที่เลือก ${items(count)}จากผู้ถือครองปัจจุบันไปยังผู้ถือครองใหม่`,
    target: "โอนย้ายให้",
    holder: (type: string) => `ผู้ถือครองใหม่ (${type})`,
    reason: "เหตุผล / หมายเหตุ (ไม่บังคับ)",
    next: "ถัดไป: ตรวจทาน",
    optionsLoading: "กำลังโหลดรายชื่อผู้ถือครอง…",
    optionsFailed: "โหลดรายชื่อผู้ถือครองไม่สำเร็จ",
  },
  /** `null`: the number is not known. */
  queue: (count: number | null) => (count === null ? "คำขอรออนุมัติ" : `คำขอรออนุมัติ · ${number.format(count)}`),
  progress: "ขั้นตอนการโอนย้าย",
  steps: ["รายละเอียด", "ตรวจทานและยืนยัน"],
  review: {
    title: "ตรวจทานและยืนยันการโอนย้าย",
    subtitle: "ตรวจสอบข้อมูลก่อนยืนยัน",
    summary: "สรุปการโอนย้าย",
    note: (from: string, to: string) => `เมื่อยืนยัน การโอนย้ายมีผลทันที ผู้รับไม่ต้องกดยืนยันรับ ระบบจะปิดการถือครองของ ${from} `
      + `และเริ่มการถือครองของ ${to} พร้อมบันทึกในประวัติการมอบหมาย`,
    confirm: "ยืนยันการโอนย้าย",
    sending: "กำลังโอนย้าย…",
    done: "โอนย้ายทรัพย์สินสำเร็จ",
    doneBody: (count: number, from: string, to: string) => `โอนย้าย ${items(count)}จาก ${from} ให้ ${to} แล้ว · มีผลทันที`,
  },
  label: {
    assets: "ทรัพย์สิน",
    assetsValue: (count: number) => `${items(count)}ที่เลือก`,
    holder: "ผู้ถือครอง",
    currentHolder: "ผู้ถือครองปัจจุบัน",
    proposedHolder: "ผู้ถือครองใหม่ที่เสนอ",
    requester: "ผู้ขอ",
    requesterValue: (name: string) => `${name} · ผู้ถือครอง`,
    status: "สถานะ",
    location: "สถานที่ปลายทาง",
    reason: "เหตุผล / หมายเหตุ",
    requestedAt: "ส่งคำขอเมื่อ",
  },
  request: {
    title: "ตรวจสอบคำขอโอนย้าย",
    subtitle: "ตรวจสอบคำขอก่อนอนุมัติหรือปฏิเสธ",
    summary: "รายละเอียดคำขอ",
    note: "เมื่ออนุมัติ การโอนย้ายมีผลทันที ผู้รับไม่ต้องกดยืนยันรับ ระบบจะเปลี่ยนผู้ถือครองและบันทึกในประวัติ",
    reject: "ปฏิเสธ",
    confirm: "อนุมัติการโอนย้าย",
    sending: "กำลังอนุมัติ…",
    done: "อนุมัติและโอนย้ายทรัพย์สินแล้ว",
    doneBody: (count: number, to: string) => `${items(count)} · ผู้ถือครองเปลี่ยนเป็น ${to} · บันทึกในประวัติแล้ว`,
    loading: "กำลังโหลดคำขอ…",
    failed: "โหลดคำขอไม่สำเร็จ กรุณาลองอีกครั้ง",
    gone: "คำขอนี้ได้รับการอนุมัติ ถูกปฏิเสธ หรือถูกยกเลิกแล้ว",
  },
  reject: {
    title: "ปฏิเสธคำขอโอนย้าย",
    subtitle: (name: string) => `ระบุเหตุผลที่ปฏิเสธคำขอของ ${name} (ผู้ถือครอง)`,
    reason: "เหตุผลที่ปฏิเสธ",
    hint: "เมื่อปฏิเสธ คำขอจะปิดเป็น «ปฏิเสธ» รายการกลับเป็นสถานะปกติและยังอยู่กับผู้ถือครองปัจจุบัน พร้อมแจ้งเหตุผลถึงผู้ขอ",
    confirm: "ยืนยันปฏิเสธ",
    sending: "กำลังปฏิเสธ…",
    done: "ปฏิเสธคำขอโอนย้ายแล้ว",
    doneBody: (count: number, holder: string) => `${items(count)} ยังอยู่ในการถือครองของ ${holder}`,
  },
} as const;

export const TH_TRANSFER_LOCATION = {
  label: "สถานที่ปลายทาง (ไม่บังคับ)",
  keep: KEEP_LOCATION,
  loading: "กำลังโหลดสถานที่…",
  failed: "โหลดรายการสถานที่ไม่สำเร็จ โอนย้ายโดยใช้สถานที่เดิมได้",
  chosen: (name: string) => `สถานที่ที่เลือกไว้: ${name}`,
  tree: {
    placeholder: "เลือกสถานที่ปลายทาง", field: (label, value) => `${label}: ${value || KEEP_LOCATION}`,
    choose: "เลือกสถานที่", search: "ค้นหาสถานที่", all: "สถานที่ทั้งหมด", whole: "เลือกทั้งสถานที่นี้",
    children: "สถานที่ภายใน", childrenOf: (name) => `สถานที่ภายใน ${name}`,
    noMatch: "ไม่พบสถานที่ที่ตรงกัน ลองค้นหาด้วยชื่ออื่น", empty: "ยังไม่มีสถานที่ที่ใช้งานอยู่",
    holdsSelection: "มีสถานที่ที่เลือกอยู่ภายใน", open: (name, count) => `ดูสถานที่ภายใน ${name} ${items(count)}`,
  } satisfies TreeSelectText,
} as const;

/** Why Core refused one asset. Without a reason the data changed after the list was read. */
const REFUSED: Record<TransferRefusal, string> = {
  status: "ไม่ได้อยู่ในสถานะ ถูกมอบหมาย",
  condition: "สภาพชำรุด ใช้งานไม่ได้ หรือยังไม่ระบุสภาพ",
  same_holder: "ผู้ถือครองใหม่ถือครองรายการนี้อยู่แล้ว",
  waiting_transfer: "มีคำขอโอนย้ายที่รออนุมัติ",
  waiting_return: "มีคำขอคืนที่รออยู่",
};
export const refusedText = (reason: TransferRefusal | null | undefined) => (reason ? REFUSED[reason] : "ข้อมูลเปลี่ยนไป");

/** Why the ticked assets cannot be transferred, for the disabled button. */
export const transferBlockText = (block: TransferBlock) =>
  block === "too_many" ? "ทำได้ครั้งละไม่เกิน 50 รายการ" : block === "empty" ? "" : REFUSED[block];

/** "28 ธ.ค. 2569 10:15" */
export const sentAt = (iso: string) => `${day.format(new Date(iso))} ${time.format(new Date(iso))}`;

/** Each place once. Without a new one the assets stay where they are. */
export function locationLine(current: readonly (string | null)[], next: string | null) {
  const places = [...new Set(current.map((name) => name || "ยังไม่ระบุสถานที่"))].join(", ");
  return next ? `${places} → ${next}` : `${places} ${UNCHANGED}`;
}

/** The new holder already holds some of the assets: names them, because Core would refuse the whole transfer. */
export function sameHolderText(target: Pick<AssignTarget, "name">, held: readonly { name: string }[]) {
  if (!held.length) return undefined;
  const more = held.length - 3;
  return `${target.name} ถือครอง ${held.slice(0, 3).map((asset) => asset.name).join(", ")}${more > 0 ? ` และอีก ${items(more)}` : ""} อยู่แล้ว `
    + "กรุณาเลือกผู้ถือครองคนอื่น หรือเอารายการนี้ออกจากการเลือก";
}
