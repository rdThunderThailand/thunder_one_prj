"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { TH, thTime } from "./overview-th";

const REFRESH_MS = 5 * 60_000;

/** v4 footer. `updatedAt` is when the server read the data; without it (loading) the time shows a dash. */
export function OverviewStatusBar({ updatedAt }: { updatedAt?: string }) {
  const router = useRouter();

  // Re-reads the page's data while the tab is visible, which is what "auto refresh: on" promises.
  useEffect(() => {
    if (!updatedAt) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [router, updatedAt]);

  return (
    <footer className="sticky -bottom-4 z-10 -mx-4 mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-border bg-t1-gray-50 px-4 py-2 text-2xs text-muted-foreground xl:-bottom-6 xl:-mx-6 xl:px-6">
      <span className="h-1.5 w-1.5 rounded-full bg-success" />
      <span>{TH.autoRefreshOn}</span>
      <span aria-hidden="true">·</span>
      <span className="tabular-nums">
        {TH.lastUpdated}: {updatedAt ? thTime(updatedAt) : "—"}
      </span>
      <span aria-hidden="true">·</span>
      <span>{TH.timeZone}</span>
    </footer>
  );
}
