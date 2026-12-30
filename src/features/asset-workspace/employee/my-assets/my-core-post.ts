// Changes the caller makes to their own assets. Server-only and shared by the `/me` server actions; it is not in a "use server" file,
// because the browser could call it there with any path.
import { env } from "@/config/env";
import { readBlocked, type BlockedAsset } from "../../domain/assign-many";
import { reportAuth } from "../../services/asset-reports-api";

/** `uncertain`: the change may have been saved although no answer came back. */
export type MyCoreFailure = { ok: false; code: string; uncertain: boolean; blocked: BlockedAsset[] };
export type MyCoreResult<T> = { ok: true; data: T } | MyCoreFailure;

export const failed = (code: string, uncertain = false, blocked: BlockedAsset[] = []): MyCoreFailure => ({ ok: false, code, uncertain, blocked });

export async function post(path: string, body?: unknown): Promise<MyCoreResult<unknown>> {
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

export async function save(path: string, body?: unknown): Promise<{ ok: true } | MyCoreFailure> {
  const result = await post(path, body);
  return result.ok ? { ok: true } : result;
}
