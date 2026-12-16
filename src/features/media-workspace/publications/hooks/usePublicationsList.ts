import { useEffect, useState } from "react";
import { classifyApiError, type ClassifiedError } from "@/lib/api/api-error";
import { isSending, keepThumbnails } from "../publication-list-display";
import { fetchPublicationsPage } from "../services/publications-api";
import type { PublicationListParams, PublicationsPage } from "../types";

/** Slower than Detail's 10 s: one read covers every Program of the tenant, not one. */
const SENDING_POLL_MS = 15_000;

/** The list page's rows. While a row is on its way to an online screen it re-reads quietly, without the loading state. */
export function usePublicationsList(params: PublicationListParams, reloadToken: number, onPageGone: (lastPage: number) => void) {
  const requestKey = `${JSON.stringify(params)}#${reloadToken}`;
  // Result and failure are stamped with the request key they answer, so "loading" is simply
  // "the latest key has no answer yet" and nothing sets state synchronously inside the effect.
  const [result, setResult] = useState<{ key: string; page: PublicationsPage } | null>(null);
  const [failure, setFailure] = useState<{ key: string; error: ClassifiedError } | null>(null);

  useEffect(() => {
    let alive = true;
    fetchPublicationsPage(params)
      .then((data) => {
        if (!alive) return;
        // The last row of the last page was just deleted/ended: step back instead of showing an empty page.
        if (data.publications.length === 0 && data.total > 0 && params.page && params.page > 1) {
          onPageGone(Math.ceil(data.total / (params.limit ?? data.total)));
          return;
        }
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

  const shouldPoll = result?.key === requestKey && result.page.publications.some(isSending);

  useEffect(() => {
    if (!shouldPoll) return;
    let alive = true;
    const intervalId = setInterval(() => {
      if (document.hidden) return;
      fetchPublicationsPage(params)
        .then((data) => {
          if (!alive) return;
          setResult((prev) => ({
            key: requestKey,
            page: { ...data, publications: keepThumbnails(prev?.page.publications ?? [], data.publications) },
          }));
        })
        // Keep what is on screen; the next round tries again.
        .catch(() => undefined);
    }, SENDING_POLL_MS);
    return () => {
      alive = false;
      clearInterval(intervalId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey, shouldPoll]);

  const error = failure?.key === requestKey ? failure.error : null;
  return { data: result?.page ?? null, error, isLoading: !error && result?.key !== requestKey };
}
