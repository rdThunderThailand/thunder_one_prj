"use client";

import { useEffect, useState } from "react";
import { compositionZoneDurations, type ZoneDuration } from "../../content-info";
import type { ProgramContent } from "../../program-edit";
import { loadProgramStage } from "./load-program-stage";

/**
 * A Program's per-Zone lengths for the split-sync warnings (ADR 0135). A Playlist has one Zone. Fetches
 * once on mount, so call it only from surfaces that mount when opened. `undefined` while loading; null on
 * error, for a Program with nothing previewable (video / image), or when not needed. `isNeeded` false skips the fetch (read once, on mount).
 */
export function useProgramZoneDurations(content: ProgramContent, isNeeded = true): ZoneDuration[] | null | undefined {
  const [zones, setZones] = useState<ZoneDuration[] | null | undefined>(isNeeded ? undefined : null);

  useEffect(() => {
    if (!isNeeded) return;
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
