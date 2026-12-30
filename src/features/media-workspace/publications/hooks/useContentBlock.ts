"use client";

import { useCallback, useEffect, useState } from "react";
import { isSignedOut } from "@/lib/api/api-error";
import type { MediaAsset } from "@/types/domain";
import { useTranscodeStatus } from "../../assets/use-transcode-status";
import { loadContentFiles } from "../components/edit/load-program-stage";
import { contentBlock, findContentProblems, type ContentBlock, type ContentProblem } from "../content-problems";
import type { Tr } from "../delivery-copy";
import type { ProgramContent } from "../program-edit";
import { MAX_POLLED } from "../../assets/use-live-assets";
import { useScreenRefresh } from "./useScreenRefresh";

type CheckedContent = Pick<ProgramContent, "type" | "playlistId" | "compositionId"> & {
  items: readonly { media_asset_id: string; duration_seconds?: number | null }[];
};

const NO_LIBRARY: readonly MediaAsset[] = [];

/**
 * Looks inside the chosen content for what Core would refuse on Publish: a length nobody knows, a file in Trash,
 * a conversion that failed or is not done, an empty Playlist. While there is a problem it looks again every 30 s
 * and on window focus, so a fix made in another tab clears it. Content that could not be read blocks too, since
 * nobody knows whether it can play (ADR 0114, amended 2026-12-25); the same rechecks and a button clear it.
 */
export function useContentBlock(params: {
  content: CheckedContent | null;
  /** The loaded library, when the page has one: its healthy files are not read again. */
  library?: readonly MediaAsset[];
  isEnabled: boolean;
  tr: Tr;
}): { block: ContentBlock | null; isLoading: boolean } {
  const { content, library = NO_LIBRARY, isEnabled, tr } = params;
  const type = content?.type;
  const items = content?.items;
  const isInline = type === "image" || type === "video" || type === "web";
  const playlistId = type === "playlist" ? (content?.playlistId ?? null) : null;
  const compositionId = type === "composition" ? (content?.compositionId ?? null) : null;
  // A saved Program with picked files keeps them in a Playlist of its own; only the detail page has no items at hand.
  const ownPlaylistId = isInline && !items?.length ? (content?.playlistId ?? null) : null;
  const key = isInline && !ownPlaylistId ? (items ?? []).map((item) => `${item.media_asset_id}:${item.duration_seconds ?? ""}`).join(",") : (playlistId ?? ownPlaylistId ?? compositionId);
  const [checked, setChecked] = useState<{ key: string; problems: ContentProblem[] } | null>(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    if (!isEnabled || !type || !key) return;
    let alive = true;
    loadContentFiles({ type, playlistId: playlistId ?? ownPlaylistId, compositionId, items: items ?? [] }, library)
      .then(({ zones, files }) => findContentProblems(zones, files))
      .catch((err): ContentProblem[] => [{ kind: isSignedOut(err) ? "signed-out" : "unread" }])
      .then((problems) => {
        if (alive) setChecked({ key, problems });
      });
    return () => {
      alive = false;
    };
  }, [isEnabled, type, key, playlistId, ownPlaylistId, compositionId, items, library, refresh]);

  const problems = isEnabled && checked?.key === key ? checked.problems : [];
  const hasProblems = problems.length > 0;
  const recheck = useCallback(() => setRefresh((count) => count + 1), []);
  useScreenRefresh(hasProblems, recheck);
  // Looked at again as soon as a conversion ends, so Publish unlocks without the 30 s wait.
  const converting = problems.flatMap((problem) => (problem.kind === "processing" ? problem.ids : []));
  const transcodes = useTranscodeStatus(converting.slice(0, MAX_POLLED), recheck);
  useEffect(() => {
    if (!hasProblems) return;
    window.addEventListener("focus", recheck);
    return () => window.removeEventListener("focus", recheck);
  }, [hasProblems, recheck]);

  // Cleared first, so the page shows it is checking and the button does not look dead when it fails again.
  const retry = () => {
    setChecked(null);
    recheck();
  };

  return {
    block: type ? contentBlock(problems, { type, playlistId, compositionId }, tr, retry, transcodes) : null,
    isLoading: isEnabled && !!key && checked?.key !== key,
  };
}
