import type { AppLocale } from "@/lib/app-locale";
import { contentEnd, contentEndLine } from "./content-end.ts";
import { formatStart, trFor, type Tr } from "./delivery-copy.ts";
import { describeSchedule } from "./schedule-airing.ts";
import type { PublicationSchedule, PublicationTarget } from "./types/index.ts";

// Program Detail's own words (ADR 0138 decision 11); the delivery wording is in delivery-copy.ts.

export type DetailCopy = ReturnType<typeof detailCopy>;

export function detailCopy(locale: AppLocale) {
  const tr = trFor(locale);
  return {
    backTo: (page: string) => tr(`กลับไป ${page}`, `Back to ${page}`),
    preview: tr("ดูตัวอย่าง", "Preview"),
    edit: tr("แก้ไข Program", "Edit Program"),
    editDraft: tr("แก้ไขต่อ", "Continue editing"),
    moreActions: tr("เมนูเพิ่มเติม", "More actions"),
    duplicate: tr("ทำสำเนา", "Duplicate"),
    end: tr("จบ Program", "End program"),
    delete: tr("ลบ Program", "Delete Program"),
    retry: tr("ลองส่งใหม่", "Retry"),
    retrying: tr("กำลังส่งใหม่…", "Retrying…"),
    cancel: tr("ยกเลิก", "Cancel"),
    loading: tr("กำลังโหลด…", "Loading…"),
    notFound: tr("ไม่พบ Program", "Program not found"),
    backToList: tr("กลับไปรายการ", "Back to the list"),
    reload: tr("ลองอีกครั้ง", "Try again"),
    actionFailed: tr("ทำรายการไม่สำเร็จ ลองอีกครั้ง", "That did not work. Try again."),
    allScreens: (n: number) => tr(`จอทั้งหมด ${n} จอ`, n === 1 ? "1 screen" : `All ${n} screens`),
    noScreens: tr("ยังไม่มีจอในรายการ", "No screens yet"),
    searchScreens: tr("ค้นหาจอ", "Search screens"),
    filters: {
      all: tr("ทั้งหมด", "All"),
      problem: tr("ต้องดู", "Needs attention"),
      moving: tr("กำลังส่ง", "In progress"),
      ok: tr("ปกติ", "OK"),
    },
    noMatch: tr("ไม่พบจอที่ตรงกับตัวกรอง", "No screen matches the filter"),
    draftTitle: tr("ยังไม่ได้เผยแพร่", "Not published yet"),
    draftDetail: tr("แก้ไขให้ครบแล้วกด Publish เพื่อส่งขึ้นจอ", "Finish editing, then Publish to send it to the screens."),
    checkedAgo: (ago: string) => tr(`เช็คล่าสุด ${ago} · อัปเดตเอง`, `Last checked ${ago} · updates itself`),
    updateFailed: (ago: string | null) =>
      tr(`อัปเดตไม่ได้ กำลังลองใหม่${ago ? ` · เช็คสำเร็จล่าสุด ${ago}` : ""}`, `Could not update, retrying${ago ? ` · last checked ${ago}` : ""}`),
    drift: {
      title: tr("มีการแก้ไขหลังเผยแพร่", "Edited after publishing"),
      body: tr("สิ่งที่ออกจอตอนนี้ยังเป็นเวอร์ชันที่เผยแพร่ไว้ เผยแพร่ซ้ำเพื่อส่งของใหม่ขึ้นจอ", "What is on the screens is still the published version. Republish to send the new one."),
      republish: tr("เผยแพร่ซ้ำ", "Republish"),
      confirm: tr("ยืนยันเผยแพร่ซ้ำ?", "Confirm republish?"),
      busy: tr("กำลังเผยแพร่ซ้ำ…", "Republishing…"),
      no: tr("ไม่", "No"),
      failed: tr("เผยแพร่ซ้ำไม่สำเร็จ", "Republish failed"),
    },
    rail: {
      what: tr("เล่นอะไร", "What plays"),
      when: tr("เล่นเมื่อไหร่", "When"),
      where: tr("เล่นที่ไหน", "Where"),
      noTargets: tr("ไม่มีเป้าหมายการส่งสื่อ", "No targets"),
      noSchedule: tr("ยังไม่ได้ตั้งเวลา", "No schedule set"),
      more: tr("ข้อมูลเพิ่มเติม", "More details"),
      items: (n: number) => tr(`${n} ชิ้น`, n === 1 ? "1 item" : `${n} items`),
    },
    fields: {
      type: tr("ประเภท", "Type"),
      priority: tr("Priority", "Priority"),
      campaign: tr("Campaign ID", "Campaign ID"),
      tags: tr("Tags", "Tags"),
      created: tr("สร้างเมื่อ", "Created"),
      activated: tr("เผยแพร่เมื่อ", "Published"),
      publishedBy: tr("เผยแพร่โดย", "Published by"),
      createdBy: tr("สร้างโดย", "Created by"),
      timezone: tr("Timezone", "Timezone"),
      unknownPublisher: tr("ไม่ทราบผู้เผยแพร่", "Unknown"),
    },
  };
}

const TITLES: Record<string, [string, string]> = {
  "Every day": ["ทุกวัน", "Every day"],
  Weekly: ["รายสัปดาห์", "Weekly"],
  "One time": ["ครั้งเดียว", "One time"],
  Continuous: ["ต่อเนื่อง", "Continuous"],
  "All day": ["ทั้งวัน", "All day"],
};

const word = (text: string, tr: Tr) => (TITLES[text] ? tr(...TITLES[text]) : text);

/** The When block: the title and hours, then the date range, read in the Schedule's own zone (ADR 0128 §7). */
export function scheduleLines(schedule: PublicationSchedule, locale: AppLocale, contentEndsAt?: string | null): { main: string; range: string; days: number[] } {
  const tr = trFor(locale);
  const summary = describeSchedule(schedule);
  const emptied = contentEnd(schedule, contentEndsAt ?? null);
  const ending = emptied && contentEndLine(emptied, tr);
  const dates = summary.range.replace("From ", tr("ตั้งแต่ ", "From "));
  const isOpen = dates.includes("No end date");
  const range = isOpen ? dates.replace("No end date", ending ?? tr("ไม่มีวันจบ", "No end date")) : [dates, ending].filter(Boolean).join(" · ");
  return { main: [word(summary.title, tr), word(summary.hours, tr)].filter(Boolean).join(" "), range, days: summary.days };
}

/** "3 Channel · 1 Group": direct targets only, as the Edit page's subtitle counts them. */
export function targetSummary(targets: PublicationTarget[]): string {
  const parts = (["channel", "group", "device"] as const).flatMap((type) => {
    const n = targets.filter((target) => target.target_type === type).length;
    return n ? [`${n} ${type[0].toUpperCase()}${type.slice(1)}`] : [];
  });
  return parts.join(" · ");
}

export const dateTime = (iso: string | null | undefined, tz: string, locale: AppLocale) => (iso ? formatStart(iso, tz, locale) : "—");
