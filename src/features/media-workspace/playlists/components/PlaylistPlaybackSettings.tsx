"use client";

import { PLAY_MODES, REPEAT_MODES, START_FROMS, TRANSITIONS, type PlaylistPlayback } from "../types";
import { Field, Select, inputClasses } from "./form";

const asOptions = <T extends string>(values: readonly T[]) => values.map((v) => ({ value: v, label: v }));

/** #36 center-bottom: the three keys that reach the player (play mode / repeat / start from —
 *  ADR 0031) plus the playlist-level transition defaults. Respect-item-duration and channel-sync
 *  are deliberately absent (no reader / belongs to the Channel). */
export function PlaylistPlaybackSettings({
  playback,
  onPlayback,
}: {
  playback: PlaylistPlayback;
  onPlayback: (patch: Partial<PlaylistPlayback>) => void;
}) {
  return (
    <div className="mt-3 flex flex-col gap-3 border-t border-border pt-3">
      <div>
        <h2 className="text-ui font-semibold text-foreground">Playback Settings</h2>
        <p className="mt-0.5 text-2xs text-muted-foreground">Defaults applied across this playlist.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Field label="Play Mode">
          <Select
            value={playback.playMode ?? "sequential"}
            options={asOptions(PLAY_MODES)}
            onChange={(e) => onPlayback({ playMode: e.target.value as PlaylistPlayback["playMode"] })}
          />
        </Field>
        <Field label="Repeat">
          <Select
            value={playback.repeat ?? "loop"}
            options={asOptions(REPEAT_MODES)}
            onChange={(e) => onPlayback({ repeat: e.target.value as PlaylistPlayback["repeat"] })}
          />
        </Field>
        <Field label="Start Playback From">
          <Select
            value={playback.startFrom ?? "first"}
            options={asOptions(START_FROMS)}
            onChange={(e) => onPlayback({ startFrom: e.target.value as PlaylistPlayback["startFrom"] })}
          />
        </Field>
        <Field label="Default Transition">
          <Select
            value={playback.defaultTransition ?? "cut"}
            options={asOptions(TRANSITIONS)}
            onChange={(e) => onPlayback({ defaultTransition: e.target.value as PlaylistPlayback["defaultTransition"] })}
          />
        </Field>
        <Field label="Transition Duration">
          <div className="relative">
            <input
              type="number"
              min={0}
              step={0.5}
              value={playback.transitionDuration ?? 1}
              onChange={(e) => onPlayback({ transitionDuration: Math.max(0, Number(e.target.value) || 0) })}
              className={`${inputClasses} pr-10`}
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">sec</span>
          </div>
        </Field>
      </div>
      <p className="text-xs text-muted-foreground">
        Play mode, repeat and start-from apply only when this Playlist is published on its own.
        In a Layout, the Zone&apos;s own settings are used instead.
      </p>
    </div>
  );
}
