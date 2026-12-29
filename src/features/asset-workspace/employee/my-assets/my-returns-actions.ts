"use server";

// Return requests and recalls of the caller's own assets as server actions, like My Tasks: the browser proxy does not carry `/me`.
// Core runs every rule (Thunder_Core docs/api/asset-workspace-returns.md) and saves all assets of a call or none.
import type { z } from "zod";
import { env } from "@/config/env";
import { readBlocked, type BlockedAsset } from "../../domain/assign-many";
import { getSession } from "@/features/auth/services/get-session";
import { recallSchema, type Recall } from "../../domain/asset-recall";
import type { returnRequestBody } from "../../domain/asset-return-request";
import { reportAuth, reportGet } from "../../services/asset-reports-api";
import {
  completedRegistrationUploadSchema, reserveRegistrationSchema, reservedRegistrationUploadSchema,
} from "../../services/asset-registration-write-contract";

/** `uncertain`: the change may have been saved although no answer came back. */
export type MyReturnFailure = { ok: false; code: string; uncertain: boolean; blocked: BlockedAsset[] };
export type MyReturnResult<T> = { ok: true; data: T } | MyReturnFailure;

const failed = (code: string, uncertain = false, blocked: BlockedAsset[] = []): MyReturnFailure => ({ ok: false, code, uncertain, blocked });

async function post(path: string, body?: unknown): Promise<MyReturnResult<unknown>> {
  const auth = await reportAuth();
  if (!auth) return failed("UNAUTHENTICATED");
  try {
    const res = await fetch(`${env.coreApiUrl}/api/core/v2/tenants/${auth.tenantId}/asset-workspace/me/${path}`, {
      method: "POST",
      headers: { "x-api-key": env.coreApiKey, Authorization: `Bearer ${auth.token}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
    const json = await res.json().catch(() => null);
    if (res.ok) return json?.data ? { ok: true, data: json.data } : failed("INVALID_RESPONSE", true);
    if (res.status === 401) return failed("UNAUTHENTICATED");
    return failed(json?.error?.code ?? "REQUEST_FAILED", res.status >= 500, readBlocked(json?.error?.details));
  } catch {
    return failed("CONNECTION_FAILED", true);
  }
}

async function save(path: string, body: unknown): Promise<{ ok: true } | MyReturnFailure> {
  const result = await post(path, body);
  return result.ok ? { ok: true } : result;
}

export async function requestReturnAction(body: ReturnType<typeof returnRequestBody>) {
  return save("return-requests", body);
}

export async function cancelReturnAction(assetId: string) {
  return save("return-requests/cancel", { assetIds: [assetId] });
}

const recallPath = (batchId: string) => `recalls/${encodeURIComponent(batchId)}`;

/** `NOT_FOUND`: answered or cancelled already, or not the caller's. */
export async function readRecallAction(batchId: string): Promise<MyReturnResult<Recall>> {
  const auth = await reportAuth();
  if (!auth) return failed("UNAUTHENTICATED");
  const body = await reportGet<unknown>(`/tenants/${auth.tenantId}/asset-workspace/me/${recallPath(batchId)}`, auth.token);
  if (body === "unavailable") return failed("NOT_FOUND");
  const parsed = recallSchema.safeParse(body);
  if (!parsed.success) return failed("INVALID_RESPONSE");
  if (parsed.data.holder) return { ok: true, data: parsed.data };
  const session = await getSession();
  return { ok: true, data: { ...parsed.data, holder: session === "forbidden" ? null : { id: session.userId ?? "", name: session.userName } } };
}

export async function confirmRecallAction(batchId: string, body: ReturnType<typeof returnRequestBody>) {
  return save(`${recallPath(batchId)}/confirm`, body);
}

export async function declineRecallAction(batchId: string, reason: string) {
  return save(`${recallPath(batchId)}/decline`, { reason });
}

export async function reserveReturnPhotoAction(input: z.infer<typeof reserveRegistrationSchema>): Promise<MyReturnResult<z.infer<typeof reservedRegistrationUploadSchema>>> {
  const body = reserveRegistrationSchema.safeParse(input);
  if (!body.success) return failed("VALIDATION");
  const result = await post("return-uploads", body.data);
  if (!result.ok) return result;
  const parsed = reservedRegistrationUploadSchema.safeParse(result.data);
  return parsed.success ? { ok: true, data: parsed.data } : failed("INVALID_RESPONSE");
}

export async function completeReturnPhotoAction(uploadId: string): Promise<MyReturnResult<z.infer<typeof completedRegistrationUploadSchema>>> {
  const result = await post(`return-uploads/${encodeURIComponent(uploadId)}/complete`);
  if (!result.ok) return result;
  const parsed = completedRegistrationUploadSchema.safeParse(result.data);
  return parsed.success ? { ok: true, data: parsed.data } : failed("INVALID_RESPONSE");
}
