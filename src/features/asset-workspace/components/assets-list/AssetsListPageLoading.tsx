"use client";

import { useSearchParams } from "next/navigation";
import { Skeleton } from "@/components/ui/Skeleton";
import { assetView } from "../../services/assets-list-query";
import { AssetsCardGridLoading } from "./AssetsCardGrid";
import { AssetsSummaryLoading } from "./AssetsListLoading";
import { AssetsFolderPanelLoading } from "./AssetsFolderPanel";
import { AssetsFolderTableLoading } from "./AssetsFolderTable";
import { TH } from "./assets-th";
import { AssetsListFrame } from "./AssetsListFrame";

// As the filters: two share a row on a phone.
const PHONE = "max-sm:w-auto max-sm:flex-[1_0_8rem]";

/** Same sizes as the paging line of the loaded page. */
export function AssetsPaginationLoading() {
  return (
    <div aria-hidden="true" className="flex flex-wrap items-center justify-between gap-3">
      <Skeleton className="h-4 w-44" />
      <Skeleton className="h-9 w-62 rounded-lg max-sm:h-10" />
    </div>
  );
}

/** Route loading screen. Pages below Assets can show it too, so it has no title text. */
export function AssetsListPageLoading() {
  const params = useSearchParams();
  return (
    <AssetsListFrame>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="sr-only">{TH.loading}</p>
        <Skeleton className="h-4 w-52" />
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-8 w-24 rounded-lg max-sm:h-10" />
          <Skeleton className="h-8 w-45 rounded-lg max-sm:h-10" />
          <Skeleton className="h-8 w-23 rounded-lg max-sm:h-10" />
        </div>
      </div>
      <AssetsSummaryLoading />
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-3">
        <Skeleton className="h-9 max-w-47 grow basis-42 rounded-md max-sm:h-10 max-sm:max-w-none max-sm:basis-full min-[1440px]:max-w-55" />
        <Skeleton className={`h-9 w-30 rounded-md ${PHONE}`} />
        <Skeleton className={`h-9 w-32 rounded-md min-[1440px]:w-42 ${PHONE}`} />
        <Skeleton className={`h-9 w-26 rounded-md ${PHONE}`} />
        <Skeleton className={`h-9 w-29 rounded-md lg:hidden ${PHONE}`} />
        <Skeleton className="h-8 w-21 rounded-md max-sm:h-10" />
        <Skeleton className="ml-auto h-9 w-20 rounded-lg max-sm:h-10" />
        <Skeleton className="h-9 w-51 rounded-md max-sm:h-10 max-sm:shrink" />
      </div>
      <div
        data-assets-table
        className="flex min-w-0 lg:gap-4 min-[60rem]:group-data-[bounded=true]/assets-workspace:min-h-0 min-[60rem]:group-data-[bounded=true]/assets-workspace:flex-1"
      >
        <AssetsFolderPanelLoading />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {assetView(params.toString()) === "cards" ? <AssetsCardGridLoading /> : (
            <div className="overflow-hidden rounded-lg border border-border bg-card">
              <AssetsFolderTableLoading />
            </div>
          )}
        </div>
      </div>
    </AssetsListFrame>
  );
}
