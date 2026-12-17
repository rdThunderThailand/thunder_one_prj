/** Copy for the Edit page's AlertDialog, keyed by the pending action. */
export const CONFIRM_COPY = {
  discard: {
    title: "Discard changes?",
    body: "You have unsaved changes. Are you sure you want to leave this page?",
    action: "Discard",
  },
  end: {
    title: "End this Program?",
    body: "It stops playing on every screen and cannot be restarted. Duplicate it to air it again.",
    action: "End program",
  },
  delete: {
    title: "Delete this Program?",
    body: "The draft is removed permanently.",
    action: "Delete",
  },
} as const;

/** Thai wording of the same dialogs, for Program Detail and the Edit page (ADR 0138 decision 11). */
export const CONFIRM_COPY_TH = {
  discard: {
    title: "ทิ้งการแก้ไข?",
    body: "มีการแก้ไขที่ยังไม่ได้บันทึก ออกจากหน้านี้จริงหรือไม่",
    action: "ทิ้งการแก้ไข",
  },
  end: {
    title: "จบ Program นี้?",
    body: "ทุกจอจะหยุดเล่น และเปิดกลับมาใหม่ไม่ได้ ถ้าจะเล่นอีกต้องทำสำเนา",
    action: "จบ Program",
  },
  delete: {
    title: "ลบ Program นี้?",
    body: "ดราฟต์จะถูกลบถาวร",
    action: "ลบ",
  },
} as const;
