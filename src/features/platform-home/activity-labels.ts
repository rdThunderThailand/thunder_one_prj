/** Thai titles for the audit actions Core records (`audit_events.event_action`). */
const ACTIVITY_TITLES: Record<string, string> = {
  "asset.create": "เพิ่มสินทรัพย์",
  "asset.update": "แก้ไขข้อมูลสินทรัพย์",
  "asset.deleted": "ลบสินทรัพย์",
  "asset_category.create": "เพิ่มหมวดหมู่สินทรัพย์",
  "asset_category.update": "แก้ไขหมวดหมู่สินทรัพย์",
  "asset_category.activate": "เปิดใช้หมวดหมู่สินทรัพย์",
  "asset_category.deactivate": "ปิดใช้หมวดหมู่สินทรัพย์",
  "inventory_session.create": "สร้างรอบตรวจนับสินทรัพย์",
  "inventory_session.update": "แก้ไขรอบตรวจนับสินทรัพย์",
  "inventory_session.start": "เริ่มตรวจนับสินทรัพย์",
  "inventory_session.complete": "ตรวจนับสินทรัพย์เสร็จแล้ว",
  "inventory_session.close": "ปิดรอบตรวจนับสินทรัพย์",
  "inventory_session.cancel": "ยกเลิกรอบตรวจนับสินทรัพย์",
  "inventory_session.assignments_change": "เปลี่ยนผู้ตรวจนับสินทรัพย์",
  "inventory_session.result_change": "แก้ไขผลตรวจนับสินทรัพย์",
  "inventory_session.reconcile": "กระทบยอดผลตรวจนับสินทรัพย์",
  "location.create": "เพิ่มสถานที่",
  "location.update": "แก้ไขสถานที่",
  "location.activate": "เปิดใช้สถานที่",
  "location.deactivate": "ปิดใช้สถานที่",
  "location.child_added": "เพิ่มสถานที่ย่อย",
  "location.attachment_added": "เพิ่มไฟล์แนบของสถานที่",
  "location.attachment_removed": "ลบไฟล์แนบของสถานที่",
  "player_release.register": "เพิ่มเวอร์ชัน Player",
  "player_release.admit": "อนุมัติเวอร์ชัน Player",
  "player_release.rename": "เปลี่ยนชื่อเวอร์ชัน Player",
  "player_release.revoke": "เพิกถอนเวอร์ชัน Player",
  "player_release.delete": "ลบเวอร์ชัน Player",
  "update_target.set": "ตั้งค่าการอัปเดต Player",
  "update_target.limits": "ปรับขอบเขตการอัปเดต Player",
  "update_target.pause": "พักการอัปเดต Player",
  "update_target.resume": "อัปเดต Player ต่อ",
  "booking.created": "สร้างการจอง",
  "booking.confirmed": "ยืนยันการจอง",
  "booking.cancelled": "ยกเลิกการจอง",
};

/** An action without a Thai title shows Core's own sentence, never the raw code. */
export function activityText(action: string, description: string | null): { title: string; detail: string } {
  const sentence = description?.trim() ?? "";
  const title = ACTIVITY_TITLES[action];
  return title ? { title, detail: sentence } : { title: sentence || "กิจกรรมในระบบ", detail: "" };
}
