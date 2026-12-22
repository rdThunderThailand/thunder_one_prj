"use client";

import { useEffect, useState } from "react";
import type { ChannelListItem } from "../../channels/types";
import { loadProgramStage } from "../components/edit/load-program-stage";
import type { ProgramEditState } from "../program-edit";
import { cannotPlayYouTubeLive } from "../publish-outcome";
import { reachedChannels, selectionFromTargets } from "../target-picker";

/** The Edit page's `useCannotPlayChannels`: names of the targeted Channels that cannot play the YouTube live this
 *  Program holds, on its own or inside its Playlist or Layout. The content is read only when a targeted Channel
 *  could be refused, and again on window focus, so a Playlist fixed in another tab clears the block. Content that
 *  fails to load blocks nothing here: Core still checks on Publish. */
export function useEditCannotPlay(state: ProgramEditState | null, channels: readonly ChannelListItem[]): string[] {
  const names = state ? cannotPlayYouTubeLive(reachedChannels(channels, selectionFromTargets(state.targets))) : [];
  const type = state?.content.type;
  const playlistId = type === "playlist" ? (state?.content.playlistId ?? null) : null;
  const compositionId = type === "composition" ? (state?.content.compositionId ?? null) : null;
  const key = playlistId ?? compositionId;
  const isNeeded = names.length > 0 && key !== null;
  const [loaded, setLoaded] = useState<{ key: string; hasYouTubeLive: boolean } | null>(null);

  useEffect(() => {
    if (!isNeeded || !type) return;
    let alive = true;
    const read = () => {
      loadProgramStage({ type, playlistId, compositionId })
        .then(({ assets }) => {
          if (alive) setLoaded({ key, hasYouTubeLive: assets.some((asset) => asset.kind === "web") });
        })
        .catch(() => undefined);
    };
    read();
    window.addEventListener("focus", read);
    return () => {
      alive = false;
      window.removeEventListener("focus", read);
    };
  }, [isNeeded, key, type, playlistId, compositionId]);

  const hasYouTubeLive = type === "web" || (key !== null && loaded?.key === key && loaded.hasYouTubeLive);
  return hasYouTubeLive ? names : [];
}
