import { z } from "zod";
import { isTransferBlockedBy, type AssetCondition } from "./asset-condition.ts";
import type { TransferRequest } from "./asset-transfer-request.ts";
import type { StatusTone } from "./status-tone.ts";

// A holder asks to return an asset, or confirms an Asset Admin's recall, and the Asset Admin receives it (Thunder_Core docs/api/asset-workspace-returns.md).

/** What Core takes in one request, cancel or receipt. */
export const RETURN_MAX_ASSETS = 50;
export const RETURN_MAX_PHOTOS = 5;
export const RETURN_NOTE_MAX = 500;
export const RETURN_REQUESTED_TONE: StatusTone = "yellow";

export const returnRequestSchema = z.object({
  requestedAt: z.string(),
  requestedBy: z.object({ id: z.string(), name: z.string().nullable() }),
  note: z.string().nullable(),
  condition: z.string().nullable(),
  photoCount: z.number().int().nonnegative(),
  // A Core without recalls sends none of these, and every open request then waits for receipt.
  batchId: z.string().nullable().default(null),
  /** Started by an Asset Admin, who is then `requestedBy`; the condition and photos stay the holder's. */
  recalled: z.boolean().default(false),
  confirmedAt: z.string().nullable().default(null),
  /** `awaiting_holder`: recalled and not answered yet. Only `awaiting_receipt` can be received. */
  state: z.enum(["awaiting_holder", "awaiting_receipt"]).default("awaiting_receipt"),
});
/** One asset's detail also has the photos; their links last an hour, null when Storage could not sign one. */
export const returnRequestDetailSchema = returnRequestSchema.extend({
  photos: z.array(z.object({ fileId: z.string(), filename: z.string(), url: z.string().nullable() })),
});
export type ReturnRequest = z.infer<typeof returnRequestSchema>;
export type ReturnRequestDetail = z.infer<typeof returnRequestDetailSchema>;

export type ReturnState = ReturnRequest["state"];

type Row = { status: string; custody: { type: string } | null; return_request: ReturnRequest | null; transfer_request: TransferRequest | null };

/** The holder can ask only for an Assigned asset that is not waiting already, for a return or a transfer. */
export const canRequestReturn = (row: Row) =>
  row.status === "Assigned" && row.custody?.type === "person" && !row.return_request && !row.transfer_request;

/** The state every row shares, `none` when no row waits. `mixed`: they differ, so no return action fits them all. */
export function waitingRows(rows: readonly Pick<Row, "return_request">[]): "none" | "mixed" | "too-many" | ReturnState {
  const [state = "none", ...others] = new Set(rows.map((row) => row.return_request?.state ?? "none"));
  if (others.length) return "mixed";
  return state !== "none" && rows.length > RETURN_MAX_ASSETS ? "too-many" : state;
}

/** The Assets list with only this waiting asset, where it can be received or its recall cancelled. */
export const waitingHref = (state: ReturnState, assetTag: string) =>
  `/asset-workspace/assets?${new URLSearchParams({ [state === "awaiting_holder" ? "return_recalled" : "return_requested"]: "true", q: assetTag })}`;

/** Why Core refuses another action on a waiting asset. */
export const waitingReason = (state: ReturnState) => (state === "awaiting_holder" ? "Waiting for the holder" : "Receive the return first");

/** Damaged or Unusable goes to In Maintenance, and then a photo and a note are required. */
export const needsEvidence = (condition: AssetCondition | null) => condition !== null && isTransferBlockedBy(condition);

export type RequestDraft = { condition: AssetCondition | null; photoFileIds: string[] };
export function returnRequestBody(items: readonly ({ id: string } & RequestDraft)[]) {
  return {
    assets: items.map((item) => ({
      assetId: item.id,
      ...(item.condition ? { condition: item.condition } : {}),
      ...(item.photoFileIds.length ? { photoFileIds: item.photoFileIds } : {}),
    })),
  };
}

export type ReceiveDraft = { condition: AssetCondition | null; note: string; photoFileIds: string[] };
/** What is still missing before this asset can be received. */
export function receiveMissing(draft: ReceiveDraft): "condition" | "photo" | "note" | null {
  if (!draft.condition) return "condition";
  if (!needsEvidence(draft.condition)) return null;
  if (!draft.photoFileIds.length) return "photo";
  return draft.note.trim() ? null : "note";
}

export function receiveBody(items: readonly ({ id: string; updated_at: string } & ReceiveDraft)[]) {
  return {
    assets: items.map((item) => {
      // The fields show only for a damaged asset, so what was typed before the condition changed back is not sent.
      const evidence = needsEvidence(item.condition);
      return {
        assetId: item.id, expectedUpdatedAt: item.updated_at, condition: item.condition,
        ...(evidence ? { note: item.note.trim(), evidenceFileIds: item.photoFileIds } : {}),
      };
    }),
  };
}
