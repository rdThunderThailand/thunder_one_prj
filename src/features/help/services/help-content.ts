// Which Help content the current request reads. Server-only.
//
// Everyone gets the public content (repository.ts). A signed-in platform super admin gets Core's admin read
// instead, DRAFT included. Core decides who that is: it answers 401/403 to anyone else, which arrives here as
// `null`. Nothing here redirects or requires a session, so Public Help keeps working without one (D-G7-01),
// and a slow or failing Core falls back to the public content.
import { cache } from "react";
import { getAuthToken } from "@/features/auth/services/get-session";
import { buildPreview, type HelpPreview } from "../admin-preview";
import type { HelpAdminGuide, HelpAdminGuideRow } from "../admin-types";
import { helpData, type HelpData } from "../repository";
import { getHelpAdminGuide, getHelpAdminLibrary } from "./help-admin-api";

export interface HelpContent {
  data: HelpData;
  /** `null` = public content. */
  preview: (HelpPreview & { /** Guides Core listed but could not return in full. */ missing: number }) | null;
}

const PUBLIC: HelpContent = { data: helpData, preview: null };
const LIBRARY_TIMEOUT_MS = 10_000;
const GUIDE_TIMEOUT_MS = 15_000;
// Only for a Core that does not know `include=detail` yet: it returns short rows with no body or mappings, so
// each Guide is read on its own. Remove once every Core this app talks to answers in full.
/** Single Guide reads in flight at a time. */
const BATCH = 8;

function within<T>(ms: number, request: Promise<T | null>): Promise<T | null> {
  return Promise.race([request, new Promise<null>((resolve) => setTimeout(resolve, ms, null))]);
}

function isFull(guide: HelpAdminGuide | HelpAdminGuideRow): guide is HelpAdminGuide {
  return "context_mappings" in guide;
}

// Nothing read here is kept between requests: it holds DRAFT content.
async function readEach(rows: HelpAdminGuideRow[], token: string): Promise<HelpAdminGuide[]> {
  const guides: HelpAdminGuide[] = [];
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = await Promise.all(
      rows.slice(i, i + BATCH).map((r) => within(GUIDE_TIMEOUT_MS, getHelpAdminGuide(r.public_slug, token))),
    );
    guides.push(...batch.filter((g): g is HelpAdminGuide => g !== null));
  }
  return guides;
}

/** Access is checked on every request; the result is memoized for that request only. */
export const getHelpContent = cache(async function getHelpContent(): Promise<HelpContent> {
  const token = await getAuthToken();
  if (!token) return PUBLIC;
  const library = await within(LIBRARY_TIMEOUT_MS, getHelpAdminLibrary(token));
  if (!library) return PUBLIC;

  const wanted = library.filter((g) => g.lifecycle_status !== "ARCHIVED");
  const guides = wanted.every(isFull) ? wanted : await readEach(wanted as HelpAdminGuideRow[], token);

  const preview = buildPreview(guides);
  return { data: preview.data, preview: { ...preview, missing: wanted.length - guides.length } };
});
