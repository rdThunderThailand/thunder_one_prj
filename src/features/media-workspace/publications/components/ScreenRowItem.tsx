"use client";

import { useState } from "react";
import type { AppLocale } from "@/lib/app-locale";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ChevronDownIcon, ChevronUpIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { isOld, rowPicture, type CaptureEntry, type PlaceholderReason } from "../../channel-captures/capture";
import { askProblem, CaptureImage, CaptureRequestButton } from "../../channel-captures/CapturePicture";
import type { Ask } from "../../channel-captures/use-channel-captures";
import { formatWhen, trFor, type Tr } from "../delivery-copy";
import { screenDownload } from "../delivery-download";
import { fileCount, type ProgramFile, type ProofIndex } from "../delivery-files";
import { canRetryScreen, isOffline, type ScreenContext, type ScreenRow } from "../delivery-progress";
import { screenText } from "../delivery-screen-text";
import { TONE_DOT, TONE_TEXT } from "../delivery-tone";
import { detailCopy } from "../detail-copy";
import { DownloadBar } from "./DownloadBar";
import { ScreenRowDetail } from "./ScreenRowDetail";

const emptyText = (reason: PlaceholderReason, tr: Tr) =>
  ({
    sending: tr("กำลังส่งออกสื่อ", "Sending media"),
    "not-due": tr("ยังไม่ถึงเวลาเล่น", "Not time to play yet"),
    "wait-online": tr("รอจอออนไลน์", "Waiting for the screen"),
    "send-failed": tr("ส่งไม่สำเร็จ", "Sending failed"),
    "no-image": tr("ยังไม่มีภาพ", "No picture yet"),
  })[reason];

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
  captureEntry,
  ask,
  onCapture,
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
  captureEntry: CaptureEntry | undefined;
  ask: Ask | undefined;
  onCapture: (channelId: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const copy = detailCopy(locale);
  const text = screenText(row, known, proof, tz, locale, now);
  const download = screenDownload(row);
  const Chevron = isOpen ? ChevronUpIcon : ChevronDownIcon;
  const detailId = `screen-${row.target.device_id}`;
  const tr = trFor(locale);
  const isOnline = !isOffline(row.target);
  const entry = captureEntry?.device_id === row.target.device_id ? captureEntry : undefined;
  const picture = rowPicture(row.code, entry, row.programId, isOnline);
  const problem = picture && askProblem(ask, tr);
  const channelId = picture && picture.isButtonEnabled !== null ? row.channelId : null;
  const canRetry = canRetryScreen(row.code, ctx);

  return (
    <li className="border-t border-border py-3 first:border-t-0">
      <div className={cn("flex items-start gap-2", picture && "flex-wrap")}>
        {picture && (
          <CaptureImage
            capture={picture.capture}
            emptyText={picture.reason ? emptyText(picture.reason, tr) : ""}
            className="aspect-video w-28 shrink-0"
            tr={tr}
          />
        )}
        <div className={cn("min-w-0 flex-1", picture && "basis-40")}>
          <button
            type="button"
            aria-expanded={isOpen}
            aria-controls={detailId}
            onClick={() => setIsOpen((open) => !open)}
            className="flex w-full min-w-0 items-center gap-3 text-left"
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
                    <DownloadBar
                      value={download.percent}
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
          {picture?.capture && (
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <span>
                {tr("ภาพถ่ายเมื่อ", "Picture taken")} {formatWhen(picture.capture.captured_at, tz, locale, now)}
              </span>
              {entry && isOld(picture.capture, entry.capture_interval_seconds, isOnline, now.getTime()) && (
                <Badge
                  color="yellow"
                  variant="pill"
                >
                  {tr("ภาพเก่า", "Old picture")}
                </Badge>
              )}
              {picture.isNotThisProgram && (
                <span>{tr("ตอนถ่าย จอไม่ได้เล่น Program นี้", "The screen was not playing this Program")}</span>
              )}
            </p>
          )}
          {problem && (
            <p
              role="status"
              className="mt-1 text-xs text-warning"
            >
              {problem}
            </p>
          )}
        </div>
        {/* No empty box: its gap would move the chevron of a row without buttons. */}
        {(channelId || canRetry) && (
          <div className="ml-auto flex gap-2">
            {channelId && (
              <CaptureRequestButton
                ask={ask}
                isEnabled={picture?.isButtonEnabled === true}
                onRequest={() => onCapture(channelId)}
                tr={tr}
              />
            )}
            {canRetry && (
              <Button
                size="sm"
                onClick={() => onRetry(row.target.device_id)}
                disabled={isRetrying}
              >
                {isRetrying ? copy.retrying : copy.retry}
              </Button>
            )}
          </div>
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
