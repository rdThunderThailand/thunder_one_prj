import Link from "next/link";
import { LanguageIcon as Languages } from "@/components/ui/icons";
import { CONTENT_TYPE_LABEL, LOCALE_NAME, WORKSPACE_LABEL, formatDate, t } from "../copy";
import { guideHref, helpHref } from "../navigation";
import type { HelpParams } from "../params";
import { mediaKey } from "../admin-preview";
import type { HelpAdminMedia } from "../admin-types";
import { deliverGuide, guideWorkspaces, helpData, relatedGuides, type GuideDelivery, type HelpData } from "../repository";
import { getHelpContent } from "../services/help-content";
import { LOCALES, titleWithCode, type LifecycleStatus, type Locale } from "../types";
import { GuideBody, guideOutline } from "./GuideBody";
import { GuideList } from "./GuideList";
import { ContentTypeIcon, ContentTypeTag, WorkspaceTag } from "./GuideMeta";
import { HelpPageShell, SupportLink } from "./HelpPageShell";
import { HelpPreviewStepImages } from "./HelpPreviewMedia";
import { ArticleUnavailable } from "./HelpStates";
import { HelpStatusBadge } from "./HelpStatusBadge";

/**
 * The Guide this reader gets for a slug. A super admin's content comes from the database, while the drawer still
 * links the public content, so a slug the preview does not have falls back to the public one.
 */
async function resolveArticle(slug: string, locale: Locale) {
  const { data, preview } = await getHelpContent();
  const delivery = deliverGuide(data, slug, locale);
  if (preview && delivery.kind === "unavailable") return { data: helpData, preview: null, delivery: deliverGuide(helpData, slug, locale) };
  return { data, preview, delivery };
}

export async function articleTitle(slug: string, locale: Locale): Promise<string | null> {
  const { delivery: d } = await resolveArticle(slug, locale);
  return d.kind === "ok" ? titleWithCode(d.guide.manualCode, d.content.title) : d.kind === "locale-unavailable" ? d.otherTitle : null;
}

/** HLP-003 — one Guide, public and shareable, no login (F03, AC-007, AC-009, AC-010, AC-019). */
export async function HelpArticlePage({ slug, params }: { slug: string; params: HelpParams }) {
  const { locale, from } = params;
  const { data, preview, delivery } = await resolveArticle(slug, locale);
  const hrefs = Object.fromEntries(LOCALES.map((l) => [l, guideHref(slug, { lang: l, from })])) as Record<Locale, string>;

  return (
    <HelpPageShell locale={locale} from={from} localeHrefs={hrefs} headerSearch={{}}>
      {delivery.kind === "unavailable" ? (
        <ArticleUnavailable locale={locale} from={from} />
      ) : delivery.kind === "locale-unavailable" ? (
        <TranslationUnavailable delivery={delivery} slug={slug} locale={locale} from={from} />
      ) : (
        <Article
          data={data}
          status={preview?.status[delivery.guide.guideId]}
          media={preview?.media[mediaKey(delivery.guide.guideId, locale)] ?? []}
          delivery={delivery}
          locale={locale}
          from={from}
        />
      )}
    </HelpPageShell>
  );
}

/** The requested language is missing: say so and offer the language that exists — never show it under this label (D-G6-03, AC-010). */
function TranslationUnavailable({ delivery, slug, locale, from }: { delivery: Extract<GuideDelivery, { kind: "locale-unavailable" }>; slug: string; locale: Locale; from: string | null }) {
  const other = delivery.available[0];
  return (
    <div role="status" className="mx-auto flex max-w-xl flex-col items-center px-4 py-14 text-center">
      <span aria-hidden="true" className="grid h-14 w-14 place-items-center rounded-2xl bg-accent text-primary">
        <Languages className="h-6 w-6" />
      </span>
      <h1 className="mt-4 text-lg font-bold tracking-tight">{t("translationUnavailableTitle", locale, { lang: LOCALE_NAME[locale][locale] })}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {t("translationUnavailableText", locale, { title: delivery.otherTitle, other: LOCALE_NAME[other][locale] })}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link href={guideHref(slug, { lang: other, from })} hrefLang={other} className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
          {t("readIn", locale, { lang: LOCALE_NAME[other][locale] })}
        </Link>
        <Link href={helpHref("/", { lang: locale, from })} className="inline-flex h-9 items-center rounded-lg border border-border bg-card px-4 text-xs font-semibold hover:bg-muted">
          {t("openHelpCenter", locale)}
        </Link>
      </div>
    </div>
  );
}

function Article({
  data,
  status,
  media,
  delivery,
  locale,
  from,
}: {
  data: HelpData;
  /** Real lifecycle status and media rows, both from the super admin preview only. */
  status: LifecycleStatus | undefined;
  media: HelpAdminMedia[];
  delivery: Extract<GuideDelivery, { kind: "ok" }>;
  locale: Locale;
  from: string | null;
}) {
  const { guide, content } = delivery;
  const title = titleWithCode(guide.manualCode, content.title);
  const workspaces = guideWorkspaces(data, guide.guideId).filter((w) => w !== "general");
  const primaryWorkspace = workspaces[0] ?? null;
  const outline = guideOutline(content.body);
  const { related, troubleshooting } = relatedGuides(data, guide.guideId, locale);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <nav aria-label={t("breadcrumb", locale)} className="text-xs text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href={helpHref("/", { lang: locale, from })} className="hover:text-primary hover:underline">{t("helpCenter", locale)}</Link>
          </li>
          {primaryWorkspace && (
            <>
              <li aria-hidden="true">/</li>
              <li>
                <Link href={helpHref("/browse", { workspace: primaryWorkspace, lang: locale, from })} className="hover:text-primary hover:underline">
                  {WORKSPACE_LABEL[primaryWorkspace][locale]}
                </Link>
              </li>
            </>
          )}
          <li aria-hidden="true">/</li>
          <li>
            <Link href={helpHref("/browse", { workspace: primaryWorkspace, type: guide.contentType, lang: locale, from })} className="hover:text-primary hover:underline">
              {CONTENT_TYPE_LABEL[guide.contentType]}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="max-w-[16rem] truncate font-medium text-foreground">{title}</li>
        </ol>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px]">
        <article lang={locale} className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-panel sm:p-8">
          <div className="flex items-start gap-4">
            <ContentTypeIcon type={guide.contentType} size="lg" className="hidden sm:grid" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                {workspaces.map((w) => <WorkspaceTag key={w} workspace={w} locale={locale} />)}
                <ContentTypeTag type={guide.contentType} />
                {status && status !== "PUBLISHED" && <HelpStatusBadge status={status} />}
              </div>
              <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
              <p className="mt-2 text-sm text-muted-foreground">{content.summary}</p>
              <p className="mt-3 text-2xs text-muted-foreground">
                {t("updated", locale, { date: formatDate(content.updatedAt, locale) })}
                {delivery.available.length < LOCALES.length && <> · {t("onlyIn", locale, { lang: LOCALE_NAME[locale][locale] })}</>}
              </p>
            </div>
          </div>
          <hr className="my-6 border-border" />
          <GuideBody
            body={content.body}
            afterStep={(stepIndex) => (
              <HelpPreviewStepImages
                images={media.filter((m) => m.kind === "step_image" && m.step_index === stepIndex)}
                locale={locale}
              />
            )}
          />
        </article>

        <aside className="space-y-6">
          {outline.length > 1 && (
            <nav aria-labelledby="toc" className="rounded-xl border border-border bg-card p-4">
              <p id="toc" className="type-label text-muted-foreground">{t("onThisPage", locale)}</p>
              <ol className="mt-2 space-y-1 text-[13px]">
                {outline.map((h, i) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`} className="flex gap-2 rounded px-1 py-0.5 text-foreground hover:text-primary">
                      <span className="tabular-nums text-muted-foreground">{i + 1}.</span>
                      {h.text}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}
          {related.length > 0 && (
            <section aria-labelledby="related">
              <h2 id="related" className="type-label mb-2 text-muted-foreground">{t("relatedGuides", locale)}</h2>
              <GuideList cards={related} locale={locale} from={from} compact />
            </section>
          )}
          {troubleshooting.length > 0 && (
            <section aria-labelledby="troubleshooting">
              <h2 id="troubleshooting" className="type-label mb-2 text-muted-foreground">{t("troubleshooting", locale)}</h2>
              <GuideList cards={troubleshooting} locale={locale} from={from} compact />
            </section>
          )}
          <SupportLink locale={locale} variant="outline" />
        </aside>
      </div>
    </div>
  );
}
