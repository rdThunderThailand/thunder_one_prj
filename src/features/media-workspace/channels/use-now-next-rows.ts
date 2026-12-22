"use client";

import { useEffect, useState } from "react";
import { fetchNowNext, type NowNextResponse } from "../publications/now-next";

/** The same pace as the Now & Next page. */
const POLL_MS = 60_000;

export type NowNextFeed = {
  /** The last answer that arrived; kept when a later read fails. */
  data: NowNextResponse | null;
  hasFailed: boolean;
  retry: () => void;
};

/** Now & Next for every Channel, read again each minute while the tab is visible. */
export function useNowNextRows(enabled = true): NowNextFeed {
  const [data, setData] = useState<NowNextResponse | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    const read = () => {
      if (document.hidden) return;
      fetchNowNext(180, true)
        .then((response) => {
          if (!alive) return;
          setData(response);
          setHasFailed(false);
        })
        .catch(() => alive && setHasFailed(true));
    };
    read();
    const timer = setInterval(read, POLL_MS);
    document.addEventListener("visibilitychange", read);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", read);
    };
  }, [enabled, attempt]);

  return { data, hasFailed, retry: () => setAttempt((count) => count + 1) };
}
