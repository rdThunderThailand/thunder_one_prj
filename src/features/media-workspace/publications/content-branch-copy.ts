import type { Words } from "@/lib/shell-tr";

/** Step 1's three kinds of content: their words and colours. */
export type Branch = "media" | "playlist" | "composition";

export const branchCopy: Record<Branch, { title: string; description: Words; detail: Words; border: string; selected: string; icon: string; text: string; panel: string }> = {
  media: {
    title: "MEDIA",
    description: ["ไฟล์เดี่ยว (ภาพ, วิดีโอ, เสียง, HTML)", "Single files (image, video, audio, HTML)"],
    detail: ["ใช้สำหรับเล่นแบบเดี่ยวบนหน้าจอ", "Plays by itself on the screen"],
    border: "border-t1-green-100 hover:border-t1-green-300 hover:bg-t1-green-50/40",
    selected: "border-t1-green-300 bg-t1-green-50/40",
    icon: "text-t1-green-500",
    text: "text-t1-green-700",
    panel: "bg-t1-green-50/60",
  },
  playlist: {
    title: "PLAYLIST",
    description: ["ลำดับการเล่นเนื้อหา", "Content in a set order"],
    detail: ["เล่นหลายรายการตามลำดับที่กำหนด", "Plays several items in turn"],
    border: "border-t1-blue-100 hover:border-t1-blue-300 hover:bg-t1-blue-50/40",
    selected: "border-t1-blue-300 bg-t1-blue-50/40",
    icon: "text-t1-blue-500",
    text: "text-t1-blue-600",
    panel: "bg-t1-blue-50/60",
  },
  composition: {
    title: "LAYOUT",
    description: ["ออกแบบหลายโซนและการจัดวาง", "Several Zones on one screen"],
    detail: ["แบ่งหน้าจอเป็นหลายส่วนและวางเนื้อหา", "Splits the screen into parts with their own content"],
    border: "border-t1-purple-100 hover:border-t1-purple-300 hover:bg-t1-purple-50/40",
    selected: "border-t1-purple-300 bg-t1-purple-50/40",
    icon: "text-t1-purple-500",
    text: "text-t1-purple-700",
    panel: "bg-t1-purple-50/60",
  },
};

export const branchTips: Record<Exclude<Branch, "media">, { heading: Words; items: Words[] }> = {
  playlist: {
    heading: ["Playlist เหมาะสำหรับ", "A Playlist is good for"],
    items: [
      ["ต้องการเล่นหลายสื่อแบบต่อเนื่อง", "Playing several media one after another"],
      ["กำหนดลำดับและระยะเวลาได้", "Setting the order and the duration"],
      ["ใช้งานซ้ำได้หลายหน้าจอ", "Using it again on many screens"],
    ],
  },
  composition: {
    heading: ["Layout เหมาะสำหรับ", "A Layout is good for"],
    items: [
      ["แบ่งหน้าจอหลายโซน (Zones)", "Splitting the screen into Zones"],
      ["แสดงสื่อหลายประเภทพร้อมกัน", "Showing several kinds of media at once"],
      ["เหมาะกับหน้าจอขนาดใหญ่", "Large screens"],
    ],
  },
};
