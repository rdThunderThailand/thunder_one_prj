// Shapes returned by Thunder_Core's super-admin Help read (GET /api/core/v1/help/admin/guides and
// /guides/{slug}). Kept apart from ./types.ts on purpose: those are the PUBLIC Help domain types, where only
// PUBLISHED content exists. These carry every lifecycle state, DRAFT included, and Core's snake_case names.

import type { ContentType, LifecycleStatus } from "./types";

export type CoreLocale = "th-TH" | "en-US";

export interface HelpAdminLocaleSummary {
  locale: CoreLocale;
  title: string;
  summary: string;
  publication_status: LifecycleStatus;
  revision_version: number;
  published_at: string | null;
  updated_at: string;
}

export interface HelpAdminGuideRow {
  guide_code: string;
  /** null for a Guide without one; absent from a Core that does not send it yet. */
  manual_code?: string | null;
  public_slug: string;
  content_type: ContentType;
  lifecycle_status: LifecycleStatus;
  scope: "platform" | "tenant";
  updated_at: string;
  locales: HelpAdminLocaleSummary[];
}

/** `help_guide_media.details`: the text shown under a screenshot, already in the language of its locale. */
export interface HelpMediaDetails {
  menu_path: string;
  /** `no` matches the numbered circle drawn on the image. */
  highlights: { no: number; label: string }[];
  /** false = a supplementary image. */
  required: boolean;
  notice?: string;
}

export interface HelpAdminMedia {
  kind: "thumbnail" | "step_image" | "video";
  step_index: number | null;
  url: string;
  alt_text: string;
  sort_order: number;
  /** null for a row without it; absent from a Core that does not send it yet. */
  details?: HelpMediaDetails | null;
}

export interface HelpAdminLocale extends HelpAdminLocaleSummary {
  keywords: string[];
  /** Core stores it as jsonb and validates the block types in the database, so it is a GuideBlock[] by construction. */
  body: unknown[];
  media: HelpAdminMedia[];
}

export interface HelpAdminContextMapping {
  workspace_key: string;
  screen_key: string | null;
  object_type: string | null;
  action: string | null;
  state: string | null;
  relationship_type: "PRIMARY" | "RELATED" | "TROUBLESHOOTING";
  sort_order: number;
}

export interface HelpAdminRelated {
  guide_code: string;
  manual_code?: string | null;
  public_slug: string;
  lifecycle_status: LifecycleStatus;
  relationship_type: "RELATED" | "TROUBLESHOOTING";
}

export interface HelpAdminGuide extends Omit<HelpAdminGuideRow, "locales"> {
  created_at: string;
  locales: HelpAdminLocale[];
  context_mappings: HelpAdminContextMapping[];
  related: HelpAdminRelated[];
}
