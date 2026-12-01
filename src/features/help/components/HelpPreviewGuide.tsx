import Link from "next/link";
import { cn } from "@/lib/utils";
import type { CoreLocale, HelpAdminGuide } from "../admin-types";
import { titleWithCode, type GuideBlock } from "../types";
import { GuideBody } from "./GuideBody";
import { HelpPreviewMedia, HelpPreviewStepImages } from "./HelpPreviewMedia";
import { HelpStatusBadge } from "./HelpStatusBadge";

const LANGS: { lang: "th" | "en"; locale: CoreLocale; label: string }[] = [
  { lang: "th", locale: "th-TH", label: "ไทย" },
  { lang: "en", locale: "en-US", label: "English" },
];

const LINK = "inline-flex h-8 items-center rounded-lg border px-3 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-2 rounded-xl border border-border-subtle bg-card p-4">
      <h2 className="text-sm font-bold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

/**
 * One Guide in any lifecycle state. The body is drawn by GuideBody, the same component the public Help
 * Center and the drawer use, so the text checked here is what a reader will see once it is published.
 * Public content has no step screenshots: only a super admin sees them, here and in /help.
 */
export function HelpPreviewGuide({ guide, lang }: { guide: HelpAdminGuide; lang: "th" | "en" }) {
  const wanted = LANGS.find((l) => l.lang === lang) ?? LANGS[0];
  const edition = guide.locales.find((l) => l.locale === wanted.locale) ?? null;
  const body = (edition?.body ?? []) as GuideBlock[];
  const media = edition?.media ?? [];
  const stepCount = body.reduce((count, b) => count + (b.type === "steps" ? b.items.length : 0), 0);
  const otherMedia = media.filter((m) => !(m.kind === "step_image" && m.step_index !== null && m.step_index < stepCount));

  return (
    <div className="grid gap-4">
      <header className="grid gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs text-muted-foreground">{guide.guide_code}</span>
          <HelpStatusBadge status={guide.lifecycle_status} />
          <span className="text-xs text-muted-foreground">{guide.content_type} · /{guide.public_slug}</span>
        </div>
        {guide.lifecycle_status !== "PUBLISHED" && (
          <p className="rounded-lg border border-warning/30 bg-warning-muted px-3 py-2 text-xs">
            Not visible to readers: only PUBLISHED guides, in a PUBLISHED language, are delivered by the Help Center and the drawer.
          </p>
        )}
        <nav aria-label="Language" className="flex flex-wrap gap-2">
          {LANGS.map((l) => {
            const exists = guide.locales.some((x) => x.locale === l.locale);
            return (
              <Link
                key={l.lang}
                href={`/help-preview/${guide.public_slug}?lang=${l.lang}`}
                aria-current={l.lang === wanted.lang ? "page" : undefined}
                className={cn(LINK, l.lang === wanted.lang ? "border-primary bg-accent text-primary" : "border-border bg-card hover:bg-muted", !exists && "opacity-60")}
              >
                {l.label}
                {!exists && " (missing)"}
              </Link>
            );
          })}
        </nav>
      </header>

      {edition === null ? (
        <p role="status" className="rounded-xl border border-border-subtle bg-surface-subtle p-6 text-sm text-muted-foreground">
          This guide has no {wanted.label} edition. The other language is never shown in its place.
        </p>
      ) : (
        <>
          <div className="grid gap-1">
            <h1 className="text-xl font-extrabold tracking-tight">{titleWithCode(guide.manual_code, edition.title)}</h1>
            <p className="text-sm text-muted-foreground">{edition.summary}</p>
            <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <HelpStatusBadge status={edition.publication_status} />
              <span>revision v{edition.revision_version}</span>
              {edition.keywords.length > 0 && <span>keywords: {edition.keywords.join(", ")}</span>}
            </p>
          </div>
          <article className="rounded-xl border border-border-subtle bg-card p-5">
            <GuideBody
              body={body}
              afterStep={(stepIndex) => (
                <HelpPreviewStepImages
                  images={media.filter((m) => m.kind === "step_image" && m.step_index === stepIndex)}
                  locale={wanted.lang}
                />
              )}
            />
          </article>
          {(media.length === 0 || otherMedia.length > 0) && (
            <Section title="Media">
              <HelpPreviewMedia
                media={otherMedia}
                locale={wanted.lang}
              />
            </Section>
          )}
        </>
      )}

      <Section title='Where the "?" button shows it'>
        {guide.context_mappings.length === 0 ? (
          <p className="text-sm text-muted-foreground">Not mapped to any screen.</p>
        ) : (
          <ul className="space-y-1 font-mono text-xs">
            {guide.context_mappings.map((m) => (
              <li key={`${m.workspace_key}|${m.screen_key}|${m.object_type}|${m.action}|${m.state}|${m.relationship_type}`}>
                {[m.workspace_key, m.screen_key ?? "(workspace level)", m.object_type, m.action, m.state].filter(Boolean).join(" · ")} — {m.relationship_type}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Linked guides">
        {guide.related.length === 0 ? (
          <p className="text-sm text-muted-foreground">No links.</p>
        ) : (
          <ul className="space-y-1.5 text-sm">
            {guide.related.map((r) => (
              <li
                key={r.public_slug}
                className="flex flex-wrap items-center gap-2"
              >
                <Link
                  href={`/help-preview/${r.public_slug}?lang=${wanted.lang}`}
                  className="text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {titleWithCode(r.manual_code, `${r.guide_code} · ${r.public_slug}`)}
                </Link>
                <HelpStatusBadge status={r.lifecycle_status} />
                <span className="text-xs text-muted-foreground">{r.relationship_type}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
