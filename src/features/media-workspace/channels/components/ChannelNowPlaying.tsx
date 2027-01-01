"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { MediaThumb } from "@/components/ui/MediaThumb";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Skeleton } from "@/components/ui/Skeleton";
import type { Tr } from "@/lib/shell-tr";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../../publications/delivery-copy";
import type { NowNextOccurrence } from "../../publications/now-next";
import { elapsedPercent, formatClock, nextEntry, occurrenceStatus, type RowStatus } from "../../publications/now-next-view";
import {
  durationLabel,
  nowPlayingAllNames,
  nowPlayingName,
  nowPlayingRemaining,
  nowPlayingThumbnail,
  nowPlayingWindow,
} from "../now-playing";
import type { ChannelListItem } from "../types";
import type { NowNextFeed } from "../use-now-next-rows";

const TONE_COLOR = { success: "green", warning: "yellow", neutral: "zinc" } as const;

/** What the status word means for the person looking at the panel. */
function statusNote(label: RowStatus["label"], tr: Tr): string {
  if (label === "Live") return tr("เครื่องเล่นยืนยันแล้ว", "Confirmed by the Player");
  if (label === "Playback stale") {
    return tr(
      "เครื่องเล่นเคยยืนยัน แต่เงียบไปแล้ว จอจริงอาจไม่ตรงกับนี้",
      "The Player confirmed this earlier but has gone quiet. The screen may differ.",
    );
  }
  return tr(
    "ตามตารางควรเล่นอยู่ แต่เครื่องเล่นยังไม่ยืนยัน",
    "It should be playing now, but the Player has not confirmed it yet.",
  );
}

function Message({ children }: { children: ReactNode }) {
  return <p className="mt-2 text-sm text-muted-foreground">{children}</p>;
}

function Current({ occurrence, asOf, timezone, viaGroups, tr }: {
  occurrence: NowNextOccurrence;
  asOf: string;
  timezone: string;
  viaGroups: string[] | null;
  tr: Tr;
}) {
  const status = occurrenceStatus(occurrence);
  const cover = nowPlayingThumbnail(occurrence);
  const percent = elapsedPercent(occurrence, asOf);
  return (
    <div className="mt-2 flex flex-col gap-2">
      <MediaThumb
        url={cover ?? undefined}
        alt=""
        className="h-40 w-full rounded-xl"
      />
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          {nowPlayingAllNames(occurrence).map((name, index) => (
            <p
              key={`${index}-${name}`}
              title={name}
              className="truncate text-sm font-semibold text-foreground"
            >
              {name}
            </p>
          ))}
        </div>
        <Badge
          color={TONE_COLOR[status.tone]}
          variant="pill"
        >
          {status.label}
        </Badge>
      </div>
      <p className="text-xs text-muted-foreground">
        {statusNote(status.label, tr)}
        {cover && ` · ${tr("ภาพนี้คือภาพปก ไม่ใช่ภาพสด", "This is the cover, not a live picture")}`}
      </p>
      {percent !== null && (
        <ProgressBar
          value={percent}
          aria-label={tr("เวลาที่ผ่านไปของรอบนี้", "Time elapsed in this slot")}
        />
      )}
      <p className="flex justify-between gap-2 text-xs text-muted-foreground">
        <span>{nowPlayingWindow(occurrence, timezone, tr)}</span>
        <span>{nowPlayingRemaining(occurrence, tr)}</span>
      </p>
      {viaGroups && <p className="text-xs text-muted-foreground">via {viaGroups.join(", ")}</p>}
    </div>
  );
}

/** The panel's Now playing and Up next, in the words and rules of Now & Next (ADR 0143). */
export function ChannelNowPlaying({ channel, feed, viaGroups }: {
  channel: ChannelListItem;
  feed: NowNextFeed;
  viaGroups: string[] | null;
}) {
  const tr = trFor(useAppLocale());
  const { data, hasFailed, retry } = feed;
  const row = data?.rows.find((candidate) => candidate.channel?.id === channel.id);
  const next = row ? nextEntry(row) : null;

  const renderNow = () => {
    if (!channel.player) {
      return (
        <>
          <Message>
            {tr("Channel นี้ยังไม่มีเครื่องเล่น จึงยังเล่นอะไรไม่ได้", "This Channel has no Player, so nothing can play yet.")}
          </Message>
          <Link
            href={`/media-workspace/channels/${channel.id}/edit`}
            className="mt-1 inline-block text-xs font-medium text-primary hover:underline"
          >
            {tr("ไปหน้าแก้ไข Channel →", "Go to Edit Channel →")}
          </Link>
        </>
      );
    }
    if (channel.lifecycle !== "active") {
      return <Message>{tr("Channel นี้ยังไม่ Active จึงยังไม่เล่นอะไร", "This Channel is not Active, so nothing plays.")}</Message>;
    }
    if (!data) {
      if (!hasFailed) return <Skeleton className="mt-2 h-40 w-full rounded-xl" />;
      return (
        <div
          role="alert"
          className="mt-2 flex items-center justify-between gap-2"
        >
          <p className="text-sm text-error">{tr("โหลดข้อมูลการเล่นไม่สำเร็จ", "Could not load what is playing.")}</p>
          <Button
            variant="outline"
            className="px-2.5 py-1 text-xs"
            onClick={retry}
          >
            {tr("ลองใหม่", "Try again")}
          </Button>
        </div>
      );
    }
    if (!row?.current || row.current.publications.length === 0) {
      return <Message>{tr("ตอนนี้ไม่มี Program เล่น", "No Program is playing now")}</Message>;
    }
    return (
      <Current
        occurrence={row.current}
        asOf={data.as_of}
        timezone={data.display_timezone}
        viaGroups={viaGroups}
        tr={tr}
      />
    );
  };

  return (
    <>
      <div className="mt-4 border-t border-border pt-4">
        <div className="flex items-center justify-between">
          <h3 className="text-2xs font-bold uppercase tracking-wide text-muted-foreground">
            {tr("กำลังเล่น", "Now playing")}
          </h3>
          <Link
            href={`/media-workspace/now-next?channel=${channel.id}`}
            className="text-xs font-medium text-primary hover:underline"
          >
            {tr("เปิดใน Now & Next →", "Open in Now & Next →")}
          </Link>
        </div>
        {renderNow()}
        {data && hasFailed && (
          <p
            role="status"
            className="mt-2 text-xs text-warning"
          >
            {tr("อัปเดตไม่สำเร็จ แสดงข้อมูลเมื่อ", "Could not refresh. Showing data from")}{" "}
            {formatClock(data.as_of, data.display_timezone)}
          </p>
        )}
      </div>

      {data && next && (
        <div className="mt-4 border-t border-border pt-4">
          <h3 className="text-2xs font-bold uppercase tracking-wide text-muted-foreground">{tr("ถัดไป", "Up next")}</h3>
          {next.kind === "continues" ? (
            <Message>{tr("เล่นต่อเนื่อง ไม่มีเวลาจบ", "Keeps playing, with no end time")}</Message>
          ) : (
            <div className="mt-2 flex items-center gap-3 rounded-xl bg-muted px-3 py-2.5 text-xs">
              <span className="font-semibold text-foreground">{formatClock(next.occurrence.opens_at, data.display_timezone)}</span>
              <span className="min-w-0 flex-1 truncate font-medium text-foreground">{nowPlayingName(next.occurrence)}</span>
              <span className="shrink-0 text-muted-foreground">
                {tr("อีก", "in")} {durationLabel((Date.parse(next.occurrence.opens_at) - Date.parse(data.as_of)) / 1000, tr)}
              </span>
            </div>
          )}
        </div>
      )}
    </>
  );
}
