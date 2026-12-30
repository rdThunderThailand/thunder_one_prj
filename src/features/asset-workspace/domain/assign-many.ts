import { z } from "zod";
import { assetAssignBlock, type AssignTarget } from "./assignment-assign.ts";
import type { AssetListRow } from "../services/assets-list-types.ts";

/** Why Core refuses to transfer an asset. Only transfers send it. */
const TRANSFER_REFUSALS = ["status", "condition", "same_holder", "waiting_transfer", "waiting_return"] as const;
export type TransferRefusal = (typeof TRANSFER_REFUSALS)[number];

/** `lifecycleStatus` is what Core has now; null when the asset is gone. */
const blockedSchema = z.object({
  blocked: z.array(z.object({
    assetId: z.string(), code: z.string(), lifecycleStatus: z.string().nullable(),
    // A reason this app does not know yet must not hide which assets were refused.
    reason: z.enum(TRANSFER_REFUSALS).nullable().optional().catch(null),
  })).min(1),
});
export type BlockedAsset = z.infer<typeof blockedSchema>["blocked"][number];

type Row = Pick<AssetListRow, "id" | "status" | "condition" | "custody">;

/** The button works only when every selected asset can be assigned. */
export function canAssignAll(rows: readonly Row[]) {
  return rows.length > 0 && rows.every((row) => !assetAssignBlock({ ...row, lifecycleStatus: row.status }));
}

export function assignManyBody(rows: readonly Pick<AssetListRow, "id" | "updated_at">[], target: Pick<AssignTarget, "type" | "id">) {
  return {
    target: { type: target.type, id: target.id },
    assets: rows.map((row) => ({ assetId: row.id, expectedUpdatedAt: row.updated_at })),
  };
}

/** The refused assets in Core's error details; empty when the error is about something else. */
export function readBlocked(details: unknown): BlockedAsset[] {
  const parsed = blockedSchema.safeParse(details);
  return parsed.success ? parsed.data.blocked : [];
}
