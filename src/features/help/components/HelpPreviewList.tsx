import Link from "next/link";
import { cn } from "@/lib/utils";
import type { HelpAdminGuideRow } from "../admin-types";
import { titleWithCode, type LifecycleStatus } from "../types";
import { HelpStatusBadge } from "./HelpStatusBadge";
import { HelpPublishButton } from "./HelpPublishButton";
import { canPublish, languagesToPublish } from "../publish";

const STATUSES: LifecycleStatus[] = ["DRAFT", "IN REVIEW", "APPROVED", "PUBLISHED", "ARCHIVED"];

const FILTER_LINK = "inline-flex h-8 items-center rounded-lg border px-3 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function titleIn(guide: HelpAdminGuideRow, locale: "th-TH" | "en-US"): string {
  const title = guide.locales.find((l) => l.locale === locale)?.title;
  return title === undefined ? "—" : titleWithCode(guide.manual_code, title);
}

/** Every Guide in every lifecycle state, so a DRAFT can be opened and read before it is published. Super admin only. */
export function HelpPreviewList({ guides, status }: { guides: HelpAdminGuideRow[] | null; status: LifecycleStatus | null }) {
  return (
    <div className="grid gap-4">
      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        <Link
          href="/help-preview"
          aria-current={status === null ? "page" : undefined}
          className={cn(FILTER_LINK, status === null ? "border-primary bg-accent text-primary" : "border-border bg-card hover:bg-muted")}
        >
          All
        </Link>
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={`/help-preview?status=${encodeURIComponent(s)}`}
            aria-current={status === s ? "page" : undefined}
            className={cn(FILTER_LINK, status === s ? "border-primary bg-accent text-primary" : "border-border bg-card hover:bg-muted")}
          >
            {s}
          </Link>
        ))}
      </nav>
      {guides === null ? (
        <p role="alert" className="rounded-xl border border-warning/30 bg-warning-muted p-4 text-sm">
          Could not load the Guides. Core refuses anyone who is not a platform super admin, and a Core outage looks the same from here.
        </p>
      ) : guides.length === 0 ? (
        <p className="rounded-xl border border-border-subtle bg-surface-subtle p-6 text-center text-sm text-muted-foreground">No Guides in this state.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border-subtle bg-card">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-border-subtle text-2xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Code</th>
                <th className="px-4 py-2.5 font-semibold">Title (TH / EN)</th>
                <th className="px-4 py-2.5 font-semibold">Type</th>
                <th className="px-4 py-2.5 font-semibold">Guide</th>
                <th className="px-4 py-2.5 font-semibold">Languages</th>
                <th className="px-4 py-2.5 font-semibold">Updated</th>
                <th className="px-4 py-2.5 font-semibold">Publish</th>
              </tr>
            </thead>
            <tbody>
              {guides.map((guide) => (
                <tr
                  key={guide.public_slug}
                  className="border-b border-border-subtle last:border-b-0"
                >
                  <td className="px-4 py-3 align-top font-mono text-xs">{guide.guide_code}</td>
                  <td className="px-4 py-3 align-top">
                    <Link
                      href={`/help-preview/${guide.public_slug}`}
                      className="font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {titleIn(guide, "th-TH")}
                    </Link>
                    <p className="text-muted-foreground">{titleIn(guide, "en-US")}</p>
                  </td>
                  <td className="px-4 py-3 align-top text-muted-foreground">{guide.content_type}</td>
                  <td className="px-4 py-3 align-top">
                    <HelpStatusBadge status={guide.lifecycle_status} />
                  </td>
                  <td className="px-4 py-3 align-top">
                    <ul className="space-y-1">
                      {guide.locales.map((l) => (
                        <li
                          key={l.locale}
                          className="flex items-center gap-2 text-xs"
                        >
                          <span className="w-9 font-mono">{l.locale.slice(0, 2)}</span>
                          <HelpStatusBadge status={l.publication_status} />
                          <span className="text-muted-foreground">v{l.revision_version}</span>
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className="px-4 py-3 align-top text-xs text-muted-foreground">{guide.updated_at.slice(0, 10)}</td>
                  <td className="px-4 py-3 align-top">
                    {canPublish(guide) ? (
                      <HelpPublishButton
                        slug={guide.public_slug}
                        name={`${guide.guide_code} · ${guide.public_slug}`}
                        languages={languagesToPublish(guide).map((l) => l.locale)}
                      />
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
