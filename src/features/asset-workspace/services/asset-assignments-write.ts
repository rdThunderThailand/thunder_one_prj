import { z } from "zod";
import { assetDetailSchema, type AssetDetail } from "./asset-profile-contract.ts";
import { assignmentEventsPageSchema } from "./asset-assignments-contract.ts";
import { assetListSchema } from "./assets-list-types.ts";
import { readBlocked, type BlockedAsset } from "../domain/assign-many.ts";
import { transferRequestDetailSchema } from "../domain/asset-transfer-request.ts";
import type { requestAssetWorkspace } from "./asset-workspace-api";
import type { ProfileReadResult } from "./asset-profile-api";

export type AssignResult = { ok: true; data: AssetDetail } | { ok: false; code: string; uncertain: boolean };
type Transport = typeof requestAssetWorkspace;
export const ASSIGN_SEARCH_SIZE = 10;
// Loaded lazily so the checks run without the app's HTTP client.
const transportDefault: Transport = async (...args) => (await import("./asset-workspace-api")).requestAssetWorkspace(...args);
const failure = (error: unknown) => error && typeof error === "object" && "code" in error && typeof error.code === "string"
  ? { code: error.code, uncertain: "uncertain" in error && error.uncertain === true } : null;

async function read<T>(path: string, schema: z.ZodType<T>, context: string, signal: AbortSignal, transport: Transport): Promise<ProfileReadResult<T>> {
  try {
    const parsed = schema.safeParse(await transport("GET", path, undefined, { context, signal, timeout: 20000 }));
    return parsed.success ? { ok: true, data: parsed.data } : { ok: false, status: 502, code: "CONTRACT_MISMATCH", message: "" };
  } catch (error) {
    if (signal.aborted) throw error;
    // Screens pick their text from `code` (assignment-error-text.ts), never from a message.
    return { ok: false, status: 0, code: failure(error)?.code ?? "UNREACHABLE", message: "" };
  }
}

/** Select Asset: Available assets only; Core still decides who has a holder (`assignBlock` disables those rows). */
export type AssignAssetSearch = { q: string; page?: number; category_id?: string; location_id?: string };

export function searchAvailableAssets(context: string, search: AssignAssetSearch, signal: AbortSignal, transport: Transport = transportDefault) {
  const query = new URLSearchParams({ status: "Available", pageSize: String(ASSIGN_SEARCH_SIZE) });
  if (search.page && search.page > 1) query.set("page", String(search.page));
  if (search.q.trim()) query.set("q", search.q.trim());
  if (search.category_id) query.set("category_id", search.category_id);
  if (search.location_id) query.set("location_id", search.location_id);
  return read(`/list?${query}`, assetListSchema, context, signal, transport);
}

export function getRecentAssignments(context: string, assetId: string, signal: AbortSignal, transport: Transport = transportDefault) {
  return read(`/${encodeURIComponent(assetId)}/assignments?pageSize=3`, assignmentEventsPageSchema, context, signal, transport);
}

/** Never retried here: an uncertain result means the action may already have happened. */
async function postCustody(action: "assign" | "transfer" | "return" | "move-location", context: string, assetId: string, body: unknown, signal: AbortSignal,
  transport: Transport): Promise<AssignResult> {
  try {
    const data = await transport("POST", `/${encodeURIComponent(assetId)}/${action}`, body, { context, signal, creation: true });
    const parsed = assetDetailSchema.safeParse(data);
    return parsed.success && parsed.data.id === assetId ? { ok: true, data: parsed.data } : { ok: false, code: "INVALID_RESPONSE", uncertain: true };
  } catch (error) {
    const known = failure(error);
    if (known) return { ok: false, ...known };
    return { ok: false, code: signal.aborted ? "CANCELLED" : "CONNECTION_FAILED", uncertain: !signal.aborted };
  }
}

export const assignAsset = (context: string, assetId: string, body: unknown, signal: AbortSignal, transport: Transport = transportDefault) =>
  postCustody("assign", context, assetId, body, signal, transport);

export const transferAsset = (context: string, assetId: string, body: unknown, signal: AbortSignal, transport: Transport = transportDefault) =>
  postCustody("transfer", context, assetId, body, signal, transport);

export const returnAsset = (context: string, assetId: string, body: unknown, signal: AbortSignal, transport: Transport = transportDefault) =>
  postCustody("return", context, assetId, body, signal, transport);

export const moveAssetLocation = (context: string, assetId: string, body: unknown, signal: AbortSignal, transport: Transport = transportDefault) =>
  postCustody("move-location", context, assetId, body, signal, transport);

/** `blocked`: the refused assets. Core saves all of the list or none of it. */
export type AssignManyResult = { ok: true; count: number } | { ok: false; code: string; uncertain: boolean; blocked: BlockedAsset[] };
const manyCount = z.number().int().positive();
// The proxy refuses a lost session or organization without a code.
const PROXY_CODES: Record<number, string> = { 401: "UNAUTHENTICATED", 403: "PERMISSION_DENIED" };

/** Many assets in one request. Never retried here, as `postCustody`. */
async function postMany(path: string, response: z.ZodType<number>, context: string, body: unknown, signal: AbortSignal,
  transport: Transport): Promise<AssignManyResult> {
  try {
    const parsed = response.safeParse(await transport("POST", path, body, { context, signal, creation: true }));
    return parsed.success ? { ok: true, count: parsed.data } : { ok: false, code: "INVALID_RESPONSE", uncertain: true, blocked: [] };
  } catch (error) {
    const known = failure(error) ?? { code: "CONNECTION_FAILED", uncertain: true };
    const { status, details } = error as { status?: number; details?: unknown };
    return { ok: false, code: PROXY_CODES[status ?? 0] ?? known.code, uncertain: known.uncertain, blocked: readBlocked(details) };
  }
}

/** Many assets to one custodian. */
export const assignAssets = (context: string, body: unknown, signal: AbortSignal, transport: Transport = transportDefault) =>
  postMany("/assign", z.object({ assignedCount: manyCount }).transform((data) => data.assignedCount), context, body, signal, transport);

/** Receives assets whose holder asked to return them. */
export const receiveReturns = (context: string, body: unknown, signal: AbortSignal, transport: Transport = transportDefault) =>
  postMany("/receive", z.object({ receivedCount: manyCount }).transform((data) => data.receivedCount), context, body, signal, transport);

/** Asks each holder to return assets; one recall per holder. */
export const recallAssets = (context: string, body: unknown, signal: AbortSignal, transport: Transport = transportDefault) =>
  postMany("/recall", z.object({ recalledCount: manyCount }).transform((data) => data.recalledCount), context, body, signal, transport);

export const cancelRecalls = (context: string, body: unknown, signal: AbortSignal, transport: Transport = transportDefault) =>
  postMany("/recall/cancel", z.object({ cancelledCount: manyCount }).transform((data) => data.cancelledCount), context, body, signal, transport);

const transferredCount = z.object({ transferredCount: manyCount }).transform((data) => data.transferredCount);
const transferRequestPath = (batchId: string) => `/transfer-requests/${encodeURIComponent(batchId)}`;

/** Many assets to one new holder, at once. */
export const transferAssets = (context: string, body: unknown, signal: AbortSignal, transport: Transport = transportDefault) =>
  postMany("/transfer", transferredCount, context, body, signal, transport);

/** One request that waits for approval. `NOT_FOUND`: already approved, rejected or cancelled. */
export const getTransferRequest = (context: string, batchId: string, signal: AbortSignal, transport: Transport = transportDefault) =>
  read(transferRequestPath(batchId), transferRequestDetailSchema, context, signal, transport);

export const approveTransferRequest = (context: string, batchId: string, signal: AbortSignal, transport: Transport = transportDefault) =>
  postMany(`${transferRequestPath(batchId)}/approve`, transferredCount, context, undefined, signal, transport);

export const rejectTransferRequest = (context: string, batchId: string, body: unknown, signal: AbortSignal, transport: Transport = transportDefault) =>
  postMany(`${transferRequestPath(batchId)}/reject`, z.object({ rejectedCount: manyCount }).transform((data) => data.rejectedCount), context, body, signal, transport);

export type LifecycleResult = { ok: true; data: AssetDetail; historyId: string } | Extract<AssignResult, { ok: false }>;
const lifecycleResponse = z.object({ asset: assetDetailSchema, historyId: z.guid() });

export async function postLifecycle(action: "change-status" | "retire" | "dispose", context: string, assetId: string,
  body: unknown, signal: AbortSignal, transport: Transport = transportDefault): Promise<LifecycleResult> {
  try {
    const data = await transport("POST", `/${encodeURIComponent(assetId)}/${action}`, body, { context, signal, creation: true });
    const parsed = lifecycleResponse.safeParse(data);
    if (!parsed.success || parsed.data.asset.id !== assetId) return { ok: false, code: "INVALID_RESPONSE", uncertain: true };
    return { ok: true, data: parsed.data.asset, historyId: parsed.data.historyId };
  } catch (error) {
    const known = failure(error);
    if (known) return { ok: false, ...known };
    return { ok: false, code: signal.aborted ? "CANCELLED" : "CONNECTION_FAILED", uncertain: !signal.aborted };
  }
}
