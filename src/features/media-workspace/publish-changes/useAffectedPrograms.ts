"use client";

import { useEffect, useState } from "react";
import { fetchAffectedPrograms, type AffectedProgram, type ChangesKind } from "./publish-changes-api";

/** The Programs a Publish Changes on this Playlist/Layout would re-publish. `id` is `null` until the
 *  row exists on the server, so an unsaved new editor reports none. */
export function useAffectedPrograms(kind: ChangesKind, id: string | null) {
  const [state, setState] = useState<{ key: string; programs: AffectedProgram[] } | null>(null);
  const [tick, setTick] = useState(0);
  const key = `${kind}:${id}`;

  useEffect(() => {
    if (!id) return;
    let alive = true;
    fetchAffectedPrograms(kind, id)
      .then((data) => alive && setState({ key, programs: data.programs }))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [kind, id, key, tick]);

  /** Re-reads now and resolves to the fresh list, for a caller that must decide on it before it renders
   *  (the Save that opens Publish Changes). `savedId` is the row a first save has just created. */
  const refresh = async (savedId = id): Promise<AffectedProgram[]> => {
    if (!savedId) return [];
    const data = await fetchAffectedPrograms(kind, savedId);
    setState({ key: `${kind}:${savedId}`, programs: data.programs });
    return data.programs;
  };

  return {
    programs: id && state?.key === key ? state.programs : [],
    reload: () => setTick((t) => t + 1),
    refresh,
  };
}
