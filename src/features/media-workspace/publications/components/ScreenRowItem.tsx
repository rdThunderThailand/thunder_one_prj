"use client";

import { useState } from "react";
import type { AppLocale } from "@/lib/app-locale";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ChevronDownIcon, ChevronUpIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { screenDownload } from "../delivery-download";
import { fileCount, type ProgramFile, type ProofIndex } from "../delivery-files";
import { canRetryScreen, type ScreenContext, type ScreenRow } from "../delivery-progress";
import { screenText } from "../delivery-screen-text";
import { TONE_DOT, TONE_TEXT } from "../delivery-tone";
import { detailCopy } from "../detail-copy";
import { ScreenRowDetail } from "./ScreenRowDetail";

/** One screen: the Channel the operator chose with the player under it, its status and what backs it up. Opens for more. */
export function ScreenRowItem({
  row,
  known,
  proof,
  ctx,
  tz,
  locale,
  now,
  isRetrying,
  onRetry,
}: {
  row: ScreenRow;
  known: ProgramFile[] | null;
  proof: ProofIndex | null;
  ctx: ScreenContext;
  tz: string;
  locale: AppLocale;
  now: Date;
  isRetrying: boolean;
  onRetry: (deviceId: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const copy = detailCopy(locale);
  const text = screenText(row, known, proof, tz, locale, now);
  const download = screenDownload(row);
  const Chevron = isOpen ? ChevronUpIcon : ChevronDownIcon;
  const detailId = `screen-${row.target.device_id}`;

  return (
    <li className="border-t border-border py-3 first:border-t-0">
      <div className="flex items-start gap-2">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={detailId}
          onClick={() => setIsOpen((open) => !open)}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-start sm:gap-6">
            <span className="min-w-0 sm:w-2/5">
              <span className="block break-words text-sm font-semibold text-foreground">{row.name}</span>
              {row.playerName && <span className="block break-words text-xs text-muted-foreground">{row.playerName}</span>}
            </span>
            <span className="flex min-w-0 flex-1 items-start gap-2">
              <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", TONE_DOT[row.tone])} />
              <span className="min-w-0 flex-1">
                <span className={cn("block text-sm font-semibold", TONE_TEXT[row.tone])}>{text.label}</span>
                {download && (
                  // The label above already says the percent.
                  <ProgressBar
                    value={download.percent}
                    color="in-progress"
                    className="my-1.5"
                    aria-hidden
                  />
                )}
                {text.sub && <span className="block break-words text-xs text-muted-foreground">{text.sub}</span>}
              </span>
            </span>
          </span>
          <Chevron className="h-4 w-4 shrink-0 text-muted-foreground" />
        </button>
        {canRetryScreen(row.code, ctx) && (
          <Button
            size="sm"
            onClick={() => onRetry(row.target.device_id)}
            disabled={isRetrying}
          >
            {isRetrying ? copy.retrying : copy.retry}
          </Button>
        )}
      </div>
      {isOpen && (
        <div
          id={detailId}
          className="mt-3"
        >
          <ScreenRowDetail
            row={row}
            known={known}
            proof={proof}
            needed={fileCount(row.target, known)}
            tz={tz}
            locale={locale}
            now={now}
          />
        </div>
      )}
    </li>
  );
}
