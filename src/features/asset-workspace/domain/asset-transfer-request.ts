import { z } from "zod";
import { assignManyBody, type TransferRefusal } from "./assign-many.ts";
import type { AssignTarget } from "./assignment-assign.ts";
import type { AssetListRow } from "../services/assets-list-types.ts";

// An Asset Admin transfers several assets at once, or a holder asks and an Asset Admin approves or rejects
// (Thunder_Core docs/api/asset-workspace-transfers.md).

/** What Core takes in one transfer or request. */
export const TRANSFER_MAX_ASSETS = 50;
export const TRANSFER_REASON_MAX = 500;

const reference = z.object({ id: z.string(), name: z.string().nullable() });

/** The open request on a list row or an asset. `count`: the assets of the whole request, also those not on this page. */
export const transferRequestSchema = z.object({
  batchId: z.string(), requestedAt: z.string(), requestedBy: reference, to: reference, count: z.number().int().positive(),
});
export type TransferRequest = z.infer<typeof transferRequestSchema>;

/** One open request with its assets, for the review and for the caller's own requests. */
export const transferRequestDetailSchema = z.object({
  batchId: z.string(), requestedAt: z.string(), reason: z.string(),
  requestedBy: reference, from: reference, to: reference,
  /** null: the assets stay where they are. */
  newLocation: reference.nullable(),
  assets: z.array(z.object({
    id: z.string(), name: z.string(), assetTag: z.string(), serialNumber: z.string().nullable(),
    category: reference.extend({ iconKey: z.string().nullable().optional() }).nullable(),
    thumbnailUrl: z.string().nullable(), status: z.string(), condition: z.string().nullable(), location: reference.nullable(),
  })),
});
export type TransferRequestDetail = z.infer<typeof transferRequestDetailSchema>;
export const myTransferRequestsSchema = z.array(transferRequestDetailSchema);

/** The number of waiting requests, from `me/transfer-notices`. */
export const transferWaitingCountSchema = z.object({ waitingCount: z.number().int().nonnegative().default(0) })
  .transform((data) => data.waitingCount);

type Row = Pick<AssetListRow, "status" | "condition" | "custody" | "return_request" | "transfer_request">;
/** Core's own codes for one asset; the new holder is not known yet, so `same_holder` cannot come from here. */
export type TransferBlock = Exclude<TransferRefusal, "same_holder"> | "empty" | "too_many";

/** The same order as Core, so the reason before and after sending is the same. */
function rowBlock(row: Row): TransferBlock | null {
  if (row.transfer_request) return "waiting_transfer";
  if (row.return_request) return "waiting_return";
  if (row.status !== "Assigned" || !row.custody) return "status";
  return row.condition === "Good" || row.condition === "Fair" ? null : "condition";
}

/** Why an Asset Admin cannot transfer all the ticked rows at once, or null when they can. */
export function directTransferBlock(rows: readonly Row[]): TransferBlock | null {
  if (!rows.length) return "empty";
  if (rows.length > TRANSFER_MAX_ASSETS) return "too_many";
  return rows.map(rowBlock).find((block) => block !== null) ?? null;
}

/** The same for a holder's request: only assets a person holds. The page lists only the caller's own. */
export function transferRequestBlock(rows: readonly Row[]): TransferBlock | null {
  return directTransferBlock(rows) ?? (rows.some((row) => row.custody?.type !== "person") ? "status" : null);
}

/** The one open request every ticked row belongs to. `mixed`: another request, or an asset that is not waiting, is ticked too. */
export function sharedTransferRequest(rows: readonly Pick<Row, "transfer_request">[]):
  { block: null; request: TransferRequest } | { block: "none" | "mixed" } {
  const request = rows.find((row) => row.transfer_request)?.transfer_request;
  if (!request) return { block: "none" };
  return rows.every((row) => row.transfer_request?.batchId === request.batchId) ? { block: null, request } : { block: "mixed" };
}

/** Opens one request on the Assets list, where an Asset Admin approves or rejects it. */
export const transferHref = (batchId: string) => `/asset-workspace/assets?${new URLSearchParams({ transfer: batchId })}`;

const newLocation = (locationId: string | null) => (locationId ? { newLocationId: locationId } : {});

export function transferManyBody(rows: readonly Pick<AssetListRow, "id" | "updated_at">[], input: {
  target: Pick<AssignTarget, "type" | "id">; locationId: string | null; reason: string;
}) {
  const reason = input.reason.trim();
  return { ...assignManyBody(rows, input.target), ...newLocation(input.locationId), ...(reason ? { reason } : {}) };
}

export function transferRequestBody(rows: readonly Pick<AssetListRow, "id">[], input: { toUserId: string; locationId: string | null; reason: string }) {
  return { toUserId: input.toUserId, ...newLocation(input.locationId), reason: input.reason.trim(), assetIds: rows.map((row) => row.id) };
}

/** The same rules as Core, for a server action that the browser can call with anything. */
export const transferRequestBodySchema = z.object({
  toUserId: z.guid(), newLocationId: z.guid().optional(), reason: z.string().trim().min(1).max(TRANSFER_REASON_MAX),
  assetIds: z.array(z.guid()).min(1).max(TRANSFER_MAX_ASSETS),
});

export const rejectTransferBody = (reason: string) => ({ reason: reason.trim() });
