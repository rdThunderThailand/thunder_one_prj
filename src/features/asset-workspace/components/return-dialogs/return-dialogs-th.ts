// Thai text of the return dialogs. The design's words are copied as drawn; words for states it does not draw follow them.
import type { BlockedAsset } from "../../domain/assign-many";
import { RETURN_MAX_PHOTOS } from "../../domain/asset-return-request";
import type { AssetListRow } from "../../services/assets-list-types";
import { TH_CONDITION, TH } from "../assets-list/assets-th";

const number = new Intl.NumberFormat("en-GB");
export const items = (count: number) => `${number.format(count)} รายการ`;
const conditionName = (value: string | null) => (value && Object.hasOwn(TH_CONDITION, value) ? TH_CONDITION[value as keyof typeof TH_CONDITION] : null);

/** "พิมพ์ชนก ส. (บุคคล)": each holder once, in the order of the rows. */
export function holders(rows: readonly Pick<AssetListRow, "custody">[]) {
  const names = rows.map(({ custody }) => custody
    ? `${custody.name || TH.unnamedCustodian} (${custody.type === "person" ? "บุคคล" : "หน่วยงาน"})` : "—");
  return [...new Set(names)].join(", ");
}

export const TH_RETURN = {
  waiting: "รอรับคืน",
  waitingHolder: "รอผู้ถือครองยืนยันส่งคืน",
  close: "ปิด",
  cancel: "ยกเลิก",
  selected: (count: number) => `ทรัพย์สินที่เลือก (${items(count)})`,
  holder: "ผู้ถือครองปัจจุบัน",
  addPhoto: "เพิ่มรูป",
  photo: (name: string) => `รูป ${name}`,
  removePhoto: (name: string) => `ลบรูป ${name}`,
  retryPhoto: (name: string) => `อัปโหลดรูป ${name} อีกครั้ง`,
  photoUploading: "กำลังอัปโหลดรูป…",
  photoFailed: "อัปโหลดรูปไม่สำเร็จ ลองอีกครั้งหรือลบรูปออก",
  photoLimit: `แนบได้ไม่เกิน ${RETURN_MAX_PHOTOS} รูปต่อรายการ`,
  photoInvalid: (name: string) => `${name}: ใช้ได้เฉพาะไฟล์ JPEG หรือ PNG ขนาดไม่เกิน 10 MB`,
  request: {
    title: "แจ้งคืนทรัพย์สิน",
    subtitle: (count: number) => `ตรวจสอบรายการที่ต้องการแจ้งคืน ${items(count)}`,
    condition: "สภาพเบื้องต้นและรูป (ไม่บังคับ)",
    hint: "ผู้ดูแลทรัพย์สินจะตรวจรับและบันทึกสภาพเมื่อรับคืน เมื่อส่งคำขอแล้ว รายการจะมีเครื่องหมาย «รอรับคืน» และยังเป็น ถูกมอบหมาย จนกว่าจะรับคืนเสร็จ",
    confirm: "ส่งคำขอคืน",
    sending: "กำลังส่งคำขอ…",
    done: "ส่งคำขอคืนแล้ว",
    doneBody: (count: number) => `ส่งคำขอคืน ${items(count)}แล้ว · รอผู้ดูแลทรัพย์สินรับคืน`,
  },
  cancelRequest: {
    action: "ยกเลิกคำขอคืน",
    title: "ยกเลิกคำขอคืน",
    subtitle: "ตรวจสอบรายการที่ต้องการยกเลิกคำขอ",
    hint: "รายการจะไม่เป็น «รอรับคืน» อีก และคุณยังเป็นผู้ถือครองเหมือนเดิม",
    back: "กลับ",
    confirm: "ยืนยันยกเลิกคำขอ",
    sending: "กำลังยกเลิกคำขอ…",
    done: "ยกเลิกคำขอคืนแล้ว",
    doneBody: (name: string) => `${name} ยังอยู่ในความรับผิดชอบของคุณ`,
  },
  receive: {
    action: "รับคืน",
    details: { title: "รับคืนและตรวจสภาพ", subtitle: "ติ๊กรายการที่ได้รับคืนจริง และระบุสภาพเมื่อรับคืนของแต่ละรายการ" },
    review: { title: "ตรวจทานและยืนยันการคืน", subtitle: "ตรวจสอบข้อมูลก่อนยืนยัน" },
    progress: "ขั้นตอนการรับคืน",
    steps: ["รับคืนและตรวจสภาพ", "ตรวจทานและยืนยัน"],
    tick: (name: string) => `ได้รับคืน ${name}`,
    sender: (condition: string | null, photos: number) =>
      `จากผู้ส่งคืน: ${[conditionName(condition) ?? "ไม่ได้ระบุสภาพ", ...(photos ? [`${photos} รูป`] : [])].join(" · ")}`,
    senderPhoto: (index: number) => `รูปจากผู้ส่งคืน ${index}`,
    senderPhotosFailed: "โหลดรูปจากผู้ส่งคืนไม่สำเร็จ",
    condition: "สภาพเมื่อรับคืน",
    photos: "รูปตอนรับคืน",
    note: "หมายเหตุ",
    notePlaceholder: "อธิบายความเสียหายที่พบ",
    required: "จำเป็น",
    hint: "รายการที่ไม่ติ๊กจะยังเป็น «รอรับคืน» · สภาพ ดี หรือ พอใช้ → สถานะเปลี่ยนเป็น พร้อมใช้ · สภาพ ชำรุด หรือ ใช้งานไม่ได้ → ซ่อมบำรุง",
    missing: {
      none: "ติ๊กรายการที่ได้รับคืนอย่างน้อย 1 รายการ",
      condition: "ระบุสภาพเมื่อรับคืนให้ครบทุกรายการที่ติ๊ก",
      photo: "รายการที่ชำรุดหรือใช้งานไม่ได้ต้องมีรูปตอนรับคืน",
      note: "รายการที่ชำรุดหรือใช้งานไม่ได้ต้องมีหมายเหตุ",
      uploading: "รออัปโหลดรูปให้เสร็จก่อน",
      failed: "มีรูปที่อัปโหลดไม่สำเร็จ ลองอีกครั้งหรือลบรูปออก",
    },
    next: "ถัดไป: ตรวจทาน",
    back: "ย้อนกลับ",
    confirm: "ยืนยันการคืน",
    sending: "กำลังรับคืน…",
    summary: {
      title: "สรุปการคืน",
      assets: "ทรัพย์สิน",
      assetsValue: (count: number) => `${items(count)}ที่เลือก`,
      holder: "ผู้ถือครอง",
      holderValue: (names: string) => `${names} → ยังไม่มอบหมาย`,
      status: "สถานะหลังคืน",
      photos: "รูปประกอบ",
      photosValue: (sent: number, received: number) => `จากผู้ส่งคืน ${sent} รูป · ตอนรับคืน ${received} รูป`,
      note: "หมายเหตุ",
    },
    outcome: (names: string) => `เมื่อยืนยัน ระบบจะปิดการถือครองของ ${names} และเก็บประวัติการมอบหมายไว้ `
      + "สถานะของแต่ละรายการเปลี่ยนตามสภาพเมื่อรับคืน และระบบจะไม่สร้างคำขอซ่อมโดยอัตโนมัติ",
    done: "คืนแล้ว",
    doneBody: (count: number) => `รับคืน ${items(count)}แล้ว · สถานะเปลี่ยนตามสภาพเมื่อรับคืน`,
  },
} as const;

type Action = "request" | "cancel" | "receive" | "recall" | "cancelRecall" | "confirm" | "decline";
const NOUN: Record<Action, string> = {
  request: "ส่งคำขอคืน", cancel: "ยกเลิกคำขอคืน", receive: "รับคืน",
  recall: "เรียกคืน", cancelRecall: "ยกเลิกการเรียกคืน", confirm: "ยืนยันส่งคืน", decline: "ปฏิเสธคำขอคืน",
};

/** Which assets were refused, and that nothing was saved. */
export function returnBlockedText(action: Action, blocked: readonly BlockedAsset[], rows: readonly Pick<AssetListRow, "id" | "name" | "asset_code">[]) {
  const refused = rows.filter((row) => blocked.some((item) => item.assetId === row.id));
  const subject = refused.length === 1 ? `${refused[0].asset_code} ${refused[0].name}`
    : `${refused.slice(0, 3).map((row) => row.asset_code).join(", ")}${refused.length > 3 ? ` และอีก ${items(refused.length - 3)}` : ""}`;
  return `${subject} มีข้อมูลเปลี่ยนไปก่อนยืนยัน จึง${NOUN[action]}ไม่ได้ ระบบไม่บันทึกรายการใดในครั้งนี้ `
    + "กรุณาปิดหน้าต่างนี้แล้วเลือกจากรายการล่าสุดอีกครั้ง";
}

export function returnFailureText(action: Action, code: string, uncertain: boolean) {
  if (uncertain) return `อาจ${NOUN[action]}ไปแล้ว แต่ระบบไม่ได้รับคำตอบ กรุณาปิดหน้าต่างนี้แล้วตรวจสอบรายการก่อนลองอีกครั้ง`;
  if (code === "UNAUTHENTICATED") return "เซสชันหมดอายุ ระบบไม่บันทึกรายการใด กรุณาเข้าสู่ระบบอีกครั้ง";
  if (code === "PERMISSION_DENIED") return `คุณไม่มีสิทธิ์${NOUN[action]} ระบบไม่บันทึกรายการใด`;
  return `${NOUN[action]}ไม่สำเร็จ ระบบไม่บันทึกรายการใด กรุณาลองอีกครั้ง`;
}
