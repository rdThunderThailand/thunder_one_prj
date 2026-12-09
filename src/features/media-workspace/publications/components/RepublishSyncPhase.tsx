"use client";

import { useEffect, useState } from "react";
import { fetchChannels } from "../../channels/services/channels-api";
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
    const zones = loadProgramStage(detailToEditState(detail).content)
      .then(({ preview, assets }) =>
        compositionZoneDurations(preview, Object.fromEntries(assets.map((asset) => [asset.id, asset]))).map((zone) => zone.seconds),
      )
      .catch(() => null);
    fetchChannels()
      .then((channels) => {
        const self = {
          publicationId: detail.id,
          channels,
          selection: selectionFromTargets(detail.publication_targets ?? []),
          schedule,
          priority: detail.priority,
          isLayout: detail.publication_type === "composition",
        };
        // Say it is checking as soon as the Channels show a synchronized Group; the stage keeps loading meanwhile.
        if (alive && reachesSyncGroup(channels, self.selection)) setState({ phase: { status: "checking" }, zoneSeconds: null });
        return Promise.all([runSyncPhaseCheck(self, null, checkScheduleConflicts), zones]).then(([rows, zoneSeconds]) => {
          if (alive) setState({ phase: { status: "done", self, rows }, zoneSeconds });
        });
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
