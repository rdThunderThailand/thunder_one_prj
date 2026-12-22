"use client";

import { useEffect, useRef, useState } from "react";
import { fetchPlaylist } from "@/features/media-workspace/playlists";
import { keepApiError, type KeptError } from "@/lib/api/api-error";
import type { Tr, Words } from "@/lib/shell-tr";
import { detailToDraft } from "../detail-mapping";
import { isResumePending, resumeStep } from "../next-transition";
import { fetchPublication } from "../services/publications-api";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";
import type { PlaylistDetail } from "../types";

const LOAD_FAILED: Words = ["โหลด draft ไม่สำเร็จ", "Could not load the draft."];
const LATEST_FAILED: Words = ["โหลดข้อมูลล่าสุดไม่สำเร็จ", "Could not load the latest version."];

// A re-opened draft lands where it left off (#199) and keeps every step before it reachable.
function landOnResumeStep() {
  const step = resumeStep(usePublicationDraftStore.getState());
  usePublicationDraftStore.setState({ step, furthestStep: step });
}

// Shared by the `?id=` resume effect and the revision-conflict banner's Reload action — both fully
// overwrite local state from the server, on the premise that any local edits are not worth keeping.
async function loadDraft(id: string): Promise<void> {
  const detail = await fetchPublication(id);
  let playlist: PlaylistDetail | null = null;
  if (detail.playlist?.id) {
    try {
      playlist = await fetchPlaylist(detail.playlist.id);
    } catch {
      // Ignore playlist error per spec
    }
  }
  usePublicationDraftStore.getState().openDraft(detailToDraft(detail, playlist));
}

/** Opens the draft `?id=` names, and answers the two actions of the revision-conflict banner. */
export function useDraftResume({ hasHydrated, idParam, clearRevisionConflict, tr }: {
  hasHydrated: boolean;
  idParam: string | null;
  clearRevisionConflict: () => void;
  tr: Tr;
}) {
  const publicationId = usePublicationDraftStore((s) => s.publicationId);
  const [resumedId, setResumedId] = useState<string | null>(null);
  const [resumeError, setResumeError] = useState<KeptError | null>(null);
  const [resumeFailure, setResumeFailure] = useState<KeptError | null>(null);
  const loadedIdRef = useRef<string | null>(null);

  // Derived, not state: `resumedId` only settles once the fetch has finished, so
  // the wizard never paints the *previous* draft's values before ?id= replaces
  // them. Starting from a boolean that flips inside the effect would show one
  // frame of the wrong publication.
  const resumePending = isResumePending(idParam, resumedId, publicationId);

  useEffect(() => {
    if (!hasHydrated) return;
    if (!idParam) return;
    // Read, not a dependency: the load itself sets publicationId, and re-running on that
    // would cancel this very effect before it lands on the resume step (#199).
    if (idParam === usePublicationDraftStore.getState().publicationId) return;
    if (loadedIdRef.current === idParam) return;

    loadedIdRef.current = idParam;
    let alive = true;

    const load = async () => {
      setResumeFailure(null);
      try {
        await loadDraft(idParam);
        if (!alive) return;
        landOnResumeStep();
      } catch (err) {
        if (!alive) return;
        setResumeFailure(keepApiError(err, LOAD_FAILED));
      } finally {
        // Marks the attempt finished either way, so a failure shows the error
        // instead of hanging on the loading branch forever.
        if (alive) setResumedId(idParam);
      }
    };

    load();

    return () => {
      alive = false;
    };
  }, [hasHydrated, idParam]);

  const [retrying, setRetrying] = useState(false);

  const handleRetryResume = async () => {
    if (!idParam || retrying) return;
    setRetrying(true);
    setResumeFailure(null);
    try {
      await loadDraft(idParam);
      landOnResumeStep();
    } catch (err) {
      setResumeFailure(keepApiError(err, LOAD_FAILED));
    } finally {
      setRetrying(false);
    }
  };

  const [conflictBusy, setConflictBusy] = useState(false);

  const handleReloadFromServer = async () => {
    if (!publicationId) return;
    setConflictBusy(true);
    try {
      await loadDraft(publicationId);
      clearRevisionConflict();
    } catch (err) {
      setResumeError(keepApiError(err, LOAD_FAILED));
    } finally {
      setConflictBusy(false);
    }
  };

  // Deliberately does not retry the save that hit the conflict — that action
  // (Save / Next / Publish) is a click the user makes again themselves, so an
  // overwrite is never silently auto-retried. Only re-arms the revision this
  // draft is holding, from the row's current value.
  const handleOverwrite = async () => {
    if (!publicationId) return;
    setConflictBusy(true);
    try {
      const detail = await fetchPublication(publicationId);
      usePublicationDraftStore.getState().setRevision(detail.revision ?? null);
      clearRevisionConflict();
    } catch (err) {
      setResumeError(keepApiError(err, LATEST_FAILED));
    } finally {
      setConflictBusy(false);
    }
  };

  return {
    resumePending,
    resumeError: resumeError?.say(tr).message ?? null,
    resumeFailure: resumeFailure?.say(tr) ?? null,
    retrying,
    handleRetryResume,
    conflictBusy,
    handleReloadFromServer,
    handleOverwrite,
  };
}
