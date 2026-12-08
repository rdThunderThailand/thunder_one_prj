"use client";

import { useEffect, useState } from "react";
import { compositionZoneDurations, type ZoneDuration } from "../../content-info";
import type { ProgramContent } from "../../program-edit";
import { loadProgramStage } from "./load-program-stage";

/**
 * A Layout Program's per-Zone lengths for the split-sync warning (ADR 0135 Decision 3). Fetches once on
 * mount, so call it only from surfaces that mount when opened. Null while loading, on error, or for a Playlist.
 */
export function useLayoutZoneDurations(content: ProgramContent): ZoneDuration[] | null {
  const [zones, setZones] = useState<ZoneDuration[] | null>(null);

  useEffect(() => {
    if (content.type !== "composition") return;
    let alive = true;
    loadProgramStage(content)
      .then(({ preview, assets }) => {
        if (alive) setZones(compositionZoneDurations(preview, Object.fromEntries(assets.map((asset) => [asset.id, asset]))));
      })
      .catch(() => {
        if (alive) setZones(null);
      });
    return () => {
      alive = false;
    };
    // Once per open: the modal and dialog mount fresh each time, and the staged Layout cannot change while open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return zones;
}
