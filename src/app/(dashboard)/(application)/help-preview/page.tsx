import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { getAuthToken, getSession } from "@/features/auth/services/get-session";
import { HelpPreviewList } from "@/features/help/components/HelpPreviewList";
import { getHelpAdminGuides } from "@/features/help/services/help-admin-api";
import type { LifecycleStatus } from "@/features/help/types";

const STATUSES: LifecycleStatus[] = ["DRAFT", "IN REVIEW", "APPROVED", "PUBLISHED", "ARCHIVED"];

// Platform super admin only, same gate as the Player releases pages: anyone else gets a 404, so the
// route does not even reveal that it exists. Core checks the role again on its side. This page lists every
// state with its status; the Help Center (/help) shows a super admin the same Guides, minus ARCHIVED, as a
// reader would see them.
export default async function HelpPreviewPage({ searchParams }: { searchParams: Promise<{ status?: string | string[] }> }) {
  const session = await getSession();
  if (session === "forbidden" || !session.isSuperAdmin) notFound();

  const raw = (await searchParams).status;
  const value = Array.isArray(raw) ? raw[0] : raw;
  const status = STATUSES.find((s) => s === value) ?? null;

  const token = await getAuthToken();
  const guides = token ? await getHelpAdminGuides(token, status) : null;

  return (
    <div className="grid grid-cols-1 gap-6">
      <PageHeader
        title="Help preview"
        subtitle="Every Help guide in every state, DRAFT included. Super admin only; readers see PUBLISHED guides only."
      />
      <HelpPreviewList
        guides={guides}
        status={status}
      />
    </div>
  );
}
