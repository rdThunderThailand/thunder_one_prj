// node src/features/help/admin-preview.check.mts
import assert from "node:assert/strict";
import { buildPreview, mediaKey } from "./admin-preview.ts";
import type { HelpAdminGuide, HelpAdminLocale } from "./admin-types.ts";
import { browseGuides, deliverGuide, relatedGuides } from "./repository.ts";
import { titleWithCode, type LifecycleStatus } from "./types.ts";

function edition(locale: HelpAdminLocale["locale"], status: LifecycleStatus): HelpAdminLocale {
  return {
    locale,
    title: `title ${locale}`,
    summary: "summary",
    publication_status: status,
    revision_version: 0,
    published_at: null,
    // 20:00 UTC is already the next day in Bangkok.
    updated_at: "2026-11-25T20:00:00+00:00",
    keywords: [],
    body: [{ type: "paragraph", text: "body" }],
    media: [{ kind: "step_image", step_index: 0, url: "https://example.test/a.png", alt_text: "a", sort_order: 0 }],
  };
}

function guide(slug: string, status: LifecycleStatus, locales: HelpAdminLocale[]): HelpAdminGuide {
  return {
    guide_code: slug,
    public_slug: slug,
    content_type: "how-to",
    lifecycle_status: status,
    scope: "platform",
    created_at: "2026-11-25T00:00:00+00:00",
    updated_at: "2026-11-25T00:00:00+00:00",
    locales,
    context_mappings: [{ workspace_key: "media", screen_key: null, object_type: null, action: null, state: null, relationship_type: "PRIMARY", sort_order: 0 }],
    related: [
      { guide_code: "b", public_slug: "published", lifecycle_status: "PUBLISHED", relationship_type: "RELATED" },
      { guide_code: "c", public_slug: "archived", lifecycle_status: "ARCHIVED", relationship_type: "RELATED" },
    ],
  };
}

const preview = buildPreview([
  guide("draft", "DRAFT", [edition("th-TH", "DRAFT")]),
  { ...guide("published", "PUBLISHED", [edition("th-TH", "PUBLISHED"), edition("en-US", "PUBLISHED")]), manual_code: "MEDIA-HOW-001" },
  guide("archived", "ARCHIVED", [edition("th-TH", "PUBLISHED")]),
]);

// A DRAFT is delivered from the preview copy, an ARCHIVED Guide never is.
assert.deepEqual(browseGuides(preview.data, "th").map((c) => c.slug).sort(), ["draft", "published"]);
assert.equal(deliverGuide(preview.data, "draft", "th").kind, "ok");
assert.equal(deliverGuide(preview.data, "archived", "th").kind, "unavailable");
// A missing language is still reported, never replaced.
assert.equal(deliverGuide(preview.data, "draft", "en").kind, "locale-unavailable");
assert.deepEqual(relatedGuides(preview.data, "draft", "th").related.map((c) => c.slug), ["published"]);
assert.deepEqual(browseGuides(preview.data, "th")[0].workspaces, ["media"]);
assert.equal(preview.status.draft, "DRAFT");
assert.equal(preview.unpublished, 1);
assert.equal(preview.media[mediaKey("draft", "th")].length, 1);
assert.equal(preview.data.guides[0].locales.th?.updatedAt, "2026-11-26");

// The manual code travels to cards for display; a Guide without one shows its title alone.
assert.deepEqual(
  relatedGuides(preview.data, "draft", "th").related.map((c) => titleWithCode(c.manualCode, c.title)),
  ["MEDIA-HOW-001 · title th-TH"],
);
const [draftCard] = browseGuides(preview.data, "th").filter((c) => c.slug === "draft");
assert.equal(titleWithCode(draftCard.manualCode, draftCard.title), "title th-TH");

console.log("help admin preview: ok");
