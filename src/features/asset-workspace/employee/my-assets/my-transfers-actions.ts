"use server";

// The holder's transfer requests as server actions, like the return requests: the browser proxy does not carry `/me`.
// The browser can call these with anything, so the arguments are checked here, and the account and organization come from the session only.
// Core runs every rule (Thunder_Core docs/api/asset-workspace-transfers.md).
import { z } from "zod";
import { env } from "@/config/env";
import { getAuthToken, getSession } from "@/features/auth/services/get-session";
import { transferRequestBodySchema, type transferRequestBody } from "../../domain/asset-transfer-request";
import { failed, save } from "./my-core-post";
import { newHoldersFrom, newHoldersQuery, type NewHolders } from "./new-holders";

/** The browser sends its server actions one after another, so a search that hangs would hold back the request itself. */
const SEARCH_TIMEOUT_MS = 10_000;

export async function requestTransferAction(input: ReturnType<typeof transferRequestBody>) {
  const body = transferRequestBodySchema.safeParse(input);
  return body.success ? save("transfer-requests", body.data) : failed("VALIDATION");
}

/** Cancels the whole request. `NOT_FOUND`: closed already, or not the caller's. */
export async function cancelTransferAction(batchId: string) {
  const id = z.guid().safeParse(batchId);
  return id.success ? save(`transfer-requests/${id.data}/cancel`) : failed("VALIDATION");
}

/** People who can become the new holder; null when the search failed, which is not the same as nobody found. */
export async function searchNewHoldersAction(search: string): Promise<NewHolders | null> {
  const query = newHoldersQuery(search);
  if (query === null) return null;
  const session = await getSession();
  const token = await getAuthToken();
  if (session === "forbidden" || !session.tenantId || !session.userId || !token) return null;
  try {
    const res = await fetch(`${env.coreApiUrl}/api/core/v1/tenants/${session.tenantId}/members?${query}`, {
      headers: { "x-api-key": env.coreApiKey, Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(SEARCH_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    return newHoldersFrom((await res.json())?.data, session.userId);
  } catch {
    return null;
  }
}
