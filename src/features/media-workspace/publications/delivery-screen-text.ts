import type { AppLocale } from "@/lib/app-locale";
import { formatAgo, formatWhen, trFor } from "./delivery-copy.ts";
import { filesCompleteAt, hasFiles, screenDownload } from "./delivery-download.ts";
import { fileCount, lastPlayed, type ProgramFile, type ProofIndex } from "./delivery-files.ts";
import { downloadPercent, type ScreenRow } from "./delivery-progress.ts";
import { showsText } from "./outranking.ts";

export type ScreenText = { label: string; sub: string };

/** The two lines of a screen's row: its status in words, then what backs it up (ADR 0138 decisions 2, 12). */
export function screenText(
  row: ScreenRow,
  known: ProgramFile[] | null,
  proof: ProofIndex | null,
  tz: string,
  locale: AppLocale,
  now: Date,
): ScreenText {
  const tr = trFor(locale);
  const { target, code } = row;
  const when = (iso: string) => formatWhen(iso, tz, locale, now);
  const n = fileCount(target, known);
  const files = n ? tr(`สื่อ ${n} ไฟล์`, n === 1 ? "1 file" : `${n} files`) : null;
  const hasAll = n ? tr(`ได้ครบ ${n} ไฟล์`, n === 1 ? "Has the file" : `Has all ${n} files`) : tr("ได้รับงานแล้ว", "Has the job");
  const since = target.last_heartbeat_at ? when(target.last_heartbeat_at) : null;
  const download = screenDownload(row);
  const filePercent = downloadPercent(target);
  const completeAt = filesCompleteAt(target);
  const played = lastPlayed(proof, target.device_id);
  const failed = row.failedFiles[0];
  const lost = since ? tr(`ขาดการติดต่อตั้งแต่ ${since}`, `Offline since ${since}`) : tr("ขาดการติดต่อ", "Offline");

  const arrived = download && tr(`ได้แล้ว ${download.filesDone} จาก ${download.filesTotal} ไฟล์`, `${download.filesDone} of ${download.filesTotal} files`);
  const reported = target.player_status_at ? tr(`จอรายงานเมื่อ ${formatAgo(target.player_status_at, now, locale)}`, `Screen reported ${formatAgo(target.player_status_at, now, locale)}`) : null;

  const text: Record<ScreenRow["code"], [string, (string | null)[]]> = {
    playing: download
      ? [tr(`เล่นอยู่ · โหลดไฟล์แล้ว ${download.percent}%`, `Playing · ${download.percent}% downloaded`), [arrived, reported]]
      : [
          tr("เล่นอยู่", "Playing"),
          [files, played ? tr(`ล่าสุด ${played.title} เมื่อ ${when(played.at)}`, `Latest ${played.title} at ${when(played.at)}`) : target.acked_at ? tr(`ยืนยันเมื่อ ${when(target.acked_at)}`, `Confirmed ${when(target.acked_at)}`) : null],
        ],
    "file-failed": [
      download
        ? tr(`เล่นไม่ขึ้น ${row.failedFiles.length} ไฟล์ · โหลดไฟล์แล้ว ${download.percent}%`, `${row.failedFiles.length} will not play · ${download.percent}% downloaded`)
        : tr(`ได้ไฟล์ครบ แต่เล่นไม่ขึ้น ${row.failedFiles.length} ไฟล์`, `Has the files, but ${row.failedFiles.length} will not play`),
      [arrived ?? files, failed ? tr(`${failed.title} เมื่อ ${when(failed.at)}`, `${failed.title} at ${when(failed.at)}`) : null],
    ],
    outranked: [
      target.outranked_by ? showsText(target.outranked_by, tz, locale, now) : "",
      [
        target.outranked_by?.is_more_important ? tr("Program นั้นสำคัญกว่า", "That Program is more important") : tr("Program นั้นสำคัญเท่ากัน แต่ Publish ทีหลัง", "That Program is as important, but published later"),
        hasFiles(target) ? hasAll : null,
      ],
    ],
    starting: [
      tr("ได้ไฟล์แล้ว กำลังเริ่มเล่น", "Has the files, starting"),
      [n ? hasAll : null, target.acked_at ? formatAgo(target.acked_at, now, locale) : null],
    ],
    downloading: download
      ? [
          tr(`กำลังดาวน์โหลด ${download.percent}%`, `Downloading ${download.percent}%`),
          [arrived, reported],
        ]
      : [
          tr("กำลังดาวน์โหลด", "Downloading"),
          [files, filePercent !== null ? tr(`ไฟล์ที่กำลังโหลด ${filePercent}%`, `Current file ${filePercent}%`) : null],
        ],
    waiting: [tr("รอจอรับงาน", "Waiting for the screen"), [files, tr("จอออนไลน์อยู่", "Screen is online")]],
    "not-due": [tr("ยังไม่ถึงเวลา จอจะรับไฟล์เมื่อถึงเวลาเล่น", "Not due yet, it takes the files at its start time"), [files, tr("จอออนไลน์อยู่", "Screen is online")]],
    ready: [
      tr("พร้อมแล้ว รอเวลาเล่น", "Ready, waiting for its time"),
      [completeAt ? tr(`${hasAll} เมื่อ ${when(completeAt)}`, `${hasAll} at ${when(completeAt)}`) : hasAll],
    ],
    reconnecting: [
      lost,
      hasFiles(target)
        ? [hasAll, tr("ไม่ต้อง Publish ใหม่", "no need to Publish again")]
        : [tr("จะรับไฟล์เองเมื่อกลับมาออนไลน์ ไม่ต้อง Publish ใหม่", "It takes the files when back online, no need to Publish again")],
    ],
    unconfirmed: [lost, [target.acked_at ? tr(`เคยยืนยันว่าเล่นเมื่อ ${when(target.acked_at)}`, `Confirmed playing at ${when(target.acked_at)}`) : null]],
    error: [tr("ดาวน์โหลดไม่สำเร็จ", "Download failed"), [files, target.updated_at ? when(target.updated_at) : null]],
    finished: [tr("เล่นจบแล้ว", "Finished"), [files, target.acked_at ? tr(`ยืนยันเมื่อ ${when(target.acked_at)}`, `Confirmed ${when(target.acked_at)}`) : null]],
    missed: [tr("ไม่ได้เล่นก่อน Program จบ", "Did not play before it ended"), [files]],
  };
  const [label, sub] = text[code];
  return { label, sub: sub.filter(Boolean).join(" · ") };
}
