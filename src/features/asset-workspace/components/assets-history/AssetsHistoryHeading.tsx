import Link from "next/link";
import { ChevronLeftIcon } from "@/components/ui/icons";
import { TH_HISTORY } from "./history-th";

export function AssetsHistoryHeading() {
  return (
    <div className="flex min-h-9 min-w-0 items-center gap-2 text-xs leading-5">
      <Link
        href="/asset-workspace/assets"
        className="flex shrink-0 items-center gap-1 rounded-xs font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring max-sm:min-h-10"
      >
        <ChevronLeftIcon aria-hidden="true" className="size-3 text-foreground" />
        {TH_HISTORY.back}
      </Link>
      <span aria-hidden="true" className="text-muted-foreground">/</span>
      <h1 className="min-w-0 truncate text-sm leading-6 font-semibold text-foreground">{TH_HISTORY.title}</h1>
    </div>
  );
}
