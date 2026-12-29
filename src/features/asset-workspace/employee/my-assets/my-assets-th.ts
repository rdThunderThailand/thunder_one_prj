// Thai text of My Assets that the Assets page does not have. The design's words are copied as drawn.
import { items } from "../../components/return-dialogs/return-dialogs-th";

export const TH_MINE = {
  title: "ทรัพย์สินของฉัน",
  subtitle: "ดูทรัพย์สินที่คุณถือครอง",
  heading: (total: number) => `ทรัพย์สินของฉัน · ${items(total)}`,
  assignedOn: "วันที่มอบหมาย",
  requestReturn: "แจ้งคืน",
  /** Why a row has no usable tick box. */
  waitingRow: "รายการนี้รอรับคืนอยู่แล้ว",
  recalledRow: "ผู้ดูแลทรัพย์สินขอให้ส่งคืนรายการนี้ ใช้ «ยืนยันส่งคืน» ในเมนูของรายการ",
  notReturnable: "แจ้งคืนได้เฉพาะทรัพย์สินที่ถูกมอบหมายให้คุณ",
  loading: "กำลังโหลดทรัพย์สินของคุณ…",
  failedTitle: "โหลดทรัพย์สินของคุณไม่สำเร็จ",
  failedBody: "กรุณาลองอีกครั้ง หากยังไม่ได้ ให้ล้างตัวกรองแล้วลองใหม่",
  emptyTitle: "ยังไม่มีทรัพย์สิน",
  emptyBody: "ทรัพย์สินที่มอบหมายให้คุณจะแสดงที่นี่",
  noMatchTitle: "ไม่พบทรัพย์สินที่ตรงกัน",
  noMatchBody: "ลองค้นหาด้วยคำอื่น หรือล้างตัวกรอง",
  waitingTitle: "รอผู้ดูแลทรัพย์สินรับคืน",
  waitingSince: (when: string) => `ส่งคำขอเมื่อ ${when}`,
  sentCondition: (condition: string) => `สภาพที่แจ้ง: ${condition}`,
  recallTitle: "ผู้ดูแลทรัพย์สินขอให้คุณส่งคืน",
  recallSince: (when: string) => `แจ้งเมื่อ ${when}`,
  confirmedSince: (when: string) => `ยืนยันส่งคืนเมื่อ ${when}`,
  returnTitle: "ต้องการคืนทรัพย์สินนี้?",
  returnBody: "แจ้งผู้ดูแลทรัพย์สินเพื่อนัดรับคืน คุณยังเป็นผู้ถือครองจนกว่าจะรับคืนเสร็จ",
} as const;
