"use client";

import { useEffect, useMemo, useRef } from "react";
import type { MediaAsset } from "@/types/domain";
import { FOCUS_UNKNOWN_LENGTH, hasUnknownLength } from "./duration";
import type { DraftItem } from "./types";

export const itemRowId = (key: string) => `playlist-item-${key}`;

/** The rows Core would refuse for an unknown length, and a jump to the first: selects it and scrolls it into view. */
export function useUnknownLengthFocus(items: DraftItem[], assets: MediaAsset[], select: (key: string) => void) {
  const keys = useMemo(() => {
    const byId = new Map(assets.map((a) => [a.id, a]));
    return items.filter((i) => hasUnknownLength(i, byId.get(i.mediaAssetId))).map((i) => i.key);
  }, [items, assets]);

  // Selecting in a frame callback, not the effect body, keeps setState out of the effect (eslint react-hooks).
  const focusFirst = (first = keys[0]) =>
    requestAnimationFrame(() => {
      if (!first) return;
      select(first);
      requestAnimationFrame(() => document.getElementById(itemRowId(first))?.scrollIntoView({ block: "center", behavior: "smooth" }));
    });

  const landed = useRef(false);
  const first = keys[0];
  useEffect(() => {
    if (landed.current || !first) return;
    landed.current = true;
    if (new URLSearchParams(window.location.search).get("focus") === FOCUS_UNKNOWN_LENGTH) focusFirst(first);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the first flagged row is known
  }, [first]);

  return { keys, focusFirst };
}
