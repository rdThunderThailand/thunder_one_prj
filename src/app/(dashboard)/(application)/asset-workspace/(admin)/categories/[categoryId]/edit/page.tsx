import { redirect } from "next/navigation";
import { categoryDetailHref } from "@/features/asset-workspace/domain/category-detail";

export default async function EditCategoryPage({ params }: { params: Promise<{ categoryId: string }> }) {
  const { categoryId } = await params;
  redirect(`${categoryDetailHref(categoryId)}?edit=1`);
}
