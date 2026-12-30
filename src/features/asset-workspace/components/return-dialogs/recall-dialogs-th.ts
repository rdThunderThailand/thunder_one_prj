// Thai text of the recall dialogs. The design's words are copied as drawn, with the Asset Admin in place of the Manager.
import type { AssetListRow } from "../../services/assets-list-types";
import { TH } from "../assets-list/assets-th";
import { items } from "./return-dialogs-th";

const NAMES_SHOWN = 3;
/** "สมชาย, สมหญิง": each holder once; a long list ends with how many more. */
export function holderNames(rows: readonly Pick<AssetListRow, "custody">[]) {
  const names = [...new Map(rows.map(({ custody }) => [custody?.id, custody?.name || TH.unnamedCustodian])).values()];
  return names.slice(0, NAMES_SHOWN).join(", ") + (names.length > NAMES_SHOWN ? ` และอีก ${names.length - NAMES_SHOWN} คน` : "");
}

export const TH_RECALL = {
  /** The buttons on the pages, while a recall waits for the reader's answer. */
  open: {
    answer: "ตอบคำขอคืน",
    asked: (count: number) => `ผู้ดูแลทรัพย์สินขอให้คุณส่งคืน ${items(count)}`,
    later: (count: number) => `อีก ${count} คำขอ`,
    check: "ตรวจสอบคำขอ",
  },
  recall: {
    title: "เรียกคืนทรัพย์สิน",
    subtitle: (count: number) => `ตรวจสอบรายการที่ต้องการเรียกคืน ${items(count)}`,
    hint: (names: string) => `ผู้ถือครอง ${names} จะได้รับแจ้งให้ยืนยันการส่งคืน จากนั้นผู้ดูแลทรัพย์สินจะตรวจรับและบันทึกสภาพ ระหว่างนี้รายการยังเป็น ถูกมอบหมาย`,
    back: "ยกเลิก",
    confirm: "ส่งคำขอเรียกคืน",
    sending: "กำลังส่งคำขอ…",
    done: "ส่งคำขอเรียกคืนแล้ว",
    doneBody: (count: number, names: string) => `แจ้งคืน ${items(count)}แล้ว · รอ ${names} ยืนยันส่งคืน`,
  },
  departments: (count: number) => `ของหน่วยงาน ${items(count)} เรียกคืนไม่ได้ ใช้ «คืนโดยตรง» ในเมนูของรายการ`,
  cancel: {
    title: "ยกเลิกการเรียกคืน",
    subtitle: () => "ตรวจสอบรายการที่ต้องการยกเลิกการเรียกคืน",
    hint: () => "ผู้ถือครองไม่ต้องส่งคืนรายการนี้ และยังเป็นผู้ถือครองเหมือนเดิม",
    back: "กลับ",
    confirm: "ยืนยันยกเลิกการเรียกคืน",
    sending: "กำลังยกเลิก…",
    done: "ยกเลิกการเรียกคืนแล้ว",
    doneBody: (count: number, names: string) => `${items(count)} ยังอยู่ในการถือครองของ ${names}`,
  },
  answer: {
    title: "ยืนยันส่งคืนทรัพย์สิน",
    subtitle: (name: string, count: number) => `ผู้ดูแลทรัพย์สิน ${name} ขอให้คุณส่งคืนทรัพย์สิน ${items(count)}`,
    hint: "เมื่อยืนยันแล้ว ให้นำทรัพย์สินส่งผู้ดูแลทรัพย์สินเพื่อตรวจรับ รายการจะเป็น «รอรับคืน» และยังอยู่ในการถือครองของคุณจนกว่าผู้ดูแลทรัพย์สินจะรับคืน",
    confirm: "ยืนยันส่งคืน",
    sending: "กำลังยืนยัน…",
    done: "ยืนยันส่งคืนแล้ว",
    doneBody: (count: number) => `ยืนยันส่งคืน ${items(count)}แล้ว · รอผู้ดูแลทรัพย์สินรับคืน`,
    loading: "กำลังโหลดคำขอ…",
    failed: "โหลดคำขอไม่สำเร็จ กรุณาลองอีกครั้ง",
    retry: "ลองอีกครั้ง",
    gone: "คำขอนี้ได้รับคำตอบหรือถูกยกเลิกแล้ว",
    changed: "รายการในคำขอเปลี่ยนไป กรุณาตรวจสอบแล้วยืนยันอีกครั้ง",
  },
  decline: {
    action: "ปฏิเสธ",
    title: "ปฏิเสธคำขอคืนทรัพย์สิน",
    subtitle: (name: string) => `ระบุเหตุผลที่ปฏิเสธคำขอของ ผู้ดูแลทรัพย์สิน ${name}`,
    reason: "เหตุผลที่ปฏิเสธ",
    hint: "คำขอจะปิดเป็น «ผู้ถือครองปฏิเสธ» และแจ้งผู้ดูแลทรัพย์สิน รายการยังเป็น ถูกมอบหมาย และอยู่ในการถือครองของคุณ",
    back: "ย้อนกลับ",
    confirm: "ยืนยันปฏิเสธ",
    sending: "กำลังปฏิเสธ…",
    done: "ปฏิเสธคำขอคืนแล้ว",
    doneBody: (count: number) => `${items(count)} ยังอยู่ในการถือครองของคุณ`,
  },
} as const;
