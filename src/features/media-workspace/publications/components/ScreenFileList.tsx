"use client";

import { useState } from "react";
import type { AppLocale } from "@/lib/app-locale";
import { Button } from "@/components/ui/Button";
import { SearchIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { formatBytes, formatWhen, trFor } from "../delivery-copy";
import {
  COLLAPSED_FILES,
  filterFiles,
  isOnScreen,
  isProblemFile,
  LONG_FILE_LIST,
  type ScreenFile,
} from "../delivery-files";

function FileLine({ file, tz, locale, now }: { file: ScreenFile; tz: string; locale: AppLocale; now: Date }) {
  const tr = trFor(locale);
  const size = file.sizeBytes ? formatBytes(file.sizeBytes) : null;
  const when = (iso: string) => formatWhen(iso, tz, locale, now);
  const [text, tone] =
    file.state === "download-failed"
      ? [file.error ?? tr("โหลดไม่สำเร็จ", "Download failed"), "text-error"]
      : file.state === "playing-failed" && file.proof
        ? [tr(`เล่นไม่ขึ้น ${when(file.proof.at)}`, `Would not play ${when(file.proof.at)}`), "text-error"]
        : file.state === "downloading"
          ? [tr("กำลังโหลด", "Downloading"), "text-in-progress"]
          : file.proof?.outcome === "played"
            ? [tr(`เล่นล่าสุด ${when(file.proof.at)}`, `Last played ${when(file.proof.at)}`), "text-success"]
            : [tr("ได้ไฟล์แล้ว", "Received"), "text-success"];
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-4 border-t border-border py-2 text-sm">
      <span className="min-w-0 break-all text-foreground">{file.name}</span>
      <span className={cn("text-xs", tone)}>{[file.state === "download-failed" ? null : size, text].filter(Boolean).join(" · ")}</span>
    </li>
  );
}

/** The files a screen reports, problems first. Past `LONG_FILE_LIST` it shows a few and a button for the rest,
 *  which opens a scrolling list with a name search and a problem filter (ADR 0138 decision 14). */
export function ScreenFileList({
  files,
  needed,
  tz,
  locale,
  now,
}: {
  files: ScreenFile[];
  needed: number | null;
  tz: string;
  locale: AppLocale;
  now: Date;
}) {
  const tr = trFor(locale);
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [onlyProblems, setOnlyProblems] = useState(false);
  if (files.length === 0) return null;

  const isLong = files.length > LONG_FILE_LIST;
  const problems = files.filter(isProblemFile).length;
  const onScreen = files.filter(isOnScreen).length;
  const shown = !isLong ? files : isOpen ? filterFiles(files, query, onlyProblems) : files.slice(0, COLLAPSED_FILES);
  const chip = (active: boolean) =>
    cn(
      "rounded-full border px-3 py-1 text-xs font-medium",
      active ? "border-primary bg-accent text-primary" : "border-border text-muted-foreground hover:bg-muted",
    );

  return (
    <div>
      <p className="mb-1 text-sm font-semibold text-foreground">
        {tr(`ไฟล์ในเครื่อง ${onScreen} จาก ${needed ?? files.length}`, `Files on the screen ${onScreen} of ${needed ?? files.length}`)}
      </p>
      {isLong && isOpen && (
        <div className="mb-2 flex flex-col gap-2">
          <label className="flex items-center gap-2 rounded-lg border border-border bg-muted px-3 py-2 text-sm">
            <SearchIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={tr("ค้นหาชื่อไฟล์", "Search file names")}
              aria-label={tr("ค้นหาชื่อไฟล์", "Search file names")}
              className="w-full bg-transparent text-foreground outline-none placeholder:text-muted-foreground"
            />
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              aria-pressed={!onlyProblems}
              onClick={() => setOnlyProblems(false)}
              className={chip(!onlyProblems)}
            >
              {tr(`ทั้งหมด ${files.length}`, `All ${files.length}`)}
            </button>
            <button
              type="button"
              aria-pressed={onlyProblems}
              onClick={() => setOnlyProblems(true)}
              className={chip(onlyProblems)}
            >
              {tr(`มีปัญหา ${problems}`, `Problems ${problems}`)}
            </button>
          </div>
        </div>
      )}
      <ul className={cn(isLong && isOpen && "max-h-72 overflow-y-auto pr-3")}>
        {shown.map((file) => (
          <FileLine
            key={file.id}
            file={file}
            tz={tz}
            locale={locale}
            now={now}
          />
        ))}
      </ul>
      {isLong && (
        <Button
          variant="outline"
          className="mt-2 w-full"
          onClick={() => setIsOpen((open) => !open)}
        >
          {isOpen ? tr("แสดงน้อยลง", "Show fewer") : tr(`ดูทั้งหมด ${files.length} ไฟล์`, `See all ${files.length} files`)}
        </Button>
      )}
    </div>
  );
}
