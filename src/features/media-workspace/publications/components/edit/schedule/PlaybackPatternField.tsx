"use client";

import { useEffect, useState } from "react";
import { useAppLocale } from "@/lib/use-app-locale";
import { decodeMetadata, fetchPlaylist } from "@/features/media-workspace/playlists";
import type { PlayMode } from "@/features/media-workspace/playlists/types";
import { fetchAffectedPrograms } from "@/features/media-workspace/publish-changes/publish-changes-api";
import { trFor, type Tr } from "../../../delivery-copy";

export type PatternChoice = { original: PlayMode; selected: PlayMode };

const options = (tr: Tr): { value: PlayMode | "single"; label: string; hint: string }[] => [
  { value: "sequential", label: tr("เล่นตามลำดับ", "Play sequentially"), hint: tr("เล่นตามลำดับใน Playlist ที่เลือก", "Plays in the order of the chosen Playlist") },
  { value: "shuffle", label: tr("สุ่มลำดับ", "Shuffle"), hint: tr("สุ่มลำดับการเล่น", "Plays in random order") },
  { value: "single", label: tr("เล่นรายการเดียวซ้ำ", "Repeat single item"), hint: tr("เล่นรายการเดียวซ้ำตลอดช่วงเวลา", "Repeats one item for the whole period") },
];

/**
 * Frame 08 step 3. Sequential / Shuffle is the bound Playlist's own `play_mode` (plan §2 FE-E), so it is
 * written to the Playlist on Apply and reaches every Program that uses it. The other controls have no
 * backing field yet and stay disabled; a Layout has no single Playlist, so the section is disabled.
 */
export function PlaybackPatternField({
  playlistId,
  choice,
  onChange,
}: {
  playlistId: string | null;
  choice: PatternChoice | null;
  onChange: (choice: PatternChoice) => void;
}) {
  const tr = trFor(useAppLocale());
  const [programCount, setProgramCount] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!playlistId) return;
    let cancelled = false;
    Promise.all([fetchPlaylist(playlistId), fetchAffectedPrograms("playlists", playlistId)])
      .then(([playlist, affected]) => {
        if (cancelled) return;
        const mode = decodeMetadata(playlist.metadata).playback.playMode ?? "sequential";
        onChange({ original: mode, selected: mode });
        setProgramCount(affected.programCount);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
    // `onChange` is the parent's setter; loading once per Playlist is the intent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playlistId]);

  const isDisabled = !playlistId || !choice;
  const isChanged = choice !== null && choice.selected !== choice.original;

  return (
    <section className="flex gap-3">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
        3
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground">{tr("รูปแบบการเล่น (ไม่บังคับ)", "Playback Pattern (Optional)")}</h3>
          <p className="text-xs text-muted-foreground">
            {playlistId
              ? tr("รูปแบบการเล่นภายในช่วงเวลา", "How it plays within the period")
              : tr("Layout กำหนดการเล่นในแต่ละ Zone — แก้ได้ที่หน้า Layout", "A Layout sets playback in each Zone. Edit it on the Layout page.")}
          </p>
        </div>
        <div
          role="radiogroup"
          aria-label={tr("รูปแบบการเล่น", "Playback Pattern")}
          className="flex flex-col gap-2"
        >
          {options(tr).map((option) => {
            const isSingle = option.value === "single";
            const isOn = choice?.selected === option.value;
            return (
              <label
                key={option.value}
                className={`flex items-start gap-2 ${isDisabled || isSingle ? "opacity-50" : "cursor-pointer"}`}
                title={isSingle ? tr("เร็วๆ นี้", "Coming soon") : undefined}
              >
                <input
                  type="radio"
                  name="playback-pattern"
                  className="mt-1 accent-primary"
                  checked={isOn}
                  disabled={isDisabled || isSingle}
                  onChange={() => choice && !isSingle && onChange({ ...choice, selected: option.value as PlayMode })}
                />
                <span>
                  <span className="block text-sm font-medium text-foreground">{option.label}</span>
                  <span className="block text-xs text-muted-foreground">{option.hint}</span>
                </span>
              </label>
            );
          })}
        </div>
        {failed && <p className="text-xs text-error">{tr("โหลดการตั้งค่าการเล่นของ Playlist ไม่สำเร็จ", "Could not load the Playlist's playback settings.")}</p>}
        {isChanged && (
          <p className="rounded-md bg-warning-muted px-3 py-2 text-xs text-warning">
            {tr(
              `ตัวเลือกนี้แก้ที่ Playlist เอง${programCount !== null ? ` โดยมี ${programCount} Program ที่กำลังเล่นหรือตั้งเวลาไว้ใช้อยู่` : ""} จะบันทึกตอนกดใช้ และ Program อื่นจะได้ค่าใหม่ตอนเผยแพร่การแก้ไขครั้งถัดไป`,
              `This changes the Playlist itself${programCount !== null ? ` — used by ${programCount} active or scheduled Program${programCount === 1 ? "" : "s"}` : ""}. It is saved when you apply; other Programs pick it up on their next Publish Changes.`,
            )}
          </p>
        )}
      </div>
    </section>
  );
}
