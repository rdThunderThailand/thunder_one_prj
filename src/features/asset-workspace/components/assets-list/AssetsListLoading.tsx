import { Skeleton } from "@/components/ui/Skeleton";
import { Card } from "@/components/ui/Card";
import { TH } from "./assets-th";

// Shared with AssetsSummary, so the loading row and the loaded one have the same shape.
// Below 1280px the warranty tile keeps its width; on a phone it and Total take the full row.
export const SUMMARY_ROW = "grid grid-cols-2 gap-3 sm:grid-cols-[repeat(2,minmax(0,1fr))_minmax(16.75rem,1fr)] xl:grid-cols-[repeat(5,minmax(0,1fr))_16.75rem]";
const TILE_BASE = "flex min-h-28.75 min-w-0 items-center rounded-lg! py-3.5";
// Up to 1439px the icon and spacing are smaller, so the change from last month is not cut.
export const TILE = `${TILE_BASE} gap-2 pr-0.5 pl-2 min-[90rem]:gap-3 min-[90rem]:px-3`;
export const WARRANTY_TILE = `${TILE_BASE} gap-2 px-3`;
const ICON_BASE = "flex shrink-0 items-center justify-center rounded-full";
export const TILE_ICON = `${ICON_BASE} size-6.5 min-[90rem]:size-10`;
export const WARRANTY_TILE_ICON = `${ICON_BASE} size-10`;
export const TILE_LINE = "min-w-0 text-2xs leading-4.5 tabular-nums text-muted-foreground";
export const TILE_VALUE = "text-base leading-7 font-bold text-foreground";

export function AssetsWarrantyTileLoading() {
  return (
    <Card className={`${WARRANTY_TILE} motion-reduce:[&_*]:animate-none`}>
      <span className="sr-only">{TH.warrantyLoading}</span>
      <Skeleton className={WARRANTY_TILE_ICON} />
      <div className="space-y-2">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-5 w-18" />
        <Skeleton className="h-3 w-10" />
      </div>
      <div className="ml-auto space-y-2">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-2.5 w-18" />
        ))}
      </div>
    </Card>
  );
}

export function AssetsSummaryLoading() {
  return (
    <section aria-label={TH.totalsLoading} role="status" className={SUMMARY_ROW}>
      {Array.from({ length: 5 }, (_, index) => (
        <Card key={index} className={`${TILE} motion-reduce:[&_*]:animate-none ${index === 0 ? "max-sm:col-span-2" : ""}`}>
          <Skeleton className={TILE_ICON} />
          <div className="min-w-0 space-y-2">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-5 w-10" />
            <Skeleton className="h-3 w-18" />
          </div>
        </Card>
      ))}
      <div className="max-sm:col-span-2 [&>*]:h-full">
        <AssetsWarrantyTileLoading />
      </div>
    </section>
  );
}

export function AssetsTableLoading() {
  return (
    <div role="status" aria-label="Loading asset rows" className="min-w-0">
      <div className="hidden @min-5xl/assets-results:block">
        <div className="grid h-10 grid-cols-[2rem_minmax(0,2fr)_repeat(7,minmax(0,1fr))_4rem] items-center gap-3 border-y border-border bg-muted px-3">
          {Array.from({ length: 10 }, (_, index) => (
            <Skeleton key={index} className="h-3 w-full motion-reduce:animate-none" />
          ))}
        </div>
        {Array.from({ length: 8 }, (_, row) => (
          <div key={row} className="grid h-12 grid-cols-[2rem_minmax(0,2fr)_repeat(7,minmax(0,1fr))_4rem] items-center gap-3 border-b border-border px-3">
            <Skeleton className="size-4 rounded-control motion-reduce:animate-none" />
            <div className="flex min-w-0 items-center gap-2">
              <Skeleton className="size-8 shrink-0 rounded-control motion-reduce:animate-none" />
              <Skeleton className="h-3 w-4/5 motion-reduce:animate-none" />
            </div>
            {Array.from({ length: 8 }, (_, col) => (
              <Skeleton key={col} className="h-3 w-4/5 motion-reduce:animate-none" />
            ))}
          </div>
        ))}
      </div>
      <div className="divide-y divide-border @min-5xl/assets-results:hidden">
        {Array.from({ length: 5 }, (_, row) => (
          <div key={row} className="space-y-3 p-3">
            <div className="flex items-center gap-3">
              <Skeleton className="size-4 shrink-0 motion-reduce:animate-none" />
              <Skeleton className="size-10 shrink-0 rounded-control motion-reduce:animate-none" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4 motion-reduce:animate-none" />
                <Skeleton className="h-3 w-1/2 motion-reduce:animate-none" />
              </div>
            </div>
            <Skeleton className="h-4 w-1/3 motion-reduce:animate-none" />
            <Skeleton className="h-3 w-1/2 motion-reduce:animate-none" />
          </div>
        ))}
      </div>
    </div>
  );
}
