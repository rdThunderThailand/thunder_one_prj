import { thai, type Tr } from "./delivery-copy.ts";

/** What the Create wizard's Cancel asks and reports (ADR 0124 §4–§5). `null` means no confirm, no toast. */
export function createExitPlan({ isDirty, hasServerDraft }: { isDirty: boolean; hasServerDraft: boolean }, tr: Tr = thai) {
  if (!isDirty) return { confirm: null, toast: null };
  return hasServerDraft
    ? {
        confirm: tr(
          "การแก้ไขที่ยังไม่บันทึกจะหายไปและกู้คืนไม่ได้ ส่วนที่บันทึกไว้แล้วไม่ถูกแตะ",
          "Unsaved changes will be lost and cannot be restored. What is already saved stays as it is.",
        ),
        toast: tr("ทิ้งการแก้ไขที่ยังไม่บันทึกแล้ว", "Unsaved changes discarded"),
      }
    : {
        confirm: tr(
          "คอนเทนต์ที่เลือก รวมถึงชื่อ คำอธิบาย และแท็กที่กรอกไว้ จะหายไปและกู้คืนไม่ได้",
          "The chosen content and the name, description and tags you entered will be lost and cannot be restored.",
        ),
        toast: tr("ทิ้ง draft แล้ว", "Draft discarded"),
      };
}
