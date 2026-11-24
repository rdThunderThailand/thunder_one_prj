// Super-admin read of Help (every lifecycle state, DRAFT included) from Thunder_Core. Server-only:
// coreGet needs CORE_API_KEY, and Core answers 401/403 to anyone who is not a platform super admin, so a
// caller that is not one gets `null` here (coreGet fails open) and the page decides what to show.
//
// Read only. Nothing in this file writes, and the public Help Center never imports it: public Help keeps
// reading PUBLISHED content only.
import { coreGet } from "@/lib/core/core-get";
import type { HelpAdminGuide, HelpAdminGuideRow } from "../admin-types";
import type { LifecycleStatus } from "../types";

export async function getHelpAdminGuides(token: string, status: LifecycleStatus | null): Promise<HelpAdminGuideRow[] | null> {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  const data = await coreGet<{ guides: HelpAdminGuideRow[] }>(`/help/admin/guides${query}`, token);
  return data?.guides ?? null;
}

export function getHelpAdminGuide(slug: string, token: string): Promise<HelpAdminGuide | null> {
  return coreGet<HelpAdminGuide>(`/help/admin/guides/${encodeURIComponent(slug)}`, token);
}
