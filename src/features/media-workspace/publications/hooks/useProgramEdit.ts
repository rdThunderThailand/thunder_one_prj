"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { classifyApiError, type ClassifiedError } from "@/lib/api/api-error";
import { useAppLocale } from "@/lib/use-app-locale";
import { fetchPlaylist } from "@/features/media-workspace/playlists";
import { fetchChannels } from "../../channels/services/channels-api";
import { trFor } from "../delivery-copy";
import type { ChannelListItem } from "../../channels/types";
import {
  buildUpdatePublishedBody,
  checkEditConflicts,
  detailToEditState,
  isProgramDirty,
  removedTargetLabels,
  type ProgramEditState,
} from "../program-edit";
import { soundMetadata } from "../program-sound";
import {
  activatePublication,
  checkScheduleConflicts,
  fetchPublication,
  saveBasicInfo,
  savePublicationSchedule,
  updatePublishedPublication,
} from "../services/publications-api";
import type { PublicationDetail, PublicationSchedule, ScheduleConflict } from "../types";

/** Owns the Edit page's one state object (ADR 0080): load, dirty tracking, save and publish. */
export function useProgramEdit(id: string) {
  // Read inside effects and callbacks, so a language switch never refetches the Program.
  const locale = useAppLocale();
  const localeRef = useRef(locale);
  useEffect(() => {
    localeRef.current = locale;
  }, [locale]);
  const [detail, setDetail] = useState<PublicationDetail | null>(null);
  const [state, setState] = useState<ProgramEditState | null>(null);
  const [baseline, setBaseline] = useState<ProgramEditState | null>(null);
  const [channels, setChannels] = useState<ChannelListItem[]>([]);
  const [loadError, setLoadError] = useState<ClassifiedError | null>(null);
  const [loadTry, setLoadTry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<ClassifiedError | null>(null);

  useEffect(() => {
    let alive = true;
    fetchPublication(id)
      .then(async (pub) => {
        // Core builds the badge (ADR 0080); an older Core would leave the page loading forever.
        if (!pub.display_status) throw new Error("Core did not return display_status");
        const playlist = pub.playlist?.id ? await fetchPlaylist(pub.playlist.id) : null;
        const next = detailToEditState(pub, playlist?.items);
        if (!alive) return;
        setDetail(pub);
        setState(next);
        setBaseline(next);
      })
      .catch((err) => {
        if (alive) setLoadError(classifyApiError(err, trFor(localeRef.current)("โหลด Program ไม่สำเร็จ", "Could not load this Program")));
      });
    // The Channel list is only needed for the advisory conflict check; a failure there must not
    // block editing, so it is swallowed here and the check reports "could not check" instead.
    fetchChannels()
      .then((list) => {
        if (alive) setChannels(list);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [id, loadTry]);

  /** After a failed load only: the page goes back to its skeleton and reads everything again. */
  const retryLoad = useCallback(() => {
    setLoadError(null);
    setLoadTry((count) => count + 1);
  }, []);

  const isDirty = useMemo(
    () => (state && baseline ? isProgramDirty(baseline, state) : false),
    [state, baseline],
  );
  const displayStatus = detail?.display_status ?? null;

  const patch = useCallback((change: Partial<ProgramEditState>) => {
    setState((prev) => (prev ? { ...prev, ...change } : prev));
    setFailure(null);
  }, []);

  const removedTargets = useMemo(
    () => (state && baseline ? removedTargetLabels(baseline.targets, state.targets, channels) : []),
    [state, baseline, channels],
  );

  const checkConflicts = useCallback(async (schedule: PublicationSchedule | null): Promise<ScheduleConflict[]> => {
    if (!state) return [];
    return checkEditConflicts(id, { ...state, schedule }, fetchChannels, checkScheduleConflicts);
  }, [id, state]);

  /** Runs a write; resolves `null` on success, otherwise the failure (also kept in `failure`). */
  const run = useCallback(async (action: () => Promise<void>): Promise<ClassifiedError | null> => {
    setBusy(true);
    setFailure(null);
    try {
      await action();
      return null;
    } catch (err) {
      const next = classifyApiError(err, trFor(localeRef.current)("บันทึก Program ไม่สำเร็จ กรุณาลองใหม่", "Could not save this Program. Please try again."));
      setFailure(next);
      return next;
    } finally {
      setBusy(false);
    }
  }, []);

  /** Scheduled / Live: one call carrying the whole Program; continue from the returned revision. */
  const publishChanges = useCallback(
    () =>
      run(async () => {
        if (!state || !detail) throw new Error("Program is not loaded");
        const result = await updatePublishedPublication(
          id,
          buildUpdatePublishedBody(state, detail.revision ?? 0),
        );
        setDetail({ ...detail, name: state.name, revision: result.revision });
        setBaseline(state);
      }),
    [run, state, detail, id],
  );

  /** Draft: details + bound Playlist / Layout, and targets / schedule when they changed. Video / image
   *  items are still saved by the wizard. The schedule call runs last: it moves the revision on. */
  const saveDraft = useCallback(
    (thenActivate: boolean) =>
      run(async () => {
        if (!state || !detail || !baseline) throw new Error("Program is not loaded");
        const changed = (key: "targets" | "schedule") => JSON.stringify(state[key]) !== JSON.stringify(baseline[key]);
        const saved = await saveBasicInfo(
          {
            name: state.name.trim(),
            description: state.description,
            priority: state.priority,
            tags: state.tags,
            publication_type: state.content.type,
            playlist_id: state.content.playlistId ?? undefined,
            composition_id: state.content.compositionId ?? undefined,
            ...(state.content.type === "web" ? { metadata: soundMetadata(state.isMuted) } : {}),
          },
          id,
          changed("targets") ? state.targets : undefined,
          detail.revision,
        );
        let revision = saved.revision ?? detail.revision;
        // Kept before the next write: if that one fails, the retry must not conflict with this save.
        setDetail({ ...detail, revision });
        if (state.schedule && changed("schedule")) {
          revision = (await savePublicationSchedule(id, state.schedule)).revision;
        }
        setDetail({ ...detail, revision });
        setBaseline(state);
        if (thenActivate) await activatePublication(id);
        else toast.success(trFor(localeRef.current)("บันทึกร่างแล้ว", "Draft saved"));
      }),
    [run, state, detail, baseline, id],
  );

  return {
    detail,
    state,
    channels,
    loadError,
    retryLoad,
    busy,
    failure,
    isDirty,
    displayStatus,
    removedTargets,
    patch,
    checkConflicts,
    publishChanges,
    saveDraft,
  };
}
