import { Skeleton } from "@/components/ui/Skeleton";
import { AssetsListFrame } from "../assets-list/AssetsListFrame";
import { AssetsHistoryHeading } from "./AssetsHistoryHeading";
import { AssetsHistoryResults } from "./AssetsHistoryResults";
import { AssetsHistoryTableLoading } from "./AssetsHistoryTable";
import { TH_HISTORY } from "./history-th";

// As the filters: two share a row on a phone.
const PHONE = "max-sm:h-10 max-sm:w-auto max-sm:flex-[1_0_8rem]";

export function AssetsHistoryLoading() {
  return (
    <AssetsListFrame>
      <AssetsHistoryHeading />
      <p role="status" className="sr-only">{TH_HISTORY.loading}</p>
      <div aria-hidden="true" className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-3 motion-reduce:[&_*]:animate-none">
        <Skeleton className="h-9 rounded-md max-sm:w-full sm:max-w-70 sm:grow sm:basis-47" />
        <Skeleton className={`h-9 w-37 rounded-md ${PHONE}`} />
        <Skeleton className={`h-9 rounded-md sm:max-w-48 sm:grow sm:basis-42 ${PHONE}`} />
        <Skeleton className={`h-9 rounded-md sm:max-w-56 sm:grow sm:basis-44 ${PHONE}`} />
      </div>
      <AssetsHistoryResults
        busy
        footer={(
          <div aria-hidden="true" className="flex flex-wrap items-center justify-between gap-3 motion-reduce:[&_*]:animate-none">
            <Skeleton className="h-8 w-80 max-w-full max-sm:h-10" />
            <Skeleton className="h-9 w-62 rounded-lg max-sm:h-10" />
          </div>
        )}
      >
        <AssetsHistoryTableLoading />
      </AssetsHistoryResults>
    </AssetsListFrame>
  );
}
