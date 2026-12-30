import { Card } from "@/components/ui/Card";
import { CategoriesFrame } from "./CategoriesFrame";
import { CategoryBlockedState } from "./CategoryState";

/** A whole category page for someone who is signed out (401) or has no access (403). */
export function CategoryBlockedPage({ status }: { status: 401 | 403 }) {
  return (
    <CategoriesFrame>
      <Card
        data-category-results
        className="flex min-w-0 flex-col overflow-y-auto group-data-[bounded=true]/categories-workspace:min-h-0 group-data-[bounded=true]/categories-workspace:flex-1"
      >
        <CategoryBlockedState
          status={status}
          heading="h1"
        />
      </Card>
    </CategoriesFrame>
  );
}
