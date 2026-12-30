// Thai text of the holder's transfer requests. The design's words are copied as drawn; words for states it does not draw follow them.
import { sentAt, TRANSFER_WAITING } from "../../components/transfer-dialogs/transfer-dialogs-th.ts";
import type { TransferRequestDetail } from "../../domain/asset-transfer-request.ts";

const number = new Intl.NumberFormat("en-GB");
const items = (count: number) => `${number.format(count)} รายการ`;

export const TH_MY_TRANSFER = {
  action: "ขอโอนย้าย",
  /** Why a row has no usable tick box. */
  waitingRow: "รายการนี้มีคำขอโอนย้ายที่รออนุมัติอยู่แล้ว",
  request: {
    title: "ส่งคำขอโอนย้ายทรัพย์สิน",
    subtitle: "ส่งคำขอให้ Asset Admin อนุมัติ ผู้ถือครองจะเปลี่ยนหลังอนุมัติเท่านั้น",
    reason: "เหตุผล / หมายเหตุ",
    reasonPlaceholder: "เช่น ส่งมอบงานต่อให้ สมชาย ก.",
    confirm: "ส่งคำขอโอนย้าย",
    sending: "กำลังส่งคำขอ…",
    done: "ส่งคำขอโอนย้ายแล้ว รอ Asset Admin อนุมัติ",
    doneBody: (count: number) => `${items(count)} · สถานะ «${TRANSFER_WAITING}» · ผู้ถือครองยังไม่เปลี่ยน`,
  },
  cancel: {
    title: "ยกเลิกคำขอโอนย้าย",
    subtitle: "ยืนยันยกเลิกคำขอโอนย้ายที่รอ Asset Admin อนุมัติ",
    hint: `เมื่อยกเลิก คำขอจะปิดเป็น «ยกเลิก» เครื่องหมาย «${TRANSFER_WAITING}» จะถูกนำออก และรายการกลับเป็นสถานะปกติโดยผู้ถือครองเดิม`,
    back: "กลับ",
    confirm: "ยืนยันยกเลิกคำขอ",
    sending: "กำลังยกเลิกคำขอ…",
    done: "ยกเลิกคำขอโอนย้ายแล้ว",
    doneBody: (count: number, holder: string) => `${items(count)}กลับเป็นสถานะปกติ · ผู้ถือครองยังเป็น ${holder}`,
  },
  card: {
    title: "คำขอของฉัน",
    heading: (count: number, to: string) => `คำขอโอนย้าย ${items(count)} · ถึง ${to}`,
    cancel: "ยกเลิกคำขอ",
    cancelOf: (heading: string) => `ยกเลิก${heading}`,
    failed: "โหลดคำขอของคุณไม่สำเร็จ",
  },
  holder: {
    label: "ผู้ถือครองใหม่",
    placeholder: "เลือกผู้ถือครองใหม่",
    field: (name: string) => `ผู้ถือครองใหม่: ${name || "ยังไม่ได้เลือก"}`,
    search: "ค้นหาชื่อบุคคล",
    loading: "กำลังค้นหาบุคคล…",
    noMatch: "ไม่พบบุคคลที่ตรงกัน ลองค้นหาด้วยคำอื่น",
    nobody: "ไม่มีบุคคลอื่นให้เลือก",
    failed: "ค้นหาบุคคลไม่สำเร็จ",
    more: "ยังมีบุคคลอื่นอีก พิมพ์ชื่อเพิ่มเพื่อค้นหา",
  },
} as const;

const SHOWN = 3;

/** "MacBook (AST-1) และ Dell (AST-2) · ส่งเมื่อ 28 ธ.ค. 2569 10:15"; a long request names the first assets. */
export function requestLine({ assets, requestedAt }: Pick<TransferRequestDetail, "assets" | "requestedAt">) {
  const names = assets.map(({ name, assetTag }) => `${name} (${assetTag})`);
  const more = names.length - SHOWN;
  const list = more > 0 ? `${names.slice(0, SHOWN).join(", ")} และอีก ${items(more)}`
    : [names.slice(0, -1).join(", "), ...names.slice(-1)].filter(Boolean).join(" และ ");
  return `${list} · ส่งเมื่อ ${sentAt(requestedAt)}`;
}
