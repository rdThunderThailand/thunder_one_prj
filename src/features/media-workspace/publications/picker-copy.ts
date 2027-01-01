import type { AppLocale } from "@/lib/app-locale";
import { trFor } from "./delivery-copy.ts";

// TH/EN wording of the Playlist and Layout picker windows, opened from the Edit page and Create Program.
// Playlist, Layout, Zone, Tag and the status badges stay English in both languages (ADR 0138 decision 11).

const DATE_TAG: Record<AppLocale, string> = { th: "th-TH-u-ca-gregory", en: "en-GB" };
const DAY = { day: "numeric", month: "short", year: "numeric" } as const;
const MINUTE = { hour: "2-digit", minute: "2-digit" } as const;

function pickerDate(value: string | undefined, locale: AppLocale, hasTime: boolean): string {
  const at = new Date(value ?? "");
  if (Number.isNaN(at.getTime())) return "—";
  return at.toLocaleString(DATE_TAG[locale], hasTime ? { ...DAY, ...MINUTE } : DAY);
}

/** Thai for the built-in Layout templates' descriptions, by template key; English comes from the template. */
const TEMPLATE_TH: Record<string, string> = {
  "70-30-landscape": "พื้นที่หลักขนาดใหญ่ มีคอลัมน์แคบด้านข้างสำหรับเนื้อหาเสริม",
  "70-30-portrait": "พื้นที่หลักขนาดใหญ่ด้านบน มีแถบเตี้ยด้านล่างสำหรับเนื้อหาเสริม",
  "50-50-landscape": "แบ่งครึ่งเท่ากัน ซ้ายและขวา",
  "50-50-portrait": "แบ่งครึ่งเท่ากัน บนและล่าง",
  "3-zone-header-landscape": "แถบหัวเต็มความกว้าง อยู่เหนือพื้นที่หลักและคอลัมน์ด้านข้าง",
  "3-zone-header-portrait": "แถบหัว พื้นที่หลักแนวสูง และแถบท้าย",
  "left-info-panel-landscape": "แถบข้อมูลแคบด้านซ้าย ข้างพื้นที่หลักที่กว้าง",
  "left-info-panel-portrait": "แถบข้อมูลเตี้ยด้านบน เหนือพื้นที่หลักแนวสูง",
  "top-bottom-landscape": "พื้นที่หลักขนาดใหญ่ มีแถบข้อความวิ่งด้านล่าง",
  "top-bottom-portrait": "พื้นที่หลักแนวสูง มีแถบข้อความวิ่งด้านล่าง",
  "4-grid-landscape": "แบ่งเป็นสี่ช่องเท่ากัน",
  "4-grid-portrait": "แบ่งเป็นสี่ช่องเท่ากันบนจอแนวตั้ง",
  "3-column-landscape": "สามคอลัมน์แนวตั้ง สำหรับเนื้อหาที่เล่นคู่กัน",
  "3-column-portrait": "สามแถวแนวนอน สำหรับเนื้อหาที่เล่นคู่กัน",
};

export type PickerCopy = ReturnType<typeof pickerCopy>;

export function pickerCopy(locale: AppLocale) {
  const tr = trFor(locale);
  const count = (n: number, th: string, en: string) => tr(`${n} ${th}`, `${n} ${en}${n === 1 ? "" : "s"}`);
  return {
    filters: tr("ตัวกรอง", "Filters"),
    clearAll: tr("ล้างทั้งหมด", "Clear all"),
    category: tr("หมวดหมู่", "Category"),
    allFolders: tr("ทั้งหมด", "All"),
    uncategorized: tr("ไม่มีหมวดหมู่", "Uncategorized"),
    sort: tr("เรียงตาม", "Sort"),
    sortNewest: tr("เรียงตาม: แก้ไขล่าสุด", "Sort by: Recently Updated"),
    sortOldest: tr("เรียงตาม: เก่าสุด", "Sort by: Oldest"),
    sortName: tr("เรียงตาม: ชื่อ", "Sort by: Name"),
    gridView: tr("แสดงแบบตาราง", "Grid view"),
    listView: tr("แสดงแบบรายการ", "List view"),
    selectedCount: (n: number) => tr(`เลือกแล้ว ${n} รายการ`, `${n} ${n === 1 ? "item" : "items"} selected`),
    remove: (name: string) => tr(`เอา ${name} ออก`, `Remove ${name}`),
    cancel: tr("ยกเลิก", "Cancel"),
    select: tr("เลือก →", "Select →"),
    details: tr("รายละเอียด", "Details"),
    description: tr("คำอธิบาย", "Description"),
    status: tr("สถานะ", "Status"),
    createdBy: tr("สร้างโดย", "Created by"),
    created: tr("สร้างเมื่อ", "Created"),
    updated: tr("แก้ไขเมื่อ", "Updated"),
    updatedOn: (value?: string) => tr(`แก้ไข ${pickerDate(value, locale, false)}`, `Updated ${pickerDate(value, locale, false)}`),
    dateTime: (value?: string) => pickerDate(value, locale, true),
    playlist: {
      title: tr("เลือก Playlist", "Playlist Picker"),
      hint: tr("เลือก Playlist ที่ต้องการใช้กับ Program นี้", "Choose the Playlist for this Program"),
      search: tr("ค้นหาชื่อ Playlist, ผู้สร้าง หรือ Tag…", "Search playlists by name, creator, or tag..."),
      library: tr("หน้า Playlist", "Playlist Library"),
      loading: tr("กำลังโหลด Playlist…", "Loading playlists…"),
      loadFailed: tr("โหลด Playlist ไม่สำเร็จ", "Failed to load playlists."),
      found: (n: number) => tr(`พบ ${n} Playlist`, `${n} ${n === 1 ? "playlist" : "playlists"} found`),
      noMatch: tr("ไม่พบ Playlist ที่ตรงกับตัวกรอง", "No playlists match these filters."),
      pick: tr("เลือก Playlist เพื่อดูรายละเอียด", "Choose a Playlist to see its details"),
      paging: tr("Playlist", "playlists"),
      allStatus: tr("ทุกสถานะ", "All Status"),
      duration: tr("ความยาว", "Duration"),
      minDuration: tr("ความยาวต่ำสุด", "Minimum duration"),
      maxDuration: tr("ความยาวสูงสุด", "Maximum duration"),
      min: tr("ต่ำสุด", "Min"),
      max: tr("สูงสุด", "Max"),
      to: tr("ถึง", "to"),
      allCreators: tr("ทุกคน", "All Creators"),
      allTags: tr("เลือก Tag", "Select or type tags"),
      itemsLabel: tr("จำนวนสื่อ", "Items"),
      items: (n: number) => count(n, "สื่อ", "item"),
      seeItems: (n: number) => tr(`ดูรายการทั้งหมด (${n})`, `See all items (${n})`),
    },
    layout: {
      title: tr("เลือก Layout", "Layout Picker"),
      hint: tr("เลือก Layout ที่ต้องการใช้กับ Program นี้", "Choose the Layout for this Program"),
      search: tr("ค้นหาชื่อ Layout, รูปแบบ หรือ Tag…", "Search layouts by name, layout, or tag..."),
      library: tr("หน้า Layout", "Layout Library"),
      loading: tr("กำลังโหลด Layout…", "Loading layouts…"),
      loadFailed: tr("โหลด Layout ไม่สำเร็จ", "Failed to load Layouts."),
      found: (n: number) => tr(`พบ ${n} Layout`, `${n} ${n === 1 ? "layout" : "layouts"} found`),
      noMatch: tr("ไม่พบ Layout ที่ตรงกับตัวกรอง", "No layouts match these filters."),
      pick: tr("เลือก Layout เพื่อดูรายละเอียด", "Choose a Layout to see its details"),
      paging: tr("Layout", "layouts"),
      orientation: tr("แนวจอ", "Orientation"),
      allOrientations: tr("ทุกแนว", "All Orientation"),
      landscape: tr("แนวนอน", "Landscape"),
      portrait: tr("แนวตั้ง", "Portrait"),
      aspectRatio: tr("อัตราส่วนภาพ", "Aspect ratio"),
      allRatios: tr("ทุกอัตราส่วน", "All Ratios"),
      layoutName: tr("รูปแบบ", "Layout Name"),
      custom: tr("กำหนดเอง", "Custom layout"),
      zones: (n: number) => count(n, "Zone", "zone"),
      noResolution: tr("ไม่ระบุความละเอียด", "No resolution"),
      seeZones: (n: number) => tr(`ดูรายละเอียด Zone (${n})`, `See Zone details (${n})`),
      bound: tr("มี Playlist แล้ว", "Bound"),
      unbound: tr("ยังไม่มี Playlist", "Unbound"),
      templateDescription: (template?: { key: string; description: string }) =>
        template ? tr(TEMPLATE_TH[template.key] ?? template.description, template.description) : "—",
    },
  };
}
