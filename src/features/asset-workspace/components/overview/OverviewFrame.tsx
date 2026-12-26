import type { ReactNode } from "react";
import { OverviewStatusBar } from "./OverviewStatusBar";

/** v4 Row 3: the table is wider than the two lists from 1280px. */
export const LIST_ROW =
  "grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,0.88fr)_minmax(0,1fr)]";

/**
 * Overview content plus the v4 status bar. The margins undo the padding of `main` (16px, 24px from xl): v4 starts 8px
 * under the shell header, and the status bar stays at the bottom edge.
 */
export function OverviewFrame({ updatedAt, children }: { updatedAt?: string; children: ReactNode }) {
  return (
    <div className="-mt-2 -mb-4 flex min-h-[calc(100%+1.5rem)] flex-col xl:-mt-4 xl:-mb-6 xl:min-h-[calc(100%+2.5rem)]">
      {/* v4 cards have a 12px radius, except the KPI cards; the shared Card (16px) stays as is for other pages. */}
      <div className="flex flex-1 flex-col gap-4 pb-4 [&_.rounded-xl:not([data-kpi])]:rounded-lg">{children}</div>
      <OverviewStatusBar updatedAt={updatedAt} />
    </div>
  );
}
