// node src/features/help/publish.check.mts
import assert from "node:assert/strict";
import type { LifecycleStatus } from "./types.ts";
import { canPublish, languagesToPublish } from "./publish.ts";

const guide = (lifecycle_status: LifecycleStatus, ...languages: LifecycleStatus[]) => ({
  lifecycle_status,
  locales: languages.map((publication_status) => ({
    locale: "th-TH" as const,
    title: "t",
    summary: "s",
    publication_status,
    revision_version: 0,
    published_at: null,
    updated_at: "2026-11-26T00:00:00Z",
  })),
});

assert.equal(canPublish(guide("DRAFT", "DRAFT", "DRAFT")), true);
assert.equal(canPublish(guide("DRAFT", "PUBLISHED")), true);
assert.equal(canPublish(guide("PUBLISHED", "PUBLISHED", "DRAFT")), true);
assert.equal(canPublish(guide("PUBLISHED", "PUBLISHED")), false);
for (const status of ["IN REVIEW", "APPROVED", "ARCHIVED"] as const) assert.equal(canPublish(guide(status, "DRAFT")), false);
assert.equal(canPublish(guide("DRAFT", "IN REVIEW")), false);
assert.equal(canPublish(guide("DRAFT")), false);
assert.equal(languagesToPublish(guide("DRAFT", "DRAFT", "IN REVIEW", "DRAFT")).length, 2);
console.log("help publish checks passed");
