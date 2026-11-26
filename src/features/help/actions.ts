"use server";

import { env } from "@/config/env";
import { getAuthToken, getSession } from "@/features/auth/services/get-session";

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const NOT_ALLOWED = "Publishing needs platform super admin access.";

/** The only write in Help: asks Core to publish one Guide. Core checks the super admin and the rules again. */
export async function publishHelpGuide(slug: string): Promise<{ ok: true } | { error: string }> {
  const session = await getSession();
  if (session === "forbidden" || !session.isSuperAdmin) return { error: NOT_ALLOWED };
  if (!SLUG.test(slug)) return { error: "This guide no longer exists. Refresh the page." };
  const token = await getAuthToken();
  if (!token || !env.coreApiUrl || !env.coreApiKey) return { error: "Could not connect to Help. Try again." };
  try {
    const response = await fetch(`${env.coreApiUrl}/api/core/v1/help/admin/guides/${slug}/publish`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "x-api-key": env.coreApiKey },
      cache: "no-store",
    });
    if (response.ok) return { ok: true };
    console.error(`[help publish] ${slug} -> HTTP ${response.status}`);
    if (response.status === 401 || response.status === 403) return { error: NOT_ALLOWED };
    if (response.status === 404) return { error: "Core could not find this guide or the publish route. Refresh the page." };
    if (response.status === 409) return { error: "Only a DRAFT guide can be published. Its status has changed: refresh the page." };
    if (response.status === 400) return { error: "This guide has no complete DRAFT language to publish." };
    return { error: "Could not publish the guide. Try again." };
  } catch (err) {
    console.error(`[help publish] ${slug} -> ${err instanceof Error ? err.message : "unknown transport error"}`);
    return { error: "Could not connect to Help. Try again." };
  }
}
