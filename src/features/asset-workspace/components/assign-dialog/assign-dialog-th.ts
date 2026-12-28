// Thai text of the assign dialog. The design's words are copied as drawn; words for states it does not draw follow them.
import type { BlockedAsset } from "../../domain/assign-many";
import type { AssignTarget } from "../../domain/assignment-assign";
import type { AssetListRow } from "../../services/assets-list-types";
import type { ReferenceSelectText } from "../register-asset/RegistrationReferenceSelect";
import type { TreeFieldText } from "../register-asset/RegistrationTreeField";

const number = new Intl.NumberFormat("en-GB");
const items = (count: number) => `${number.format(count)} รายการ`;

export const TARGET_TYPES: Record<AssignTarget["type"], string> = { person: "บุคคล", org_unit: "หน่วยงาน / ทีม" };

export const TH_ASSIGN = {
  onlyAvailable: "มอบหมายได้เฉพาะทรัพย์สินที่พร้อมใช้และยังไม่มีผู้ถือครอง",
  close: "ปิด",
  details: { title: "มอบหมาย", subtitle: (count: number) => `มอบหมายทรัพย์สินที่เลือก ${items(count)}ให้ผู้ถือครอง` },
  review: { title: "ตรวจทานและยืนยันการมอบหมาย", subtitle: "ตรวจสอบข้อมูลก่อนยืนยัน" },
  blocked: { title: "มอบหมายไม่ได้", subtitle: "ข้อมูลทรัพย์สินเปลี่ยนไประหว่างที่ตรวจทาน", changed: "ข้อมูลเปลี่ยนไป" },
  progress: "ขั้นตอนการมอบหมาย",
  steps: ["รายละเอียด", "ตรวจทานและยืนยัน"],
  selected: (count: number) => `ทรัพย์สินที่เลือก (${items(count)})`,
  assignTo: "มอบหมายให้",
  custodian: (type: AssignTarget["type"]) => `ผู้ถือครอง (${TARGET_TYPES[type]})`,
  unnamedCustodian: "ผู้ถือครองไม่มีชื่อ",
  optionsLoading: "กำลังโหลดรายชื่อผู้ถือครอง…",
  optionsFailed: "โหลดรายชื่อผู้ถือครองไม่สำเร็จ",
  retry: "ลองอีกครั้ง",
  summary: {
    title: "สรุปการมอบหมาย",
    assets: "ทรัพย์สิน",
    assetsValue: (count: number) => `${items(count)}ที่เลือก`,
    custodian: "ผู้ถือครอง",
    custodianValue: (target: AssignTarget) => `ยังไม่มอบหมาย → ${target.name} (${TARGET_TYPES[target.type]})`,
    status: "สถานะ",
  },
  note: "เมื่อยืนยัน การมอบหมายมีผลทันที ผู้รับไม่ต้องกดยืนยันรับ และบันทึกในประวัติการมอบหมาย",
  back: "ย้อนกลับ",
  cancel: "ยกเลิก",
  next: "ถัดไป: ตรวจทาน",
  confirm: "ยืนยันการมอบหมาย",
  sending: "กำลังมอบหมาย…",
  done: {
    title: "มอบหมายแล้ว",
    body: (count: number, name: string) => `มอบหมาย ${items(count)}ให้ ${name} แล้ว · สถานะเปลี่ยนเป็น ถูกมอบหมาย`,
  },
  custodianGone: "ผู้ถือครองนี้ใช้งานไม่ได้แล้ว กรุณาเลือกใหม่",
} as const;

/** Why nothing was saved: the design's sentence, also for several assets and for other changes. */
export function blockedText(blocked: readonly BlockedAsset[], rows: readonly AssetListRow[]) {
  const refused = rows.filter((row) => blocked.some((item) => item.assetId === row.id));
  const tags = refused.slice(0, 3).map((row) => row.asset_code).join(", ");
  const subject = refused.length === 1 ? `${refused[0].asset_code} ${refused[0].name} `
    : `${tags}${refused.length > 3 ? ` และอีก ${items(refused.length - 3)}` : ""} `;
  if (blocked.every((item) => item.lifecycleStatus === "Assigned")) {
    return `${subject}มีผู้ถือครองแล้ว (ถูกมอบหมายโดยผู้ใช้อื่นก่อนยืนยัน) จึงมอบหมายไม่ได้ ระบบไม่บันทึกรายการใดในครั้งนี้ `
      + `หากต้องการเปลี่ยนผู้ถือครองของรายการ${blocked.length === 1 ? "นี้" : "เหล่านี้"} ให้ใช้ «โอนย้าย»`;
  }
  return `${subject}มีข้อมูลเปลี่ยนไปก่อนยืนยัน จึงมอบหมายไม่ได้ ระบบไม่บันทึกรายการใดในครั้งนี้ กรุณาปิดหน้าต่างนี้แล้วเลือกทรัพย์สินใหม่อีกครั้ง`;
}

export function failureText(code: string, uncertain: boolean) {
  if (uncertain) return "อาจบันทึกการมอบหมายไปแล้ว แต่ระบบไม่ได้รับคำตอบ กรุณาปิดหน้าต่างนี้แล้วตรวจสอบรายการก่อนลองอีกครั้ง";
  if (code === "UNAUTHENTICATED") return "เซสชันหมดอายุ ระบบไม่บันทึกรายการใด กรุณาเข้าสู่ระบบอีกครั้ง";
  if (code === "PERMISSION_DENIED") return "คุณไม่มีสิทธิ์มอบหมายทรัพย์สิน ระบบไม่บันทึกรายการใด";
  return "มอบหมายไม่สำเร็จ ระบบไม่บันทึกรายการใด กรุณาลองอีกครั้ง";
}

const field = (label: string, value: string) => `${label} (จำเป็น): ${value || "ยังไม่ได้เลือก"}`;

export const TH_PERSON_SELECT: ReferenceSelectText = {
  placeholder: "เลือกบุคคล", field, choose: "เลือกบุคคล", search: "ค้นหาบุคคล",
  all: "บุคคลทั้งหมด", back: "ย้อนกลับ", chooseWhole: "เลือกรายการนี้", browse: (name) => `ดูรายการใน ${name}`,
  status: {
    loading: "กำลังค้นหาบุคคล…", cancel: "หยุดค้นหา", error: "การค้นหาหยุดลง กรุณาลองอีกครั้ง", retry: "ค้นหาอีกครั้ง",
    noMatch: "ไม่พบบุคคลที่ตรงกัน ลองค้นหาด้วยคำอื่น", noChildren: "ไม่พบบุคคล", empty: "ยังไม่มีบุคคลที่มอบหมายได้", more: "โหลดเพิ่ม",
  },
};

const units = { placeholder: "เลือกหน่วยงาน / ทีม", field, choose: "เลือกหน่วยงาน / ทีม", search: "ค้นหาหน่วยงาน", all: "หน่วยงานทั้งหมด" };

export const TH_UNIT_FIELD: TreeFieldText = {
  loading: "กำลังโหลดหน่วยงาน…",
  tree: {
    ...units, whole: "เลือกทั้งหน่วยงานนี้", children: "หน่วยงานภายใน", childrenOf: (name) => `หน่วยงานภายใน ${name}`,
    noMatch: "ไม่พบหน่วยงานที่ตรงกัน ลองค้นหาด้วยชื่ออื่น", empty: "ยังไม่มีหน่วยงานที่ใช้งานอยู่",
    holdsSelection: "มีหน่วยงานที่เลือกอยู่ภายใน", open: (name, count) => `ดูหน่วยงานภายใน ${name} ${items(count)}`,
  },
  fallback: {
    ...units, back: "ย้อนกลับ", chooseWhole: "เลือกทั้งหน่วยงานนี้", browse: (name) => `ดูหน่วยงานภายใน ${name}`,
    status: {
      loading: "กำลังโหลดหน่วยงาน…", cancel: "หยุดค้นหา", error: "การค้นหาหยุดลง กรุณาลองอีกครั้ง", retry: "ค้นหาอีกครั้ง",
      noMatch: "ไม่พบหน่วยงานที่ตรงกัน ลองค้นหาด้วยชื่ออื่น", noChildren: "ไม่มีหน่วยงานภายใน เลือกหน่วยงานนี้ได้",
      empty: "ยังไม่มีหน่วยงานที่มอบหมายได้", more: "โหลดเพิ่ม",
    },
  },
};
