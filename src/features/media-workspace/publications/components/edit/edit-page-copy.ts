import type { Tr } from "../../delivery-copy";

/** The Edit page's own words in the app language (the cards and dialogs carry theirs). */
export function editPageCopy(tr: Tr) {
  return {
    title: (name: string) => tr(`แก้ไข Program: ${name}`, `Edit Program: ${name}`),
    goBack: tr("กลับ", "Go Back"),
    save: tr("บันทึก", "Save"),
    publish: tr("เผยแพร่", "Publish"),
    publishChanges: tr("เผยแพร่การแก้ไข", "Publish changes"),
    stay: tr("อยู่หน้านี้ต่อ", "Stay"),
    cancel: tr("ยกเลิก", "Cancel"),
    reload: tr("โหลดใหม่", "Reload"),
    conflictPage: tr("Program นี้ถูกแก้ไขจากที่อื่น โหลดใหม่เพื่อดูเวอร์ชันล่าสุด", "This Program was changed elsewhere. Reload to see the latest version."),
    conflictNote: tr("Program นี้ถูกแก้ไขจากที่อื่น", "This Program changed elsewhere."),
    actionFailed: tr("ทำรายการไม่สำเร็จ ลองอีกครั้ง", "Action failed. Try again."),
    duplicateFailed: tr("ทำสำเนาไม่สำเร็จ ลองอีกครั้ง", "Duplicate failed. Try again."),
    layoutDrift: tr("Layout มีเนื้อหาใหม่กว่าเวอร์ชันที่เผยแพร่ เมื่อเผยแพร่จะใช้เนื้อหาใหม่", "The Layout has newer content than the published version; publishing picks it up."),
    playlistDrift: tr(
      "Playlist อาจมีเนื้อหาใหม่กว่าเวอร์ชันที่เผยแพร่ เมื่อเผยแพร่จะใช้เนื้อหาปัจจุบัน",
      "The Playlist may have newer content than the published version; publishing picks up its current content.",
    ),
  };
}
