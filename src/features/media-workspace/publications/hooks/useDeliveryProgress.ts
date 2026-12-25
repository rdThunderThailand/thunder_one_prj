"use client";

import { useEffect, useRef, useState } from "react";
import { classifyApiError, type ClassifiedError } from "@/lib/api/api-error";
import { ALL_CHANNELS } from "../../channels/channel-scope";
import { fetchPlaybackProof } from "../../playback-proof/playback-proof-api";
import { programBar, type ProgramBar } from "../delivery-download";
import { indexProof, type ProofIndex } from "../delivery-files";
import { buildScreens, deliveryPollIntervalMs, shouldReadProof, SLOW_DELIVERY_POLL_MS } from "../delivery-progress";
import { fetchPublication } from "../services/publications-api";
import type { PublicationDetail } from "../types";

const PROOF_WINDOW_MS = 30 * 60_000;
const PROOF_EVERY_MS = 60_000;
const PROOF_PAGE_SIZE = 100;

/**
 * The one polled copy of a Program that the whole Detail page reads, badge included (ADR 0138 decision 10).
 * The interval follows the screens and the poll pauses while the tab is hidden. A failed poll keeps the last
 * good copy, flags `isStale` and retries on the same cadence. Playback Proof is read at most once a minute
 * and only while a screen is playing; a failed read just leaves `proof` null.
 */
export function useDeliveryProgress(id: string) {
  const [detail, setDetail] = useState<PublicationDetail | null>(null);
  const [loadError, setLoadError] = useState<ClassifiedError | null>(null);
  const [isStale, setIsStale] = useState(false);
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);
  const [proof, setProof] = useState<ProofIndex | null>(null);
  const [bar, setBar] = useState<ProgramBar | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);
  const proofReadAt = useRef(0);

  useEffect(() => {
    let alive = true;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let nextMs = SLOW_DELIVERY_POLL_MS;
    let lastBar: ProgramBar | null = null;

    function readProof(at: number) {
      proofReadAt.current = at;
      fetchPlaybackProof({
        from: new Date(at - PROOF_WINDOW_MS).toISOString(),
        to: new Date(at).toISOString(),
        scope: ALL_CHANNELS,
        program: { kind: "program", id },
        q: "",
        page: 1,
        pageSize: PROOF_PAGE_SIZE,
      })
        .then((response) => alive && setProof(indexProof(response.items)))
        .catch(() => alive && setProof(null));
    }

    function scheduleNext() {
      if (!alive || document.hidden) return;
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(tick, nextMs);
    }

    function tick() {
      if (document.hidden) return;
      fetchPublication(id)
        .then((fresh) => {
          if (!alive) return;
          const at = new Date();
          const rows = buildScreens(fresh, null, null, at);
          lastBar = programBar(rows, lastBar);
          setDetail(fresh);
          setBar(lastBar);
          setLoadError(null);
          setIsStale(false);
          setCheckedAt(at);
          if (!shouldReadProof(rows)) setProof(null);
          else if (at.getTime() - proofReadAt.current >= PROOF_EVERY_MS) readProof(at.getTime());
          const interval = deliveryPollIntervalMs(fresh, rows);
          if (interval === null) return;
          nextMs = interval;
          scheduleNext();
        })
        .catch((err) => {
          if (!alive) return;
          // Keep what is on screen: the page says the update failed and tries again on the same cadence.
          setIsStale(true);
          setLoadError(classifyApiError(err, "โหลดสถานะ Program ไม่สำเร็จ"));
          scheduleNext();
        });
    }

    function handleVisibilityChange() {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = null;
      if (!document.hidden) tick();
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    tick();

    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [id, refreshToken]);

  /** Re-fetch at once, e.g. right after a republish or a retry. */
  const refresh = () => setRefreshToken((t) => t + 1);

  return { detail, loadError: detail ? null : loadError, isStale, checkedAt, proof, bar, refresh };
}
