"use client";

import { Badge } from "@/components/ui/Badge";
import { useAppLocale } from "@/lib/use-app-locale";
import type { ChannelListItem } from "../channels/types";
import { formatWhen, trFor } from "../publications/delivery-copy";
import { DEFAULT_TIMEZONE } from "../publications/schedule";
import { isOld, pictureOf } from "./capture";
import { askProblem, CaptureImage, CaptureRequestButton } from "./CapturePicture";
import { useChannelCaptures } from "./use-channel-captures";

/** The Channel panel's own section for the Player's picture; nothing for a Player that cannot send one. */
export function ChannelCaptureSection({ channel, timezone = DEFAULT_TIMEZONE }: {
  channel: ChannelListItem;
  timezone?: string;
}) {
  const locale = useAppLocale();
  const tr = trFor(locale);
  const { entries, readAt, asks, request } = useChannelCaptures(channel.player ? [channel.id] : []);
  const entry = entries.get(channel.id);
  // A picture from the Player this Channel had before is not this screen.
  if (!entry?.is_supported || entry.device_id !== channel.player?.id) return null;

  const capture = pictureOf(entry);
  const isOnline = channel.health !== "offline";
  const interval = entry.capture_interval_seconds;
  const ask = asks.get(channel.id);
  const problem = askProblem(ask, tr);
  const taken = capture && formatWhen(capture.captured_at, timezone, locale, new Date(readAt));
  const caption = [
    taken && tr(`ถ่ายเมื่อ ${taken}`, `Taken ${taken}`),
    interval > 0 ? tr(`ถ่ายทุก ${interval / 60} นาที`, `Every ${interval / 60} minutes`) : tr("ไม่ถ่ายเอง", "No automatic pictures"),
  ];

  return (
    <div className="mt-4 border-t border-border pt-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-2xs font-bold uppercase tracking-wide text-muted-foreground">
          {tr("ภาพจาก Player", "Picture from the Player")}
        </h3>
        <CaptureRequestButton
          ask={ask}
          isEnabled={isOnline}
          onRequest={() => request(channel.id)}
          tr={tr}
        />
      </div>
      <CaptureImage
        capture={capture}
        emptyText={tr("ยังไม่มีภาพ", "No picture yet")}
        className="h-40 w-full"
        tr={tr}
      />
      <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span>{caption.filter(Boolean).join(" · ")}</span>
        {capture && isOld(capture, interval, isOnline, readAt) && (
          <Badge
            color="yellow"
            variant="pill"
          >
            {tr("ภาพเก่า", "Old picture")}
          </Badge>
        )}
      </p>
      {problem && (
        <p
          role="status"
          className="mt-1 text-xs text-warning"
        >
          {problem}
        </p>
      )}
    </div>
  );
}
