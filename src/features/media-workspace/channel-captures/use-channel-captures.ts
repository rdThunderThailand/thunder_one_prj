"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api/api-error";
import {
  ASK_COOLDOWN_MS,
  ASK_TIMEOUT_MS,
  isAnswered,
  keepImageUrls,
  lacksCurrentImage,
  readDelay,
  TICK_MS,
  type CaptureEntries,
} from "./capture";
import { fetchChannelCaptures, requestCapture } from "./captures-api";

/** One press of "new picture" for one Channel. */
export type Ask = {
  pressedAt: number;
  requestedAt: string | null;
  phase: "asking" | "answered" | "no-answer" | "failed";
  isCooling: boolean;
};

type Options = {
  isEnded?: boolean;
  programId?: string;
  /** Channels whose screen plays `programId`. */
  playingIds?: string[];
};

export function useChannelCaptures(channelIds: string[], options: Options = {}) {
  // A string, so a caller that rebuilds its list does not start a new read.
  const key = [...new Set(channelIds)].sort().join(",");
  const [read, setRead] = useState<{ entries: CaptureEntries; readAt: number }>({ entries: new Map(), readAt: 0 });
  const [asks, setAsks] = useState<ReadonlyMap<string, Ask>>(new Map());
  const asksRef = useRef(new Map<string, Ask>());
  const optionsRef = useRef(options);

  useEffect(() => {
    optionsRef.current = options;
  });

  const patchAsk = useCallback((id: string, patch: Partial<Ask>) => {
    const ask = asksRef.current.get(id);
    if (!ask) return;
    asksRef.current.set(id, { ...ask, ...patch });
    setAsks(new Map(asksRef.current));
  }, []);

  useEffect(() => {
    if (!key) return;
    const ids = key.split(",");
    let alive = true;
    let isReading = false;
    let lastReadAt: number | null = null;
    let awaitingSince: number | null = null;
    let latest: CaptureEntries | null = null;

    const readNow = () => {
      isReading = true;
      lastReadAt = Date.now();
      fetchChannelCaptures(ids)
        // An older Core has no such route, which is the same as no Player supporting it.
        .catch((error: unknown) => (error instanceof ApiError && error.status === 404 ? (new Map() as CaptureEntries) : null))
        .then((next) => {
          if (!alive) return;
          const now = Date.now();
          isReading = false;
          latest = next ?? latest;
          setRead((previous) => ({
            entries: next ? keepImageUrls(previous.entries, next, now) : previous.entries,
            readAt: now,
          }));
          for (const [id, ask] of asksRef.current) {
            if (ask.requestedAt && ask.phase !== "failed" && isAnswered(next?.get(id)?.capture, ask.requestedAt)) {
              patchAsk(id, { phase: "answered" });
            }
          }
        });
    };

    const tick = () => {
      const now = Date.now();
      for (const [id, ask] of asksRef.current) {
        const isCooling = now - ask.pressedAt < ASK_COOLDOWN_MS;
        const isTimedOut = ask.phase === "asking" && now - ask.pressedAt >= ASK_TIMEOUT_MS;
        if (isTimedOut || isCooling !== ask.isCooling) patchAsk(id, { isCooling, ...(isTimedOut && { phase: "no-answer" }) });
      }
      if (document.hidden || isReading) return;
      const { isEnded = false, programId, playingIds = [] } = optionsRef.current;
      const isAwaiting =
        programId !== undefined &&
        playingIds.some((id) => {
          const entry = latest?.get(id);
          return entry !== undefined && lacksCurrentImage(entry, programId);
        });
      awaitingSince = isAwaiting ? (awaitingSince ?? now) : null;
      const isAsking = ids.some((id) => asksRef.current.get(id)?.phase === "asking");
      const delay = readDelay({ entries: latest, isEnded, isAsking, awaitingSince, now });
      if (lastReadAt === null || (delay !== null && now - lastReadAt >= delay)) readNow();
    };

    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, TICK_MS);
    return () => {
      alive = false;
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [key, patchAsk]);

  const request = useCallback(
    (id: string) => {
      const now = Date.now();
      const previous = asksRef.current.get(id);
      if (previous && (previous.phase === "asking" || now - previous.pressedAt < ASK_COOLDOWN_MS)) return;
      asksRef.current.set(id, { pressedAt: now, requestedAt: null, phase: "asking", isCooling: true });
      setAsks(new Map(asksRef.current));
      requestCapture(id).then(
        (requestedAt) => patchAsk(id, { requestedAt }),
        () => patchAsk(id, { phase: "failed" }),
      );
    },
    [patchAsk],
  );

  return { entries: read.entries, readAt: read.readAt, asks, request };
}
