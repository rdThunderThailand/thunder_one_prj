"use server";

// Return requests and recalls of the caller's own assets as server actions, like My Tasks: the browser proxy does not carry `/me`.
// Core runs every rule (Thunder_Core docs/api/asset-workspace-returns.md) and saves all assets of a call or none.
import type { z } from "zod";
import { getSession } from "@/features/auth/services/get-session";
import { recallSchema, type Recall } from "../../domain/asset-recall";
import type { returnRequestBody } from "../../domain/asset-return-request";
import { reportAuth, reportGet } from "../../services/asset-reports-api";
import {
  completedRegistrationUploadSchema, reserveRegistrationSchema, reservedRegistrationUploadSchema,
} from "../../services/asset-registration-write-contract";
import { failed, post, save, type MyCoreFailure, type MyCoreResult } from "./my-core-post";

export type MyReturnFailure = MyCoreFailure;
export type MyReturnResult<T> = MyCoreResult<T>;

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
