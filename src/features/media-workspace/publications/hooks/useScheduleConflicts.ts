"use client";

import { useEffect, useState } from "react";
import { classifyApiError } from "@/lib/api/api-error";
import type { MediaAsset } from "@/types/domain";
import type { ChannelListItem } from "../../channels/types";
import { contentEndsAt, untilContentEnds } from "../content-end";
import { targetsFromSelection } from "../draft-mapping";
import { targetDeviceIds } from "../program-edit";
import { draftToSchedule, isDraftValid } from "../schedule-preset";
import { checkScheduleConflicts } from "../services/publications-api";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";
import { reachesSyncGroup, runSyncPhaseCheck, type SyncPhaseRows } from "../sync-phase";
import type { Priority, PublicationSchedule, ScheduleConflict } from "../types";
import { usePublicationStagePreview } from "./usePublicationStagePreview";

/** The Programs that overlap the draft, read again whenever its targets, Schedule, content end or priority change. */
export function useScheduleConflicts(channels: ChannelListItem[], assets: MediaAsset[]) {
  const step = usePublicationDraftStore((s) => s.step);
  const publicationId = usePublicationDraftStore((s) => s.publicationId);
  const basicInfo = usePublicationDraftStore((s) => s.basicInfo);
  const channelIds = usePublicationDraftStore((s) => s.channelIds);
  const groupIds = usePublicationDraftStore((s) => s.groupIds);
  const groupNamesById = usePublicationDraftStore((s) => s.groupNamesById);
  const schedule = usePublicationDraftStore((s) => s.schedule);
  const [conflicts, setConflicts] = useState<ScheduleConflict[]>([]);
  const [checkingConflicts, setCheckingConflicts] = useState(false);
  // Never shown as it is: each step words the failure itself.
  const [conflictsError, setConflictsError] = useState<string | null>(null);
  // ADR 0135 Part 2: advisory only, so it never feeds `eligibility`.
  const [syncPhase, setSyncPhase] = useState<SyncPhaseRows>({ status: "idle" });

  const channelIdsStr = channelIds.join(",");
  // The stored shape is the one thing a conflict depends on: any field of any preset
  // (month days, dates, Continuous times) that changes it re-triggers the check.
  const stored = isDraftValid(schedule) ? draftToSchedule(schedule) : null;
  const scheduleKey = stored ? JSON.stringify(stored) : "";
  // Read again on every step, as the steps do for their own summary, so both count the same content end.
  const { preview, loading } = usePublicationStagePreview(assets, channelIds.length + groupIds.length > 0, step);
  // Asked only once the content end is known: until then an answer could hold Programs that start after it.
  const isContentLoading = loading && scheduleKey !== "";
  const endsAt = stored && preview ? untilContentEnds(stored, contentEndsAt(preview.zones)).ends_at : (stored?.ends_at ?? null);

  useEffect(() => {
    let cancelled = false;

    if ((channelIds.length === 0 && groupIds.length === 0) || scheduleKey === "") {
      // Deferred by a tick on purpose: this repo's lint (React Compiler rules)
      // rejects a synchronous setState inside an effect body.
      const resetTimer = setTimeout(() => {
        if (!cancelled) {
          setConflicts([]);
          setCheckingConflicts(false);
          setConflictsError(null);
          setSyncPhase({ status: "idle" });
        }
      }, 0);
      return () => {
        cancelled = true;
        clearTimeout(resetTimer);
      };
    }

    if (isContentLoading) {
      // Stays "checking" until the answer, or the step says "no overlap" while the check below is still waiting.
      const checkingTimer = setTimeout(() => setCheckingConflicts(true), 0);
      return () => clearTimeout(checkingTimer);
    }

    const timer = setTimeout(() => {
      setCheckingConflicts(true);
      // A new round: earlier phase lines are stale until it answers.
      setSyncPhase({ status: "idle" });
      const payload = JSON.parse(scheduleKey) as PublicationSchedule;
      checkScheduleConflicts({
        publication_id: publicationId,
        // Same Group expansion as the edit page: a Group-only Draft still reaches Players (ADR 0080).
        device_ids: targetDeviceIds(channels, targetsFromSelection(channelIds, groupIds, groupNamesById, channels)),
        starts_at: payload.starts_at,
        ends_at: endsAt,
        recurrence: payload.recurrence,
        timezone: payload.timezone,
        priority: basicInfo.priorityId as Priority,
      })
        .then((res) => {
          if (!cancelled) {
            setConflicts(res);
            setCheckingConflicts(false);
            setConflictsError(null);
            const self = {
              publicationId,
              channels,
              selection: { channelIds, groupIds },
              schedule: payload,
              endsAt,
              priority: basicInfo.priorityId as Priority,
              isLayout: basicInfo.publicationType === "composition",
            };
            if (reachesSyncGroup(channels, self.selection)) setSyncPhase({ status: "checking" });
            runSyncPhaseCheck(self, res, checkScheduleConflicts)
              .then((rows) => {
                if (!cancelled) setSyncPhase({ status: "done", self, rows });
              })
              .catch(() => {
                if (!cancelled) setSyncPhase({ status: "failed" });
              });
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setSyncPhase({ status: "idle" });
            setConflicts([]);
            setCheckingConflicts(false);
            setConflictsError(classifyApiError(err, "Failed to check schedule conflicts.").message);
          }
        });
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    publicationId,
    channels,
    channelIds,
    channelIdsStr,
    groupIds,
    groupNamesById,
    scheduleKey,
    endsAt,
    isContentLoading,
    basicInfo.priorityId,
    basicInfo.publicationType,
  ]);

  return { conflicts, checkingConflicts: checkingConflicts || isContentLoading, conflictsError, syncPhase };
}
