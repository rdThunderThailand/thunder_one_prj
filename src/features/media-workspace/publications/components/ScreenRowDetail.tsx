"use client";

import type { ReactNode } from "react";
import type { AppLocale } from "@/lib/app-locale";
import { failureText, formatBytes, formatWhen, trFor } from "../delivery-copy";
import { filesCompleteAt, isDownloading, screenDownload } from "../delivery-download";
import { screenFiles, type ProgramFile, type ProofIndex } from "../delivery-files";
import { downloadPercent, type ScreenRow } from "../delivery-progress";
import { ScreenFileList } from "./ScreenFileList";

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm font-semibold text-foreground">{children}</dd>
    </div>
  );
}

/** What the player already reports, for one screen; checksums and Asset IDs stay folded (ADR 0138 decision 13). */
export function ScreenRowDetail({
  row,
  known,
  proof,
  needed,
  tz,
  locale,
  now,
}: {
  row: ScreenRow;
  known: ProgramFile[] | null;
  proof: ProofIndex | null;
  needed: number | null;
  tz: string;
  locale: AppLocale;
  now: Date;
}) {
  const tr = trFor(locale);
  const { target, code } = row;
  const download = screenDownload(row);
  const files = screenFiles(target, known, proof?.get(target.device_id) ?? []);
  const clock = (iso: string | null | undefined) => (iso ? formatWhen(iso, tz, locale, now) : null);
  // The player's own words are shown as sent; a file that will not play gets a plain reason.
  const reason =
    code === "error"
      ? target.error_message
      : code === "file-failed" && row.failedFiles[0]
        ? `${row.failedFiles[0].title}: ${failureText(row.failedFiles[0].failureReason, locale)}`
        : null;
  const free = target.storage_free_bytes != null ? formatBytes(target.storage_free_bytes) : null;
  const heartbeat = clock(target.last_heartbeat_at);
  const first: [string, string | null][] =
    isDownloading(row)
      ? [
          // A Player too old to send `download` acknowledges once per file, a newer one once per Program.
          [
            target.status === "playing"
              ? tr("ยืนยันว่าเล่นเมื่อ", "Confirmed playing")
              : download
                ? tr("เริ่มโหลดเมื่อ", "Download started")
                : tr("เริ่มไฟล์นี้เมื่อ", "Started this file"),
            clock(target.acked_at),
          ],
          [tr("จอรายงานล่าสุด", "Screen reported"), download || downloadPercent(target) !== null ? clock(target.player_status_at) : null],
        ]
      : code === "error"
        ? [
            [tr("ลองส่งใหม่แล้ว", "Retried"), tr(`${target.retry_count ?? 0} ครั้ง`, target.retry_count === 1 ? "once" : `${target.retry_count ?? 0} times`)],
            [tr("ติดต่อล่าสุด", "Last contact"), heartbeat],
          ]
        : [
            [tr("ไฟล์ครบเมื่อ", "Files complete"), code === "waiting" || code === "not-due" ? null : clock(filesCompleteAt(target))],
            [tr("ติดต่อล่าสุด", "Last contact"), heartbeat],
          ];
  const stats = [...first, [tr("พื้นที่ว่างในเครื่อง", "Free space on the screen"), free] as [string, string | null]].filter(
    (entry): entry is [string, string] => entry[1] !== null,
  );

  if (!reason && !download?.bytes && files.length === 0 && stats.length === 0) {
    return (
      <p className="border-t border-border pt-4 text-sm text-muted-foreground">
        {tr("จอนี้ยังไม่เคยส่งข้อมูลมา จะแสดงรายละเอียดเมื่อจอเชื่อมต่อ", "This screen has not sent any data yet. Details appear once it connects.")}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4 border-t border-border pt-4">
      {reason && (
        <div className="rounded-lg bg-error-muted px-4 py-3">
          <p className="text-sm font-semibold text-error">{tr("สาเหตุที่จอแจ้ง", "Reported by the screen")}</p>
          <p className="mt-0.5 break-words text-sm text-foreground">{reason}</p>
        </div>
      )}
      {download?.bytes && (
        <p className="text-sm font-semibold text-foreground">
          {tr(
            `โหลดแล้ว ${formatBytes(download.bytes.done)} จาก ${formatBytes(download.bytes.total)}`,
            `Downloaded ${formatBytes(download.bytes.done)} of ${formatBytes(download.bytes.total)}`,
          )}
        </p>
      )}
      <ScreenFileList
        files={files}
        needed={needed}
        tz={tz}
        locale={locale}
        now={now}
      />
      {stats.length > 0 && (
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {stats.map(([label, value]) => (
            <Stat
              key={label}
              label={label}
            >
              {value}
            </Stat>
          ))}
        </dl>
      )}
      {files.length > 0 && (
        <details className="text-xs text-muted-foreground">
          <summary className="cursor-pointer font-medium text-foreground">{tr("รายละเอียดทางเทคนิค", "Technical details")}</summary>
          <ul className="mt-2 flex flex-col gap-2">
            {Object.entries(target.file_statuses ?? {}).map(([assetId, entry]) => (
              <li
                key={assetId}
                className="break-all rounded border border-border bg-card p-2"
              >
                <div>Asset: {assetId}</div>
                <div>
                  {entry.status}
                  {entry.delivery_attempt ? ` · attempt ${entry.delivery_attempt}` : ""}
                  {entry.verified !== undefined ? ` · checksum ${entry.checksum == null ? "n/a" : entry.verified ? "ok" : "mismatch"}` : ""}
                </div>
                {entry.checksum && <div>Checksum: {entry.checksum}</div>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
