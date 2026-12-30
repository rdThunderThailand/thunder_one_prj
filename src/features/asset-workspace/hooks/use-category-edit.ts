import { useEffect, useRef, useState } from "react";
import type { AssetCategoryDetail } from "../domain/asset-category";
import { categoryEditDraft, categoryEditPatch } from "../domain/category-edit";
import type { CategoryDraft, CategoryField, CategoryFormErrors } from "../domain/category-form";
import { getCategory } from "../services/asset-categories-api";
import { updateAssetCategory, type CategoryEditFailure } from "../services/asset-category-edit";

/** Edits the category as it was when the window opened: a page refresh never replaces what the user typed. */
export function useCategoryEdit(context: string, opened: AssetCategoryDetail, reloadParents: () => void) {
  const [category, setCategory] = useState(opened);
  const [draft, setDraft] = useState(() => categoryEditDraft(opened));
  const [fields, setFields] = useState<CategoryFormErrors>({});
  const [failure, setFailure] = useState<CategoryEditFailure | null>(null);
  const [phase, setPhase] = useState<"idle" | "sending" | "reloading" | "uncertain" | "success">("idle");
  const [reloadFailed, setReloadFailed] = useState(false);
  const flight = useRef(false);
  const mounted = useRef(true);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; controller.current?.abort(); };
  }, []);
  useEffect(() => {
    if (phase !== "sending" && phase !== "uncertain") return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [phase]);
  const validation = categoryEditPatch(category, draft);
  const locked = phase !== "idle";
  const stale = failure?.code === "STALE";

  function patch(changes: Partial<CategoryDraft>) {
    if (locked || flight.current) return;
    setDraft((previous) => ({ ...previous, ...changes }));
    const remaining = { ...fields };
    for (const key of Object.keys(changes) as CategoryField[]) delete remaining[key];
    setFields(remaining);
    // A message about another field stays until that field changes; a stale category stays stale.
    if (!stale && !Object.values(remaining).some(Boolean)) setFailure(null);
  }

  function blur(field: CategoryField) {
    if (locked) return;
    const issue = validation.ok ? undefined : validation.fields[field];
    if (issue) setFields((previous) => ({ ...previous, [field]: issue }));
  }

  async function submit() {
    if (locked || flight.current || stale) return null;
    setFailure(null);
    setFields(validation.ok ? {} : validation.fields);
    if (!validation.ok || !validation.dirty) return null;
    flight.current = true;
    setPhase("sending");
    const abort = new AbortController();
    controller.current = abort;
    const result = await updateAssetCategory(context, category.id, validation.input, abort.signal);
    if (!mounted.current) return null;
    if (result.ok) { setPhase("success"); return result.data; }
    flight.current = result.uncertain;
    setPhase(result.uncertain ? "uncertain" : "idle");
    setFailure(result);
    setFields(result.fields);
    if (result.code === "INVALID_PARENT" || result.code === "HIERARCHY_LOOP") reloadParents();
    return null;
  }

  /** Replaces the form with the latest saved category. */
  async function reload() {
    if (locked || flight.current) return null;
    flight.current = true;
    setPhase("reloading");
    setReloadFailed(false);
    const abort = new AbortController();
    controller.current = abort;
    const result = await getCategory(context, category.id, abort.signal).catch(() => null);
    if (!mounted.current) return null;
    flight.current = false;
    setPhase("idle");
    if (!result?.ok) { setReloadFailed(true); return null; }
    setCategory(result.data);
    setDraft(categoryEditDraft(result.data));
    setFields({});
    setFailure(null);
    reloadParents();
    return result.data;
  }

  return { category, draft, fields, failure, phase, locked, stale, reloadFailed, patch, blur, submit, reload,
    canSave: !locked && !stale && (!validation.ok || validation.dirty) };
}
