import { useEffect, useState } from "react";
import { classifyApiError, type ClassifiedError } from "@/lib/api/api-error";
import { keepThumbnails, listPollIntervalMs } from "../publication-list-display";
import { fetchPublicationsPage } from "../services/publications-api";
import type { PublicationListParams, PublicationsPage } from "../types";

/** The list page's rows. While a Program can still change by itself it re-reads quietly, without the loading state. */
export function usePublicationsList(params: PublicationListParams, reloadToken: number, onPageGone: (lastPage: number) => void) {
  const requestKey = `${JSON.stringify(params)}#${reloadToken}`;
  // Result and failure are stamped with the request key they answer, so "loading" is simply
  // "the latest key has no answer yet" and nothing sets state synchronously inside the effect.
  const [result, setResult] = useState<{ key: string; page: PublicationsPage } | null>(null);
  const [failure, setFailure] = useState<{ key: string; error: ClassifiedError } | null>(null);

  // The last row of the last page was just deleted/ended: step back instead of showing an empty page.
  const stepBackIfGone = (data: PublicationsPage) => {
    const isGone = data.publications.length === 0 && data.total > 0 && (params.page ?? 1) > 1;
    if (isGone) onPageGone(Math.ceil(data.total / (params.limit ?? data.total)));
    return isGone;
  };

  useEffect(() => {
    let alive = true;
    fetchPublicationsPage(params)
      .then((data) => {
        if (!alive || stepBackIfGone(data)) return;
        setResult({ key: requestKey, page: data });
      })
      .catch((reason) => {
        if (!alive) return;
        setFailure({ key: requestKey, error: classifyApiError(reason, "โหลด Program ไม่สำเร็จ") });
      });
    return () => {
      alive = false;
    };
    // requestKey already encodes params + reloadToken.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey]);

  const pollMs = result?.key === requestKey ? listPollIntervalMs(result.page.publications) : null;

  useEffect(() => {
    if (pollMs === null) return;
    let alive = true;
    const poll = () => {
      if (document.hidden) return;
      fetchPublicationsPage(params)
        .then((data) => {
          if (!alive || stepBackIfGone(data)) return;
          setResult((prev) => ({
            key: requestKey,
            page: { ...data, publications: keepThumbnails(prev?.page.publications ?? [], data.publications) },
          }));
        })
        // Keep what is on screen; the next round tries again.
        .catch(() => undefined);
    };
    const intervalId = setInterval(poll, pollMs);
    // Rounds are skipped while the tab is hidden, so catch up as soon as the operator comes back.
    document.addEventListener("visibilitychange", poll);
    return () => {
      alive = false;
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", poll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey, pollMs]);

  const error = failure?.key === requestKey ? failure.error : null;
  return { data: result?.page ?? null, error, isLoading: !error && result?.key !== requestKey };
}
