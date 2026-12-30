import { z } from "zod";
import { RETURN_MAX_ASSETS, waitingRows } from "./asset-return-request.ts";
import type { AssetListRow } from "../services/assets-list-types.ts";

// An Asset Admin recalls assets and each holder confirms or declines (Thunder_Core docs/api/asset-workspace-returns.md).

type Row = Pick<AssetListRow, "id" | "status" | "custody" | "return_request" | "transfer_request">;

/** What a recall of the ticked rows takes, or why there is none. Core refuses departments' assets, so they are left out. */
export function recallChoice<T extends Row>(rows: readonly T[]):
  { block: "not-assigned" | "waiting-transfer" | "departments" | "too-many" } | { block: null; people: T[]; departments: T[] } {
  if (!rows.length || waitingRows(rows) !== "none" || rows.some((row) => row.status !== "Assigned" || !row.custody)) return { block: "not-assigned" };
  if (rows.some((row) => row.transfer_request)) return { block: "waiting-transfer" };
  const people = rows.filter((row) => row.custody?.type === "person");
  if (!people.length) return { block: "departments" };
  if (people.length > RETURN_MAX_ASSETS) return { block: "too-many" };
  return { block: null, people, departments: rows.filter((row) => row.custody?.type !== "person") };
}

export const recallBody = (rows: readonly Pick<AssetListRow, "id" | "updated_at">[]) =>
  ({ assets: rows.map((row) => ({ assetId: row.id, expectedUpdatedAt: row.updated_at })) });

const person = z.object({ id: z.string(), name: z.string().nullable() });
/** One recall that waits for the caller's answer. */
export const recallSchema = z.object({
  batchId: z.string(),
  recalledBy: person,
  // Absent from a Core that does not name the holder; the reader is the holder.
  holder: person.nullable().optional(),
  assets: z.array(z.object({
    id: z.string(), name: z.string(), assetTag: z.string(),
    category: z.object({ iconKey: z.string().nullable().optional() }).nullable(),
  })).min(1),
});

export type Recall = z.infer<typeof recallSchema>;

/** Opens one recall on a page its holder can open: an Asset Admin has no My Assets page. */
export const recallHref = (batchId: string, admin: boolean) =>
  `/asset-workspace/${admin ? "assets" : "my-assets"}?${new URLSearchParams({ recall: batchId })}`;
