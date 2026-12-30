// Server-only read of the transfer notices for the Topbar bell.
import { env } from "@/config/env";
import type { ReturnNoticeItem } from "../domain/return-notices";
import { transferNoticeItems, transferNoticesSchema } from "../domain/transfer-notices";

const TIMEOUT_MS = 8000;

/** `null`: the read failed, so the bell must not say there is nothing. No access, or a Core without transfers, is no notices. */
export async function loadTransferNotices(token: string, tenantId: string, admin: boolean): Promise<ReturnNoticeItem[] | null> {
  if (!env.assetWorkspaceMvp) return [];
  try {
    const res = await fetch(`${env.coreApiUrl}/api/core/v2/tenants/${tenantId}/asset-workspace/me/transfer-notices`, {
      headers: { "x-api-key": env.coreApiKey, Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.status === 403 || res.status === 404) return [];
    if (!res.ok) return null;
    return transferNoticeItems(transferNoticesSchema.parse((await res.json()).data), admin);
  } catch {
    return null;
  }
}
