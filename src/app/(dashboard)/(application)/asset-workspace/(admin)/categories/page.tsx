import { getAuthToken, getSession } from "@/features/auth/services/get-session";
import { CategoryBlockedPage } from "@/features/asset-workspace/components/categories/CategoryBlockedPage";
import { CategoriesListView } from "@/features/asset-workspace/components/categories/CategoriesListView";
import { startCategoryList } from "@/features/asset-workspace/services/category-first-data";

export default async function CategoriesPage() {
  const [session, token] = await Promise.all([getSession(), getAuthToken()]);
  if (!token) return <CategoryBlockedPage status={401} />;
  if (session === "forbidden" || !session.tenantId || !session.userId) return <CategoryBlockedPage status={403} />;
  const context = `${session.tenantId}:${session.userId}`;
  const seed = await startCategoryList(token, session.tenantId, context);
  return <CategoriesListView key={context} context={context} seed={seed} />;
}
