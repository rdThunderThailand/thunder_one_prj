// When a Guide can be published from the preview. The same rule as Thunder_Core's publish route, which is
// the one that enforces it; this only decides whether to offer the button.
import type { HelpAdminGuideRow } from "./admin-types.ts";

type Publishable = Pick<HelpAdminGuideRow, "lifecycle_status" | "locales">;

/** The languages a publish would move to PUBLISHED. */
export function languagesToPublish(guide: Publishable): HelpAdminGuideRow["locales"] {
  return guide.locales.filter((l) => l.publication_status === "DRAFT");
}

/**
 * A DRAFT Guide with a language that is DRAFT (or already PUBLISHED, when an earlier publish stopped half
 * way), or a PUBLISHED Guide with a language still in DRAFT. IN REVIEW, APPROVED and ARCHIVED are refused.
 */
export function canPublish(guide: Publishable): boolean {
  if (guide.lifecycle_status === "PUBLISHED") return languagesToPublish(guide).length > 0;
  if (guide.lifecycle_status !== "DRAFT") return false;
  return guide.locales.some((l) => l.publication_status === "DRAFT" || l.publication_status === "PUBLISHED");
}
