"use client";

import { useEffect, useState } from "react";
import { fetchChannels } from "../../channels/services/channels-api";
import { contentEndsAt, untilContentEnds } from "../content-end";
import { compositionZoneDurations } from "../content-info";
import { detailToEditState } from "../program-edit";
import { checkScheduleConflicts } from "../services/publications-api";
import { reachesSyncGroup, runSyncPhaseCheck, type SyncPhaseRows } from "../sync-phase";
import { selectionFromTargets } from "../target-picker";
import type { PublicationDetail } from "../types";
import { loadProgramStage } from "./edit/load-program-stage";
import { SyncPhaseNotice } from "./SyncPhaseNotice";

type State = { phase: SyncPhaseRows; zoneSeconds: number[] | null };

/**
 * ADR 0135 Part 2 on the Re-publish confirmation: the same phase warning as Publish Changes, for the
 * saved Program. Mount it only while the confirm is open; it checks once on mount. No Schedule → nothing.
 */
export function RepublishSyncPhase({ detail }: { detail: PublicationDetail }) {
  const [state, setState] = useState<State>({ phase: { status: "idle" }, zoneSeconds: null });

  useEffect(() => {
    const schedule = detail.schedule;
    if (!schedule) return;
    let alive = true;
    const content = loadProgramStage(detailToEditState(detail).content)
      .then(({ preview, assets }) => ({
        zoneSeconds: compositionZoneDurations(preview, Object.fromEntries(assets.map((asset) => [asset.id, asset]))).map((zone) => zone.seconds),
        endsAt: contentEndsAt(preview.zones),
      }))
      .catch(() => ({ zoneSeconds: null, endsAt: null }));
    fetchChannels()
      .then(async (channels) => {
        const selection = selectionFromTargets(detail.publication_targets ?? []);
        // Say it is checking as soon as the Channels show a synchronized Group; the stage keeps loading meanwhile.
        if (alive && reachesSyncGroup(channels, selection)) setState({ phase: { status: "checking" }, zoneSeconds: null });
        const { zoneSeconds, endsAt } = await content;
        const self = {
          publicationId: detail.id,
          channels,
          selection,
          schedule,
          endsAt: untilContentEnds(schedule, endsAt).ends_at,
          priority: detail.priority,
          isLayout: detail.publication_type === "composition",
        };
        const rows = await runSyncPhaseCheck(self, null, checkScheduleConflicts);
        if (alive) setState({ phase: { status: "done", self, rows }, zoneSeconds });
      })
      .catch(() => {
        if (alive) setState({ phase: { status: "failed" }, zoneSeconds: null });
      });
    return () => {
      alive = false;
    };
    // Once per open: the confirm mounts this fresh, and the saved Program cannot change under it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="mt-3 empty:hidden">
      <SyncPhaseNotice
        state={state.phase}
        zoneSeconds={state.zoneSeconds}
      />
    </div>
  );
}
