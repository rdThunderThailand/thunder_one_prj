"use client";

import { Badge } from "@/components/ui/Badge";
import { useAppLocale } from "@/lib/use-app-locale";
import type { MediaAsset, TranscodeStatus } from "@/types/domain";
import { ReadinessBadge } from "../assets/components/ReadinessBadge";
import { trFor } from "../publications/delivery-copy";
import { isUnready } from "./unready-files";

/** Why Publish Changes is locked, file by file. A file that finishes stays listed as ready, so the person
 *  waiting sees what happened. */
export function UnreadyFilesNotice({
  files,
  transcodes,
  onGoToFile,
}: {
  files: MediaAsset[];
  transcodes: Record<string, TranscodeStatus>;
  /** Shows the file in the editor, where it can be replaced. */
  onGoToFile?: (assetId: string) => void;
}) {
  const tr = trFor(useAppLocale());
  if (files.length === 0) return null;
  const waiting = files.filter(isUnready);
  const isRefused = waiting.some((file) => file.status === "failed");

  return (
    <div className="rounded-lg border border-border bg-muted px-3 py-2">
      <p role="status" className="text-sm font-semibold text-foreground">
        {waiting.length > 0
          ? tr("ยังเผยแพร่ไม่ได้ เพราะไฟล์ยังไม่พร้อม", "These files are not ready, so you can't publish yet.")
          : tr("ไฟล์พร้อมแล้ว กด Publish Changes ได้เลย", "The files are ready. You can publish now.")}
      </p>
      <ul className="mt-2 max-h-40 space-y-1.5 overflow-y-auto">
        {files.map((file) => (
          <li key={file.id} className="flex items-center gap-2 text-xs">
            <span className="min-w-0 flex-1 truncate text-foreground">{file.title ?? file.file?.original_filename}</span>
            {file.status === "failed" && onGoToFile && (
              <button type="button" onClick={() => onGoToFile(file.id)} className="shrink-0 font-medium text-primary hover:underline">
                {tr("ไปที่สื่อ", "Go to file")}
              </button>
            )}
            {isUnready(file) ? (
              <ReadinessBadge asset={file} transcode={transcodes[file.id]} className="shrink-0" />
            ) : (
              <Badge variant="success" className="shrink-0">{tr("พร้อมแล้ว", "Ready")}</Badge>
            )}
          </li>
        ))}
      </ul>
      {waiting.length > 0 && (
        <p className="mt-2 text-xs text-muted-foreground">
          {isRefused
            ? tr("เปลี่ยนไฟล์ที่ใช้ไม่ได้เป็นไฟล์อื่นก่อน แล้วค่อยเผยแพร่", "Replace the files that can't be used, then publish.")
            : tr("พอแปลงเสร็จ ปุ่มจะกดได้เอง ถ้าไม่อยากรอให้เอาไฟล์ออกก่อน", "The button unlocks when the conversion ends. To publish now, remove the file.")}
        </p>
      )}
    </div>
  );
}
