import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { getAuthToken, getSession } from "@/features/auth/services/get-session";
import { HelpPreviewGuide } from "@/features/help/components/HelpPreviewGuide";
import { HelpPublishButton } from "@/features/help/components/HelpPublishButton";
import { canPublish, languagesToPublish } from "@/features/help/publish";
import { getHelpAdminGuide } from "@/features/help/services/help-admin-api";

// Platform super admin only (see ../page.tsx). A guide Core cannot return, or a slug that does not exist,
// is a 404 as well.
export default async function HelpPreviewGuidePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string | string[] }>;
}) {
  const session = await getSession();
  if (session === "forbidden" || !session.isSuperAdmin) notFound();

  const { slug } = await params;
  const rawLang = (await searchParams).lang;
  const lang = (Array.isArray(rawLang) ? rawLang[0] : rawLang) === "en" ? "en" : "th";

  const token = await getAuthToken();
  const guide = token ? await getHelpAdminGuide(slug, token) : null;
  if (!guide) notFound();

  return (
    <div className="grid grid-cols-1 gap-6">
      <PageHeader
        title="Help preview"
        subtitle="One guide as stored, whatever its state."
        actions={
          <div className="flex items-center gap-2">
            <Link
              href="/help-preview"
              className="inline-flex h-9 items-center rounded-lg border border-border bg-card px-3 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              All guides
            </Link>
            {canPublish(guide) && (
              <HelpPublishButton
                slug={guide.public_slug}
                name={`${guide.guide_code} · ${guide.public_slug}`}
                languages={languagesToPublish(guide).map((l) => l.locale)}
              />
            )}
          </div>
        }
      />
      <HelpPreviewGuide
        guide={guide}
        lang={lang}
      />
    </div>
  );
}
