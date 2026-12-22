import type { AppLocale } from "@/lib/app-locale";
import type { Tr } from "@/lib/shell-tr";
import type { FailureReason } from "../playback-proof/playback-proof-api.ts";
import { utcToZonedParts } from "./schedule.ts";

// TH/EN wording and time formats of Program Detail's delivery view (ADR 0138 decision 11).
// Program, Channel, Layout, Playlist and the badge labels stay English in both languages.

export type { Tr };

export const trFor = (locale: AppLocale): Tr => (th, en) => (locale === "th" ? th : en);

/** The default of the pure text functions, so their checks read the Thai copy the PO approved. */
export const thai: Tr = (th) => th;

const MONTHS: Record<AppLocale, string[]> = {
  th: ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
};

/** "10:23" for today, else "15 ธ.ค. 10:23", in the Schedule's own zone (ADR 0128 §7). */
export function formatWhen(iso: string, tz: string, locale: AppLocale, now: Date): string {
  const at = utcToZonedParts(iso, tz);
  if (at.date === utcToZonedParts(now.toISOString(), tz).date) return at.time;
  const [, month, day] = at.date.split("-");
  return `${Number(day)} ${MONTHS[locale][Number(month) - 1]} ${at.time}`;
}

/** "20 ธ.ค. 2026 เวลา 09:00" — a start that is not today's, with its year. */
export function formatStart(iso: string, tz: string, locale: AppLocale): string {
  const at = utcToZonedParts(iso, tz);
  const [year, month, day] = at.date.split("-");
  const date = `${Number(day)} ${MONTHS[locale][Number(month) - 1]} ${year}`;
  return locale === "th" ? `${date} เวลา ${at.time}` : `${date} at ${at.time}`;
}

export function formatAgo(iso: string, now: Date, locale: AppLocale): string {
  const tr = trFor(locale);
  const seconds = Math.max(0, Math.round((now.getTime() - Date.parse(iso)) / 1000));
  if (seconds < 60) return tr(`${seconds} วินาทีที่แล้ว`, `${seconds}s ago`);
  if (seconds < 3600) return tr(`${Math.round(seconds / 60)} นาทีที่แล้ว`, `${Math.round(seconds / 60)}m ago`);
  if (seconds < 86400) return tr(`${Math.round(seconds / 3600)} ชั่วโมงที่แล้ว`, `${Math.round(seconds / 3600)}h ago`);
  return tr(`${Math.round(seconds / 86400)} วันที่แล้ว`, `${Math.round(seconds / 86400)}d ago`);
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

const FAILURE_TEXT: Record<FailureReason, [string, string]> = {
  decode_error: ["เปิดไฟล์ไม่ได้", "The file could not be decoded"],
  file_missing: ["ไม่พบไฟล์ในเครื่อง", "The file is missing from the screen"],
  file_corrupt: ["ไฟล์เสียหาย", "The file is corrupt"],
  playback_stalled: ["ภาพค้างระหว่างเล่น", "Playback stalled"],
  other: ["เล่นไม่ขึ้น", "It would not play"],
  publication_cancelled: ["Program ถูกจบก่อน", "The Program was ended"],
};

/** A failed play in words. Core keeps the Player's own message out of Playback Proof (ADR 0089 §5). */
export const failureText = (reason: FailureReason | null, locale: AppLocale): string =>
  trFor(locale)(...FAILURE_TEXT[reason ?? "other"]);
