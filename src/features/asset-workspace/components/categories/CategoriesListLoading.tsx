import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { CategoriesFrame } from "./CategoriesFrame";
import { TH } from "./category-th";

// Columns and padding follow CategoriesTable, so the rows arrive without a jump.
const grid = "grid grid-cols-[minmax(0,1fr)_5rem_5.75rem] items-center border-b border-border @min-2xl/categories-results:grid-cols-[minmax(0,46fr)_minmax(0,24fr)_minmax(0,14fr)_minmax(0,16fr)]";
const wide = "hidden @min-2xl/categories-results:block";
const names = ["w-40", "w-45", "w-42", "w-52", "w-35", "w-32", "w-28", "w-34", "w-29", "w-22", "w-44"];

export function CategoriesTableLoading() {
  return (
    <div role="status" aria-label={TH.loading} className="@container/categories-results min-w-0 shrink-0 motion-reduce:[&_.animate-pulse]:animate-none">
      <div aria-hidden="true" className="min-w-80">
        <div data-category-controls className={`${grid} h-10 bg-background`}>
          <Skeleton className="ml-5 h-3 w-28 max-w-full bg-t1-gray-300" />
          <Skeleton className={`mx-3 h-3 w-22 bg-t1-gray-300 ${wide}`} />
          <Skeleton className="mx-3 h-3 justify-self-stretch bg-t1-gray-300 @min-2xl/categories-results:w-24 @min-2xl/categories-results:justify-self-end" />
          <Skeleton className="mx-3 h-3 w-16 bg-t1-gray-300 @min-2xl/categories-results:ml-8" />
        </div>
        {names.map((name, index) => {
          const child = index > 0 && index < 4;
          return (
            <div
              key={name}
              className={`${grid} h-12 ${child ? "bg-background" : ""}`}
            >
              <div className={`flex min-w-0 items-center gap-2 pr-3 ${child ? "pl-14" : "pl-5"}`}>
                <Skeleton className="size-4 shrink-0 bg-t1-gray-200" />
                <Skeleton className={`h-3.5 min-w-0 bg-t1-gray-200 ${name}`} />
              </div>
              <Skeleton className={`mx-3 h-3 ${child ? "w-21" : "w-8"} ${wide}`} />
              <Skeleton className="mx-3 h-3.5 w-14 justify-self-end bg-t1-gray-200" />
              <Skeleton className="mx-3 h-5.5 w-16 rounded-full @min-2xl/categories-results:ml-8" />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CategoriesPaginationLoading() {
  return (
    <div data-category-controls aria-hidden="true" className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 motion-reduce:[&_.animate-pulse]:animate-none">
      <Skeleton className="h-3.5 w-55 max-w-full" />
      <Skeleton className="h-8 w-60 max-w-full max-sm:h-10" />
    </div>
  );
}

export function CategoriesControlsLoading() {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Skeleton className="h-4 w-65 max-w-1/2 bg-t1-gray-200 motion-reduce:animate-none" />
        <Skeleton className="h-9 w-32 rounded-lg bg-t1-gray-300 motion-reduce:animate-none max-sm:h-10" />
      </div>
      <Card aria-hidden="true" className="@container/category-filters min-w-0 p-3 motion-reduce:[&_.animate-pulse]:animate-none">
        <div className="grid min-w-0 grid-cols-2 items-center gap-2.5 @min-3xl/category-filters:flex">
          <Skeleton className="col-span-2 h-9 min-w-0 flex-1 rounded-lg max-sm:h-10 @min-3xl/category-filters:max-w-80" />
          <Skeleton className="h-9 rounded-md max-sm:h-10 @min-3xl/category-filters:w-42" />
          <Skeleton className="h-9 rounded-md max-sm:h-10 @min-3xl/category-filters:w-42" />
          <Skeleton className="col-span-2 h-9 w-56 max-w-full rounded-md @min-3xl/category-filters:ml-auto" />
        </div>
      </Card>
    </>
  );
}

export function CategoriesListLoading() {
  return (
    <CategoriesFrame>
      {/* The shell header already shows the title. */}
      <h1 className="sr-only">{TH.title}</h1>
      <CategoriesControlsLoading />
      <Card data-category-results className="flex min-w-0 flex-col overflow-hidden group-data-[bounded=true]/categories-workspace:min-h-0 group-data-[bounded=true]/categories-workspace:flex-1 group-data-[bounded=true]/categories-workspace:shrink">
        <div className="min-w-0 overflow-auto group-data-[bounded=true]/categories-workspace:min-h-0 group-data-[bounded=true]/categories-workspace:flex-1">
          <CategoriesTableLoading />
        </div>
        <CategoriesPaginationLoading />
      </Card>
    </CategoriesFrame>
  );
}
