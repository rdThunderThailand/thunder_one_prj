import Link from "next/link";
import { getAuthToken, getSession } from "@/features/auth/services/get-session";
import { Button } from "@/components/ui/lovable/button";
import { CategoryDetailView } from "@/features/asset-workspace/components/categories/CategoryDetailView";
import { TH } from "@/features/asset-workspace/components/categories/category-th";
import { thError } from "@/features/asset-workspace/components/assets-list/assets-th";
import { AccessDeniedState, EmptyState } from "@/features/asset-workspace/components/states/states";
import { startCategoryDetail } from "@/features/asset-workspace/services/category-first-data";

export default async function CategoryDetailPage({ params, searchParams }: {
  params: Promise<{ categoryId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ categoryId }, search, session, token] = await Promise.all([params, searchParams, getSession(), getAuthToken()]);
  if (!token) {
    return (
      <EmptyState
        title={TH.signInTitle}
        body={thError(401)}
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/login">{TH.signIn}</Link>
          </Button>
        }
      />
    );
  }
  if (session === "forbidden" || !session.tenantId || !session.userId) return <AccessDeniedState title={TH.denied} body={thError(403)} />;
  const context = `${session.tenantId}:${session.userId}`;
  const firstData = await startCategoryDetail(token, session.tenantId, context, categoryId, search);
  return <CategoryDetailView key={`${context}:${categoryId}`} context={context} categoryId={categoryId} firstData={firstData} />;
}
