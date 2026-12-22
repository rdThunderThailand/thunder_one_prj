"use client";

import { useEffect, useState } from "react";
import { isTakingLong, MOVING, type ScreenRow } from "../delivery-progress";
import { readOutranking, type Outranking } from "../outranking";
import { checkScheduleConflicts } from "../services/publications-api";
import type { PublicationDetail, ScheduleConflict } from "../types";

type Request = Parameters<typeof checkScheduleConflicts>[0];

/**
 * Which more important Programs have the screens still waiting. Asked only while no screen plays and it takes long.
 * shortcut: asked once per set of waiting screens; ask again on a timer if operators miss a Program published after that.
 */
export function useOutranking(id: string, detail: PublicationDetail, rows: ScreenRow[], now: Date): Outranking | null {
  const [loaded, setLoaded] = useState<{ key: string; conflicts: ScheduleConflict[] } | null>(null);
  const { schedule } = detail;
  const waiting = rows.filter((row) => MOVING.includes(row.code)).map((row) => row.target.device_id).sort();
  const isAsked = schedule && isTakingLong(detail, rows, now) && !rows.some((row) => row.code === "playing");
  const request: Request | null = isAsked ? { publication_id: id, device_ids: waiting, ...schedule, priority: detail.priority } : null;
  const key = request ? JSON.stringify(request) : null;

  useEffect(() => {
    if (!key) return;
    let alive = true;
    checkScheduleConflicts(JSON.parse(key) as Request)
      .then((conflicts) => alive && setLoaded({ key, conflicts }))
      // The warning keeps its general text.
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [key]);

  return schedule && loaded && loaded.key === key ? readOutranking(loaded.conflicts, schedule, waiting, now) : null;
}
