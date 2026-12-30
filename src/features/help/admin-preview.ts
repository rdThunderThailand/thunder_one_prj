// Turns Core's super-admin read into the `HelpData` the Help Center already renders, so /help can show a
// super admin the Guides that are not published yet. Pure: no fetch, no session (see services/help-content.ts).
//
// The delivery rules in repository.ts stay as they are ("PUBLISHED only"). Instead, this preview copy marks
// every Guide and edition that is not ARCHIVED as PUBLISHED, and keeps the real status in `status`. The copy
// must only ever be built from the admin endpoint, which Core refuses to anyone but a platform super admin.

import type { CoreLocale, HelpAdminGuide, HelpAdminMedia } from "./admin-types.ts";
import type { HelpData } from "./repository.ts";
import type { ContextMapping, Guide, GuideBlock, GuideRelationship, LifecycleStatus, Locale, WorkspaceKey } from "./types.ts";

const LOCALE_OF: Record<CoreLocale, Locale> = { "th-TH": "th", "en-US": "en" };

export interface HelpPreview {
  data: HelpData;
  /** Real lifecycle status per `guideId`. */
  status: Record<string, LifecycleStatus>;
  /** Media rows per `mediaKey(guideId, locale)`. */
  media: Record<string, HelpAdminMedia[]>;
  /** Guides in `data` that a reader who is not a super admin cannot see in any language. */
  unpublished: number;
}

export function mediaKey(guideId: string, locale: Locale): string {
  return `${guideId}|${locale}`;
}

/** Core's timestamp as the Bangkok calendar date ("2026-11-26"), the form `GuideLocale.updatedAt` takes. */
function bangkokDate(timestamp: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(timestamp));
}

export function buildPreview(rows: HelpAdminGuide[]): HelpPreview {
  const guides: Guide[] = [];
  const contextMappings: ContextMapping[] = [];
  const relationships: GuideRelationship[] = [];
  const status: HelpPreview["status"] = {};
  const media: HelpPreview["media"] = {};
  let unpublished = 0;

  for (const row of rows) {
    if (row.lifecycle_status === "ARCHIVED") continue;
    const editions = row.locales.filter((l) => l.publication_status !== "ARCHIVED");
    if (editions.length === 0) continue;

    // The slug, not the guide code: unique across platform and tenant Guides, and never confused with the
    // pilot content's ids.
    const guideId = row.public_slug;
    const guide: Guide = { guideId, publicSlug: row.public_slug, manualCode: row.manual_code, contentType: row.content_type, lifecycleStatus: "PUBLISHED", locales: {} };
    for (const edition of editions) {
      const locale = LOCALE_OF[edition.locale];
      guide.locales[locale] = {
        guideId,
        locale,
        title: edition.title,
        summary: edition.summary,
        body: edition.body as GuideBlock[],
        keywords: edition.keywords,
        publicationStatus: "PUBLISHED",
        revisionVersion: edition.revision_version,
        updatedAt: bangkokDate(edition.updated_at),
      };
      media[mediaKey(guideId, locale)] = edition.media;
    }
    guides.push(guide);
    status[guideId] = row.lifecycle_status;
    if (row.lifecycle_status !== "PUBLISHED" || !editions.some((l) => l.publication_status === "PUBLISHED")) unpublished += 1;

    for (const m of row.context_mappings) {
      contextMappings.push({
        workspaceKey: m.workspace_key as WorkspaceKey,
        screenKey: m.screen_key ?? undefined,
        objectType: m.object_type ?? undefined,
        action: m.action ?? undefined,
        state: m.state ?? undefined,
        guideId,
        relationshipType: m.relationship_type,
      });
    }
    for (const r of row.related) {
      relationships.push({ sourceGuideId: guideId, targetGuideId: r.public_slug, relationshipType: r.relationship_type });
    }
  }

  // Core's admin read has no featured list or Use Case mappings, so the preview has none.
  return { data: { guides, contextMappings, relationships, useCaseMappings: [], recommendedGuideIds: [] }, status, media, unpublished };
}
