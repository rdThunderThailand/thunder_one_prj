/**
 * The icons an organization can choose for a category. Core stores only the key, so adding an icon here needs no
 * backend change; never rename or remove a key that may already be saved.
 */
export const CATEGORY_ICON_GROUPS = [
  { label: "จอภาพและอุปกรณ์แสดงผล", search: "screens", icons: [
    { key: "monitor", label: "จอภาพ", search: "monitor screen display จอ หน้าจอ มอนิเตอร์" },
    { key: "tv", label: "ทีวี", search: "tv television signage ทีวี โทรทัศน์ ป้าย" },
    { key: "projector", label: "โปรเจกเตอร์", search: "projector โปรเจคเตอร์ เครื่องฉาย" },
    { key: "tablet", label: "แท็บเล็ตหรือตู้คีออสก์", search: "tablet kiosk แท็บเล็ต ตู้คีออสก์" },
    { key: "smartphone", label: "โทรศัพท์มือถือ", search: "mobile phone smartphone มือถือ โทรศัพท์มือถือ" },
    { key: "monitor-speaker", label: "จอพร้อมลำโพง", search: "screen with speaker media player เครื่องเล่นสื่อ จอ ลำโพง" },
    { key: "grid-3x3", label: "จอ LED", search: "led panel billboard wall จอแอลอีดี ป้ายโฆษณา" },
  ] },
  { label: "ไอที", search: "it", icons: [
    { key: "laptop", label: "แล็ปท็อป", search: "laptop notebook computer โน้ตบุ๊ก แล็ปท็อป คอมพิวเตอร์" },
    { key: "pc-case", label: "คอมพิวเตอร์ตั้งโต๊ะ", search: "desktop computer pc hardware คอมพิวเตอร์ ตั้งโต๊ะ" },
    { key: "server", label: "เซิร์ฟเวอร์", search: "server rack เซิร์ฟเวอร์ แม่ข่าย" },
    { key: "router", label: "อุปกรณ์เครือข่าย", search: "router network เราเตอร์ เครือข่าย" },
    { key: "ethernet-port", label: "สวิตช์เครือข่าย", search: "network switch lan ethernet port สวิตช์ เครือข่าย แลน" },
    { key: "wifi", label: "ไวไฟ", search: "wi-fi wireless access point ไวไฟ อินเทอร์เน็ต" },
    { key: "hard-drive", label: "อุปกรณ์จัดเก็บข้อมูล", search: "storage hard drive disk nas ฮาร์ดดิสก์ ที่เก็บข้อมูล" },
    { key: "printer", label: "เครื่องพิมพ์", search: "printer copier เครื่องพิมพ์ ปรินเตอร์ ถ่ายเอกสาร" },
    { key: "scan-line", label: "เครื่องสแกน", search: "scanner barcode เครื่องสแกน บาร์โค้ด" },
    { key: "keyboard", label: "คีย์บอร์ด", search: "keyboard accessory คีย์บอร์ด แป้นพิมพ์ อุปกรณ์เสริม" },
    { key: "mouse", label: "เมาส์", search: "mouse accessory เมาส์ อุปกรณ์เสริม" },
    { key: "phone", label: "โทรศัพท์ตั้งโต๊ะ", search: "desk phone telephone โทรศัพท์" },
  ] },
  { label: "ความปลอดภัย", search: "security", icons: [
    { key: "cctv", label: "กล้องวงจรปิด", search: "cctv camera surveillance กล้องวงจรปิด" },
    { key: "camera", label: "กล้อง", search: "camera photo กล้อง ถ่ายภาพ" },
    { key: "lock", label: "ล็อก", search: "lock safe ล็อก กุญแจ ตู้เซฟ" },
    { key: "key-round", label: "กุญแจ", search: "key กุญแจ" },
    { key: "fingerprint", label: "เครื่องสแกนลายนิ้วมือ", search: "fingerprint reader biometric access ลายนิ้วมือ สแกนนิ้ว" },
    { key: "door-open", label: "ประตู", search: "door gate access ประตู" },
    { key: "fire-extinguisher", label: "ถังดับเพลิง", search: "fire extinguisher safety ถังดับเพลิง" },
    { key: "alarm-smoke", label: "เครื่องตรวจจับควัน", search: "smoke alarm detector fire ตรวจจับควัน สัญญาณเตือน" },
    { key: "siren", label: "ไซเรน", search: "siren emergency alarm ไซเรน ฉุกเฉิน" },
  ] },
  { label: "อาคาร", search: "building", icons: [
    { key: "building-2", label: "อาคาร", search: "building office อาคาร ตึก สำนักงาน" },
    { key: "arrow-up-down", label: "ลิฟต์", search: "elevator lift ลิฟต์" },
    { key: "air-vent", label: "เครื่องปรับอากาศ", search: "air conditioner hvac cooling แอร์ เครื่องปรับอากาศ" },
    { key: "fan", label: "พัดลม", search: "fan ventilation พัดลม ระบายอากาศ" },
    { key: "thermometer", label: "เซนเซอร์อุณหภูมิ", search: "temperature sensor iot humidity เซนเซอร์ อุณหภูมิ ความชื้น" },
    { key: "zap", label: "ไฟฟ้าหรือเครื่องปั่นไฟ", search: "generator power electric ไฟฟ้า เครื่องปั่นไฟ" },
    { key: "battery-charging", label: "แบตเตอรี่หรือเครื่องสำรองไฟ", search: "battery ups แบตเตอรี่ สำรองไฟ" },
    { key: "lightbulb", label: "ไฟส่องสว่าง", search: "lighting lamp bulb หลอดไฟ ไฟ แสงสว่าง" },
    { key: "plug", label: "ปลั๊ก", search: "plug charger socket ปลั๊ก ที่ชาร์จ" },
    { key: "solar-panel", label: "แผงโซลาร์เซลล์", search: "solar panel แผงโซลาร์ พลังงานแสงอาทิตย์" },
    { key: "droplets", label: "ระบบน้ำ", search: "water pump plumbing น้ำ ปั๊มน้ำ ประปา" },
    { key: "utility-pole", label: "เสา", search: "smart pole street light เสา เสาอัจฉริยะ" },
    { key: "refrigerator", label: "ตู้เย็น", search: "refrigerator fridge ตู้เย็น" },
  ] },
  { label: "ยานพาหนะ", search: "vehicles", icons: [
    { key: "car", label: "รถยนต์", search: "car vehicle รถ รถยนต์" },
    { key: "truck", label: "รถบรรทุก", search: "truck vehicle รถบรรทุก" },
    { key: "van", label: "รถตู้", search: "van vehicle รถตู้" },
    { key: "motorbike", label: "รถจักรยานยนต์", search: "motorcycle vehicle มอเตอร์ไซค์ จักรยานยนต์" },
    { key: "bus", label: "รถบัส", search: "bus vehicle รถบัส รถโดยสาร" },
    { key: "bike", label: "จักรยาน", search: "bicycle จักรยาน" },
    { key: "forklift", label: "รถยก", search: "forklift warehouse รถยก โฟล์คลิฟต์" },
  ] },
  { label: "เฟอร์นิเจอร์และเครื่องมือ", search: "furniture and tools", icons: [
    { key: "armchair", label: "เก้าอี้", search: "chair furniture seat เก้าอี้ เฟอร์นิเจอร์" },
    { key: "sofa", label: "โซฟา", search: "sofa furniture couch โซฟา เฟอร์นิเจอร์" },
    { key: "lamp-desk", label: "โคมไฟตั้งโต๊ะ", search: "desk lamp furniture โคมไฟ โต๊ะ" },
    { key: "wrench", label: "เครื่องมือ", search: "wrench tool maintenance ประแจ เครื่องมือ ซ่อม" },
    { key: "hammer", label: "ค้อน", search: "hammer tool ค้อน เครื่องมือ" },
    { key: "drill", label: "สว่าน", search: "drill tool สว่าน เครื่องมือ" },
  ] },
  { label: "อื่น ๆ", search: "other", icons: [
    { key: "speaker", label: "ลำโพง", search: "speaker audio sound ลำโพง เครื่องเสียง" },
    { key: "mic", label: "ไมโครโฟน", search: "microphone audio ไมโครโฟน ไมค์" },
    { key: "gauge", label: "มิเตอร์", search: "meter gauge measure มิเตอร์ เครื่องวัด" },
    { key: "stethoscope", label: "อุปกรณ์การแพทย์", search: "medical health การแพทย์ เครื่องมือแพทย์" },
    { key: "boxes", label: "อุปกรณ์ทั่วไป", search: "boxes stock supplies กล่อง พัสดุ" },
    { key: "tag", label: "ป้ายแท็ก", search: "tag label ป้าย แท็ก" },
  ] },
] as const;

export type CategoryIconKey = (typeof CATEGORY_ICON_GROUPS)[number]["icons"][number]["key"];
export interface CategoryIconOption {
  key: CategoryIconKey;
  label: string;
  search: string;
}

const options: CategoryIconOption[] = CATEGORY_ICON_GROUPS.flatMap((group) => [...group.icons]);
const byKey = new Map<string, CategoryIconOption>(options.map((option) => [option.key, option]));

/** The option for a saved key, or undefined for none and for a name this version does not know. */
export function categoryIconOption(key: string | null | undefined) {
  return key ? byKey.get(key) : undefined;
}

/** Groups with a matching icon. Every word typed must match, in English or Thai; a group name matches its whole group. */
export function searchCategoryIcons(query: string): { label: string; icons: CategoryIconOption[] }[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return CATEGORY_ICON_GROUPS.map((group) => ({
    label: group.label,
    icons: [...group.icons].filter((icon) => {
      const text = `${group.label} ${group.search} ${icon.label} ${icon.search}`.toLowerCase();
      return words.every((word) => text.includes(word));
    }),
  })).filter((group) => group.icons.length > 0);
}
