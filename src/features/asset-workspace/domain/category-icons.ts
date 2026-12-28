/**
 * The icons an organization can choose for a category. Core stores only the key, so adding an icon here needs no
 * backend change; never rename or remove a key that may already be saved.
 */
export const CATEGORY_ICON_GROUPS = [
  { label: "Screens", icons: [
    { key: "monitor", label: "Monitor", search: "screen display จอ หน้าจอ มอนิเตอร์" },
    { key: "tv", label: "TV", search: "television signage ทีวี โทรทัศน์ ป้าย" },
    { key: "projector", label: "Projector", search: "โปรเจคเตอร์ เครื่องฉาย" },
    { key: "tablet", label: "Tablet or kiosk", search: "แท็บเล็ต ตู้คีออสก์" },
    { key: "smartphone", label: "Mobile phone", search: "smartphone มือถือ โทรศัพท์มือถือ" },
    { key: "monitor-speaker", label: "Screen with speaker", search: "media player เครื่องเล่นสื่อ จอ ลำโพง" },
    { key: "grid-3x3", label: "LED panel", search: "billboard wall จอแอลอีดี ป้ายโฆษณา" },
  ] },
  { label: "IT", icons: [
    { key: "laptop", label: "Laptop", search: "notebook computer โน้ตบุ๊ก แล็ปท็อป คอมพิวเตอร์" },
    { key: "pc-case", label: "Desktop computer", search: "pc hardware คอมพิวเตอร์ ตั้งโต๊ะ" },
    { key: "server", label: "Server", search: "rack เซิร์ฟเวอร์ แม่ข่าย" },
    { key: "router", label: "Router", search: "network เราเตอร์ เครือข่าย" },
    { key: "ethernet-port", label: "Network switch", search: "lan ethernet port สวิตช์ เครือข่าย แลน" },
    { key: "wifi", label: "Wi-Fi", search: "wireless access point ไวไฟ อินเทอร์เน็ต" },
    { key: "hard-drive", label: "Storage", search: "hard drive disk nas ฮาร์ดดิสก์ ที่เก็บข้อมูล" },
    { key: "printer", label: "Printer", search: "copier เครื่องพิมพ์ ปรินเตอร์ ถ่ายเอกสาร" },
    { key: "scan-line", label: "Scanner", search: "barcode เครื่องสแกน บาร์โค้ด" },
    { key: "keyboard", label: "Keyboard", search: "accessory คีย์บอร์ด แป้นพิมพ์ อุปกรณ์เสริม" },
    { key: "mouse", label: "Mouse", search: "accessory เมาส์ อุปกรณ์เสริม" },
    { key: "phone", label: "Desk phone", search: "telephone โทรศัพท์" },
  ] },
  { label: "Security", icons: [
    { key: "cctv", label: "CCTV camera", search: "surveillance กล้องวงจรปิด" },
    { key: "camera", label: "Camera", search: "photo กล้อง ถ่ายภาพ" },
    { key: "lock", label: "Lock", search: "safe ล็อก กุญแจ ตู้เซฟ" },
    { key: "key-round", label: "Key", search: "กุญแจ" },
    { key: "fingerprint", label: "Fingerprint reader", search: "biometric access ลายนิ้วมือ สแกนนิ้ว" },
    { key: "door-open", label: "Door", search: "gate access ประตู" },
    { key: "fire-extinguisher", label: "Fire extinguisher", search: "safety ถังดับเพลิง" },
    { key: "alarm-smoke", label: "Smoke alarm", search: "detector fire ตรวจจับควัน สัญญาณเตือน" },
    { key: "siren", label: "Siren", search: "emergency alarm ไซเรน ฉุกเฉิน" },
  ] },
  { label: "Building", icons: [
    { key: "building-2", label: "Building", search: "office อาคาร ตึก สำนักงาน" },
    { key: "arrow-up-down", label: "Elevator", search: "lift ลิฟต์" },
    { key: "air-vent", label: "Air conditioner", search: "hvac cooling แอร์ เครื่องปรับอากาศ" },
    { key: "fan", label: "Fan", search: "ventilation พัดลม ระบายอากาศ" },
    { key: "thermometer", label: "Temperature sensor", search: "iot humidity เซนเซอร์ อุณหภูมิ ความชื้น" },
    { key: "zap", label: "Generator or power", search: "electric ไฟฟ้า เครื่องปั่นไฟ" },
    { key: "battery-charging", label: "Battery or UPS", search: "แบตเตอรี่ สำรองไฟ" },
    { key: "lightbulb", label: "Lighting", search: "lamp bulb หลอดไฟ ไฟ แสงสว่าง" },
    { key: "plug", label: "Plug", search: "charger socket ปลั๊ก ที่ชาร์จ" },
    { key: "solar-panel", label: "Solar panel", search: "แผงโซลาร์ พลังงานแสงอาทิตย์" },
    { key: "droplets", label: "Water", search: "pump plumbing น้ำ ปั๊มน้ำ ประปา" },
    { key: "utility-pole", label: "Pole", search: "smart pole street light เสา เสาอัจฉริยะ" },
    { key: "refrigerator", label: "Refrigerator", search: "fridge ตู้เย็น" },
  ] },
  { label: "Vehicles", icons: [
    { key: "car", label: "Car", search: "vehicle รถ รถยนต์" },
    { key: "truck", label: "Truck", search: "vehicle รถบรรทุก" },
    { key: "van", label: "Van", search: "vehicle รถตู้" },
    { key: "motorbike", label: "Motorcycle", search: "vehicle มอเตอร์ไซค์ จักรยานยนต์" },
    { key: "bus", label: "Bus", search: "vehicle รถบัส รถโดยสาร" },
    { key: "bike", label: "Bicycle", search: "จักรยาน" },
    { key: "forklift", label: "Forklift", search: "warehouse รถยก โฟล์คลิฟต์" },
  ] },
  { label: "Furniture and tools", icons: [
    { key: "armchair", label: "Chair", search: "furniture seat เก้าอี้ เฟอร์นิเจอร์" },
    { key: "sofa", label: "Sofa", search: "furniture couch โซฟา เฟอร์นิเจอร์" },
    { key: "lamp-desk", label: "Desk lamp", search: "furniture โคมไฟ โต๊ะ" },
    { key: "wrench", label: "Wrench", search: "tool maintenance ประแจ เครื่องมือ ซ่อม" },
    { key: "hammer", label: "Hammer", search: "tool ค้อน เครื่องมือ" },
    { key: "drill", label: "Drill", search: "tool สว่าน เครื่องมือ" },
  ] },
  { label: "Other", icons: [
    { key: "speaker", label: "Speaker", search: "audio sound ลำโพง เครื่องเสียง" },
    { key: "mic", label: "Microphone", search: "audio ไมโครโฟน ไมค์" },
    { key: "gauge", label: "Meter", search: "gauge measure มิเตอร์ เครื่องวัด" },
    { key: "stethoscope", label: "Medical", search: "health การแพทย์ เครื่องมือแพทย์" },
    { key: "boxes", label: "Boxes", search: "stock supplies กล่อง พัสดุ" },
    { key: "tag", label: "Tag", search: "label ป้าย แท็ก" },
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
      const text = `${group.label} ${icon.label} ${icon.search}`.toLowerCase();
      return words.every((word) => text.includes(word));
    }),
  })).filter((group) => group.icons.length > 0);
}
