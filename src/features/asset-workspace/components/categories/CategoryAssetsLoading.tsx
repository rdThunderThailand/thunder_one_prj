import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { TH_ASSETS_TAB } from "./category-th";

const still = "motion-reduce:[&_.animate-pulse]:animate-none";
const wide = "hidden @min-4xl/assets-results:block";

export function CategoryAssetsRowsLoading() {
  return (
    <div role="status" aria-label={TH_ASSETS_TAB.loading} className={`min-w-0 ${still}`}>
      <div aria-hidden="true" className="min-w-80">
        {Array.from({ length: 8 }, (_, row) => (
          <div
            key={row}
            data-category-controls={row === 0 ? "" : undefined}
            className={`grid grid-cols-[minmax(0,1fr)_5.5rem_6rem] items-center gap-3 border-b border-border px-4 @min-4xl/assets-results:px-5 @min-4xl/assets-results:grid-cols-[minmax(0,34fr)_minmax(0,12fr)_minmax(0,16fr)_minmax(0,14fr)_minmax(0,12fr)_minmax(0,12fr)] ${row === 0 ? "h-9 bg-background" : "h-28 @min-4xl/assets-results:h-13"}`}
          >
            <div className="space-y-2">
              <Skeleton className="h-4 w-3/4" />
              {row > 0 && <Skeleton className="h-12 w-full @min-4xl/assets-results:hidden" />}
            </div>
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className={`h-4 w-3/4 ${wide}`} />
            <Skeleton className={`h-4 w-3/4 ${wide}`} />
            <Skeleton className="h-5 w-3/4 rounded-full" />
            <Skeleton className={`h-5 w-3/4 rounded-full ${wide}`} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function CategoryAssetsPaginationLoading() {
  return (
    <div data-category-controls aria-hidden="true" className={`flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 ${still}`}>
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-9 w-60 max-w-full" />
    </div>
  );
}

export function CategoryAssetsLoading() {
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
      <Card aria-hidden="true" data-category-controls className={`@container/asset-filters shrink-0 p-3 ${still}`}>
        <div className="grid grid-cols-2 items-center gap-2 @min-3xl/asset-filters:flex">
          <Skeleton className="col-span-2 h-9 flex-1 rounded-control max-sm:h-10 @min-3xl/asset-filters:max-w-65" />
          {[0, 1, 2].map((filter) => (
            <Skeleton key={filter} className="h-9 rounded-md max-sm:h-10 @min-3xl/asset-filters:w-38" />
          ))}
          <Skeleton className="col-span-2 h-9 w-40 max-w-full rounded-md @min-3xl/asset-filters:ml-auto" />
        </div>
      </Card>
      <Card className="@container/assets-results flex min-h-0 min-w-0 flex-col overflow-hidden">
        <div className="min-h-0 min-w-0 flex-1 overflow-auto">
          <CategoryAssetsRowsLoading />
        </div>
        <CategoryAssetsPaginationLoading />
      </Card>
    </div>
  );
}
