import { getAuthToken, getSession } from "@/features/auth/services/get-session";
import { CategoryBlockedPage } from "@/features/asset-workspace/components/categories/CategoryBlockedPage";
import { CategoryDetailView } from "@/features/asset-workspace/components/categories/CategoryDetailView";
import { startCategoryDetail } from "@/features/asset-workspace/services/category-first-data";

export default async function CategoryDetailPage({ params, searchParams }: {
  params: Promise<{ categoryId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ categoryId }, search, session, token] = await Promise.all([params, searchParams, getSession(), getAuthToken()]);
  if (!token) return <CategoryBlockedPage status={401} />;
  if (session === "forbidden" || !session.tenantId || !session.userId) return <CategoryBlockedPage status={403} />;
  const context = `${session.tenantId}:${session.userId}`;
  const firstData = await startCategoryDetail(token, session.tenantId, context, categoryId, search);
  return <CategoryDetailView key={`${context}:${categoryId}`} context={context} categoryId={categoryId} firstData={firstData} />;
}
