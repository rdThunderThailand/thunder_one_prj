import type { AppLocale } from "@/lib/app-locale";
import { trFor } from "./delivery-copy.ts";
import type { ScreenRow, ScreenStatusCode } from "./delivery-progress.ts";
import type { PublicationDeliveryTarget } from "./types/index.ts";

// How far the files are on their way to the screens, from what each Player reports (ADR 0141 decision 5).

export type ScreenDownload = {
  percent: number;
  filesDone: number;
  filesTotal: number;
  /** Null when the Player could not tell the size of every file; the percent then counts files. */
  bytes: { done: number; total: number } | null;
};

const isCount = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0;

/** Core passes on what the Player sent, so every number is checked. */
function reportedDownload(target: PublicationDeliveryTarget): ScreenDownload | null {
  const { files_done: filesDone, files_total: filesTotal, bytes_done: done, bytes_total: total } = target.download ?? {};
  if (!isCount(filesDone) || !isCount(filesTotal) || filesTotal === 0 || filesDone > filesTotal) return null;
  const bytes = isCount(done) && isCount(total) && total > 0 ? { done: Math.min(done, total), total } : null;
  const percent = Math.floor(bytes ? (bytes.done * 100) / bytes.total : (filesDone * 100) / filesTotal);
  return { percent, filesDone, filesTotal, bytes };
}

/** The screen has every file. `playing` alone does not say so: a Player plays from its first file on, while the rest
 *  still download. */
export function hasFiles(target: PublicationDeliveryTarget): boolean {
  if (target.status !== "playing") return target.status === "delivered";
  const download = reportedDownload(target);
  return !download || download.filesDone === download.filesTotal;
}

/** When the screen had every file: the Player sends one report once all are down. The target's own `acked_at` moves with
 *  every later `playing`, so without a report the time of a playing screen is unknown. */
export function filesCompleteAt(target: PublicationDeliveryTarget): string | null {
  const reports = Object.values(target.file_statuses ?? {}).filter((file) => file.reported_at);
  const last = reports.map((file) => file.acked_at).sort().at(-1);
  return last ?? (target.status === "delivered" ? (target.acked_at ?? null) : null);
}

/** Files of this Program are on their way to the screen, whether or not it already plays. */
export const isDownloading = ({ code, target }: ScreenRow): boolean =>
  code === "downloading" || ((code === "playing" || code === "file-failed") && !hasFiles(target));

/** What a downloading screen has of this Program. */
export const screenDownload = (row: ScreenRow): ScreenDownload | null => (isDownloading(row) ? reportedDownload(row.target) : null);

export type ProgramBar = {
  percent: number;
  /** Screens the percent leaves out, by reason. */
  offline: number;
  failed: number;
  notDue: number;
  outranked: number;
  /** The last percent of each downloading screen, by device id, for a poll that comes without one. */
  last: Record<string, number>;
};

/** The mean of the screens, or null for no bar. It starts once every downloading screen has a number; `previous` keeps
 *  it from there until every counted screen has confirmed its files, so it never reads 100. */
export function programBar(rows: ScreenRow[], previous: ProgramBar | null): ProgramBar | null {
  const count = (...codes: ScreenStatusCode[]) => rows.filter((row) => codes.includes(row.code)).length;
  const downloading = rows.filter(isDownloading);
  const waiting = count("waiting");
  const done = rows.filter((row) => ["starting", "ready", "playing", "file-failed"].includes(row.code) && !isDownloading(row)).length;
  if (downloading.length + waiting === 0) return null;
  // Only waiting screens: just published, nothing is on its way yet.
  if (downloading.length + done === 0) return null;
  if (!previous && (downloading.length === 0 || downloading.some((row) => !screenDownload(row)))) return null;

  const last = Object.fromEntries(
    downloading.map((row) => {
      const id = row.target.device_id;
      return [id, screenDownload(row)?.percent ?? previous?.last[id] ?? 0];
    }),
  );
  const sum = Object.values(last).reduce((total, percent) => total + percent, done * 100);
  return {
    percent: Math.min(99, Math.floor(sum / (downloading.length + waiting + done))),
    offline: count("unconfirmed", "reconnecting"),
    failed: count("error"),
    notDue: count("not-due"),
    outranked: count("outranked"),
    last,
  };
}

export function programBarText({ percent, offline, failed, notDue, outranked }: ProgramBar, locale: AppLocale): { label: string; note: string | null } {
  const tr = trFor(locale);
  const leftOut = [
    offline > 0 && tr(`${offline} จอที่ขาดการติดต่อ`, `${offline} offline`),
    failed > 0 && tr(`${failed} จอที่โหลดไม่สำเร็จ`, `${failed} failed`),
    notDue > 0 && tr(`${notDue} จอที่ยังไม่ถึงเวลา`, `${notDue} not due yet`),
    outranked > 0 && tr(`${outranked} จอที่เล่น Program อื่นอยู่`, `${outranked} showing another Program`),
  ].filter(Boolean);
  return {
    label: tr(`ไฟล์ลงจอแล้ว ${percent}%`, `${percent}% of the files are on the screens`),
    note: leftOut.length > 0 ? tr(`ไม่รวม ${leftOut.join(", ")}`, `Not counting ${leftOut.join(", ")}`) : null,
  };
}
