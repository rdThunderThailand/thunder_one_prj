import { z } from "zod";
import type { AssetCategory } from "./asset-category.ts";

export interface CategoryDraft {
  name: string;
  code: string;
  parentId: string;
  description: string;
  isSerialRequired: boolean;
  /** Empty means the default icon. */
  iconKey: string;
}
export type CategoryField = keyof CategoryDraft;
export type CategoryFormErrors = Partial<Record<CategoryField, true>>;
export const emptyCategoryDraft: CategoryDraft = {
  name: "", code: "", parentId: "", description: "", isSerialRequired: false, iconKey: "",
};
export const characterCount = (value: string) => Array.from(value).length;

const draftSchema = z.object({
  name: z.string().trim().min(1).refine((value) => characterCount(value) <= 255),
  code: z.string().trim().max(100).regex(/^[a-zA-Z0-9_-]*$/),
  parentId: z.union([z.literal(""), z.guid()]),
  description: z.string().trim().refine((value) => characterCount(value) <= 500),
  isSerialRequired: z.boolean(),
  iconKey: z.string(),
}).strict();

export function validateCategoryDraft(draft: CategoryDraft) {
  const parsed = draftSchema.safeParse(draft);
  if (!parsed.success) {
    const fields: CategoryFormErrors = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as CategoryField;
      if (key in emptyCategoryDraft) fields[key] = true;
    }
    return { ok: false as const, fields };
  }
  const { name, code, parentId, description, isSerialRequired, iconKey } = parsed.data;
  return { ok: true as const, input: {
    name, ...(code ? { code } : {}), parentId: parentId || null,
    description: description || null, isSerialRequired, ...(iconKey ? { iconKey } : {}),
  } };
}
export type CategoryCreateInput = Extract<ReturnType<typeof validateCategoryDraft>, { ok: true }>["input"];

const pathOrder = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

/** Adds a "Parent › Child" label and sorts by it, so the parent picker shows where each category sits. */
export function withCategoryPaths<T extends AssetCategory>(options: readonly T[], categories: readonly AssetCategory[]) {
  const byId = new Map(categories.map((category) => [category.id, category]));
  return options.map((option) => {
    const names = [option.name];
    const seen = new Set([option.id]);
    for (let parent = byId.get(option.parentId ?? ""); parent && !seen.has(parent.id); parent = byId.get(parent.parentId ?? "")) {
      seen.add(parent.id);
      names.unshift(parent.name);
    }
    return { ...option, label: names.join(" › ") };
  }).sort((left, right) => pathOrder.compare(left.label, right.label));
}

export function activeCategoryParents(categories: readonly AssetCategory[]) {
  return withCategoryPaths(categories.filter((category) => category.status === "Active"), categories);
}

/** The fields Core refused. The windows choose the Thai text. */
export function categoryErrorFields(code: string, details: unknown): CategoryFormErrors {
  if (code === "DUPLICATE_NAME") return { name: true };
  if (code === "DUPLICATE_CODE") return { code: true };
  if (code === "INVALID_PARENT" || code === "HIERARCHY_LOOP") return { parentId: true };
  const fields: CategoryFormErrors = {};
  if (code === "VALIDATION") {
    const direct = z.record(z.string(), z.array(z.string())).safeParse(details);
    const wrapped = z.object({ fieldErrors: z.record(z.string(), z.array(z.string())) }).safeParse(details);
    const errors = direct.success ? direct.data : wrapped.success ? wrapped.data.fieldErrors : {};
    for (const key of Object.keys(emptyCategoryDraft) as CategoryField[]) {
      if (errors[key]?.length) fields[key] = true;
    }
  }
  return fields;
}
