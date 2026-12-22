"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ExpandIcon, MoreIcon, PlayIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/Button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup,
  DropdownMenuRadioItem, DropdownMenuTrigger,
} from "@/components/ui/lovable/dropdown-menu";
import { formatDuration } from "@/features/media-workspace/playlists/duration";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../publications/delivery-copy";

const SPEED_OPTIONS = [1, 2, 3];

export function PreviewControls({
  conflictCount, geometryControls, timeSeconds, timelineSeconds, muted, playing, speed,
  isFullscreen, placement = "panel",
  portalContainer, onTimeline, onPlaying, onSpeed, onMuted, onFullscreen,
}: {
  conflictCount: number;
  geometryControls: ReactNode;
  timeSeconds: number;
  timelineSeconds: number;
  muted: boolean;
  playing: boolean;
  speed: number;
  isFullscreen: boolean;
  placement?: "panel" | "footer";
  portalContainer?: HTMLElement | null;
  onTimeline: (seconds: number) => void;
  onPlaying: (playing: boolean) => void;
  onSpeed: (speed: number) => void;
  onMuted: (muted: boolean) => void;
  onFullscreen: () => void;
}) {
  const tr = trFor(useAppLocale());
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const isFooter = placement === "footer";
  const controlClass = isFooter ? "text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground" : "";
  const mutedText = isFooter ? "text-primary-foreground/80" : "text-muted-foreground";
  const timeLabel = isFooter
    ? `${formatDuration(timeSeconds)} / ${formatDuration(timelineSeconds)}`
    : `${Math.floor(timeSeconds)}s / ${Math.floor(timelineSeconds)}s`;
  useEffect(() => {
    let alive = true;
    Promise.resolve().then(() => alive && setIsMenuOpen(false));
    return () => { alive = false; };
  }, [placement, portalContainer]);

  return (
    <div
      data-preview-controls={placement}
      className={isFooter
        ? "shrink-0 border-t border-primary-foreground/10 px-5 py-3 text-primary-foreground"
        : "rounded-lg border border-border bg-muted p-3"}
    >
      <div className="@container/preview-controls min-w-0">
        {conflictCount > 0 && (
          <p className="mb-3 rounded-md border border-warning/30 bg-warning-muted px-2.5 py-2 text-xs text-warning" role="status">
            {tr(
              `ตัวอย่างนี้แสดงเฉพาะแบบร่างนี้ อีก ${conflictCount} Program อาจเล่นรวมบนจอเดียวกัน`,
              `Preview shows this draft alone. ${conflictCount} other Program${conflictCount === 1 ? "" : "s"} may merge on the same screen.`,
            )}
          </p>
        )}
        {geometryControls}
        <div className="flex min-w-0 flex-col gap-2 @min-[24rem]/preview-controls:flex-row @min-[24rem]/preview-controls:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-2 @max-[9.5rem]/preview-controls:flex-wrap">
            <Button
              variant="ghost"
              size="icon-sm"
              className={controlClass}
              aria-label={playing ? tr("หยุดตัวอย่างชั่วคราว", "Pause preview") : tr("เล่นตัวอย่าง", "Play preview")}
              title={playing ? tr("หยุดชั่วคราว", "Pause") : tr("เล่น", "Play")}
              onClick={() => onPlaying(!playing)}
            >
              {playing ? <PauseGlyph /> : <PlayIcon className="h-4 w-4" />}
            </Button>
            <span className={`min-w-0 max-w-[min(8rem,35%)] shrink truncate text-ui tabular-nums @max-[9.5rem]/preview-controls:max-w-[calc(100%-2.5rem)] ${mutedText}`} title={timeLabel} aria-label={timeLabel}>
              {timeLabel}
            </span>
            <input
              aria-label={tr("แถบเวลาของตัวอย่าง", "Preview timeline")}
              type="range"
              min="0"
              max={timelineSeconds}
              step="0.1"
              value={timeSeconds}
              onChange={(event) => onTimeline(Number(event.target.value))}
              className="h-1 min-w-0 flex-1 accent-primary @max-[9.5rem]/preview-controls:basis-full"
            />
          </div>
          <div className="flex min-w-0 shrink-0 flex-wrap items-center justify-end gap-2 @min-[9.5rem]/preview-controls:flex-nowrap">
            <Button
              variant="ghost"
              size="icon-sm"
              className={controlClass}
              aria-label={muted ? tr("เปิดเสียงตัวอย่าง", "Unmute preview") : tr("ปิดเสียงตัวอย่าง", "Mute preview")}
              title={muted ? tr("เปิดเสียง", "Unmute") : tr("ปิดเสียง", "Mute")}
              onClick={() => onMuted(!muted)}
            >
              <VolumeGlyph muted={muted} />
            </Button>
            <span className={`text-xs ${mutedText}`} aria-label={tr(`ความเร็วการเล่น ${speed}×`, `Playback speed ${speed}×`)}>
              {speed}×
            </span>
            <DropdownMenu open={isMenuOpen} onOpenChange={setIsMenuOpen}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" className={controlClass} aria-label={tr("ตัวเลือกการเล่น", "Playback options")} title={tr("ตัวเลือกการเล่น", "Playback options")}>
                  <MoreIcon className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="end" portalContainer={portalContainer}>
                <DropdownMenuRadioGroup value={String(speed)} onValueChange={(value) => onSpeed(Number(value))}>
                  {SPEED_OPTIONS.map((option) => (
                    <DropdownMenuRadioItem key={option} value={String(option)}>
                      {option}×
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              variant="ghost"
              size="icon-sm"
              className={controlClass}
              aria-label={isFullscreen ? tr("ออกจากเต็มจอ", "Exit full screen") : tr("เต็มจอ", "Full screen")}
              title={isFullscreen ? tr("ออกจากเต็มจอ", "Exit full screen") : tr("เต็มจอ", "Full screen")}
              onClick={onFullscreen}
            >
              <ExpandIcon className="h-4 w-4" />
            </Button>
          </div>
        </div>
        {isFooter && (
          <div className="mt-2 text-right">
            <p className="text-ui font-semibold">{tr("โหมดตัวอย่าง", "Preview Mode")}</p>
            <p className="text-2xs text-primary-foreground/55">{tr("จำลองว่า Layout จะแสดงบนจออย่างไร", "This is a simulation of how your layout will appear on screens.")}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function PauseGlyph() {
  return (
    <span className="flex items-center gap-0.5" aria-hidden="true">
      <span className="h-3.5 w-1 rounded-sm bg-current" />
      <span className="h-3.5 w-1 rounded-sm bg-current" />
    </span>
  );
}

function VolumeGlyph({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
      <path d="M4 10v4h4l5 4H4Z" fill="currentColor" />
      {muted ? (
        <path d="m16 9 4 6m0-6-4 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      ) : (
        <path d="M16 9.5c1.4 1.4 1.4 3.6 0 5m2-7c2.5 2.5 2.5 6.5 0 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      )}
    </svg>
  );
}
