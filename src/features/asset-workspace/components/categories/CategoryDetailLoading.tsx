import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { CategoriesFrame } from "./CategoriesFrame";
import { CategoryAssetsLoading } from "./CategoryAssetsLoading";
import { TH } from "./category-th";

const still = "motion-reduce:[&_.animate-pulse]:animate-none";

function OverviewLoading() {
  return (
    <div aria-hidden="true" className="@container/category-detail min-w-0 space-y-3">
      <div className="grid items-stretch gap-3 @min-3xl/category-detail:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card className="min-w-0 p-5">
          <Skeleton className="h-5 w-32" />
          <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4">
            {[0, 1, 2, 3].map((field) => (
              <div key={field} className="space-y-1.5">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-5 w-3/5" />
              </div>
            ))}
            <Skeleton className="col-span-2 h-9 w-full" />
          </div>
        </Card>
        <Card className="min-w-0 space-y-3 p-5">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-18 w-full rounded-control" />
          <Skeleton className="h-18 w-full rounded-control" />
        </Card>
      </div>
      <Card className="min-w-0 overflow-hidden">
        <div className="px-5 py-3">
          <Skeleton className="h-5 w-44" />
        </div>
        {Array.from({ length: 4 }, (_, row) => (
          <div key={row} className={`grid grid-cols-[minmax(0,1fr)_6rem_6rem] items-center gap-3 border-t border-border px-5 ${row === 0 ? "h-10 bg-background" : "h-12"}`}>
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-5 w-16" />
          </div>
        ))}
      </Card>
    </div>
  );
}

export function CategoryDetailLoading({ assets = false }: { assets?: boolean }) {
  return (
    <CategoriesFrame>
      <div aria-hidden="true" className={`flex h-6 items-center gap-2 ${still}`}>
        <Skeleton className="h-4 w-14" />
        <Skeleton className="h-4 w-28" />
      </div>
      <Card aria-hidden="true" className={`flex flex-wrap items-center gap-3 px-5 py-3 ${still}`}>
        <Skeleton className="size-11 shrink-0 rounded-control" />
        <div className="min-w-0 flex-1 basis-60 space-y-2">
          <Skeleton className="h-6 w-44 max-w-full" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-10 w-28" />
          <Skeleton className="size-9 max-sm:size-10" />
        </div>
      </Card>
      <div
        data-category-results
        role="status"
        aria-label={TH.loading}
        aria-busy="true"
        className={`flex min-w-0 flex-col ${still} group-data-[bounded=true]/categories-workspace:min-h-0 group-data-[bounded=true]/categories-workspace:flex-1 group-data-[bounded=true]/categories-workspace:shrink`}
      >
        <div data-category-controls aria-hidden="true" className="flex h-9 shrink-0 items-start gap-6 border-b border-border px-2">
          <Skeleton className="h-5 w-14" />
          <Skeleton className="h-5 w-20" />
        </div>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden pt-3">
          {assets ? <CategoryAssetsLoading /> : <OverviewLoading />}
        </div>
      </div>
    </CategoriesFrame>
  );
}
