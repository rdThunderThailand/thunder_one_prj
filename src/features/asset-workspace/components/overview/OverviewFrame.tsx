import type { ReactNode } from "react";
import { OverviewStatusBar } from "./OverviewStatusBar";

/** Overview content plus the v3 status bar, which stays at the bottom edge of `main` (its padding: 16px, 24px from xl). */
export function OverviewFrame({ updatedAt, children }: { updatedAt?: string; children: ReactNode }) {
  return (
    <div className="-mb-4 flex min-h-[calc(100%+1rem)] flex-col xl:-mb-6 xl:min-h-[calc(100%+1.5rem)]">
      {/* v3 cards have a 12px radius; the shared Card (16px) stays as is for other pages. */}
      <div className="space-y-4 pb-4 [&_.rounded-xl]:rounded-lg">{children}</div>
      <OverviewStatusBar updatedAt={updatedAt} />
    </div>
  );
}
