import { useEffect, useRef, useState } from "react";
import type { AssetCategoryDetail, CategoryReadResult, CategoryStatus } from "../domain/asset-category";
import { getCategory } from "../services/asset-categories-api";
import type { SectionSeed } from "../services/assets-list-seed";
import { seededRead } from "../services/seeded-read";
import { setAssetCategoryStatus, type CategoryStatusFailure } from "../services/asset-category-status";

interface Snapshot {
  version: number;
  result: CategoryReadResult<AssetCategoryDetail>;
  /** When the data arrived. */
  at: string;
}

/** The route keys this hook's owner by tenant, user and category ID. */
export function useCategoryDetail(context: string, id: string, seed?: SectionSeed<AssetCategoryDetail>) {
  const [version, setVersion] = useState(0);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<CategoryStatusFailure | null>(null);
  const flight = useRef(false);
  // Changes when a status change starts and ends: a read from before either point may hold the old status.
  const writes = useRef(0);
  const mounted = useRef(true);
  const mutation = useRef<AbortController | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; mutation.current?.abort(); };
  }, []);

  useEffect(() => {
    let alive = true;
    const controller = new AbortController();
    const started = writes.current;
    function show(result: Snapshot["result"]) {
      if (!alive || flight.current || writes.current !== started) return;
      setSnapshot((previous) => {
        // A failed refresh keeps the data on screen and its time, unless access was lost or the category is gone.
        const keep = !result.ok && ![401, 403, 404].includes(result.status) && previous?.version === version && previous.result.ok;
        return keep ? previous : { version, result, at: new Date().toISOString() };
      });
    }
    // Refreshing the route sends a new seed: the page shows it without going back to its loading state.
    void seededRead(seed, `${context}:${id}`, () => getCategory(context, id, controller.signal)).then(show).catch(() => show({
      ok: false, status: 503, message: "The category could not be loaded. Check your connection and retry.",
    }));
    return () => { alive = false; controller.abort(); };
  }, [context, id, version, seed]);

  useEffect(() => {
    if (!sending) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [sending]);

  const pending = snapshot === null || snapshot.version !== version;
  const result = snapshot?.result;
  const data = result?.ok ? result.data : null;
  const error = result && !result.ok && !pending ? result : null;

  function retry() {
    if (flight.current) return;
    setFailure(null);
    setVersion((value) => value + 1);
  }

  /** Shows a category that was just saved or read elsewhere; a read that started before it is dropped. */
  function replace(saved: AssetCategoryDetail) {
    writes.current += 1;
    setFailure(null);
    setSnapshot({ version, result: { ok: true, data: saved }, at: new Date().toISOString() });
  }

  /** Returns the changed category, or null when it failed. */
  async function changeStatus(status: CategoryStatus) {
    if (flight.current || pending || !data) return null;
    flight.current = true;
    writes.current += 1;
    setSending(true);
    setFailure(null);
    const controller = new AbortController();
    mutation.current = controller;
    const changed = await setAssetCategoryStatus(context, data, status, controller.signal);
    if (!mounted.current) return null;
    flight.current = false;
    writes.current += 1;
    setSending(false);
    if (changed.ok) {
      setSnapshot({ version, result: { ok: true, data: changed.data }, at: new Date().toISOString() });
      return changed.data;
    }
    setFailure(changed);
    if (changed.uncertain || changed.code === "STALE") setVersion((value) => value + 1);
    return null;
  }

  return { data, error, pending, updatedAt: data ? snapshot?.at : undefined, sending, failure, retry, replace, changeStatus };
}
