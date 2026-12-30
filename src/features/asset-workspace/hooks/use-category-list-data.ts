import { useEffect, useState } from "react";
import type { AssetCategory, CategoryReadResult } from "../domain/asset-category";
import { getCategories } from "../services/asset-categories-api";
import type { SectionSeed } from "../services/assets-list-seed";
import { seededRead } from "../services/seeded-read";

interface Snapshot {
  context: string;
  version: number;
  result: CategoryReadResult<AssetCategory[]>;
  /** When the data arrived. */
  at: string;
}

export function useCategoryListData(context: string, seed?: SectionSeed<AssetCategory[]>) {
  const [version, setVersion] = useState(0);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);

  useEffect(() => {
    let alive = true;
    const controller = new AbortController();
    function show(result: Snapshot["result"]) {
      if (!alive) return;
      setSnapshot((previous) => {
        // A failed refresh keeps the data on screen and its time, unless access was lost.
        const keep = !result.ok && ![401, 403].includes(result.status)
          && previous?.context === context && previous.version === version && previous.result.ok;
        return keep ? previous : { context, version, result, at: new Date().toISOString() };
      });
    }
    // Refreshing the route sends a new seed: the page shows it without going back to its loading state.
    void seededRead(seed, context, () => getCategories(context, controller.signal)).then(show).catch(() => show({
      ok: false, status: 503, message: "Categories could not be loaded. Retry this section.",
    }));
    return () => { alive = false; controller.abort(); };
  }, [context, version, seed]);

  const shown = snapshot?.context === context && snapshot.version === version ? snapshot : null;
  const current = shown?.result ?? null;
  return {
    data: current?.ok ? current.data : null,
    error: current && !current.ok ? current : null,
    pending: current === null,
    updatedAt: current?.ok ? shown?.at : undefined,
    retry: () => setVersion((value) => value + 1),
  };
}
