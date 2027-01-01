import type { ReactNode } from "react";
import { OverviewStatusBar } from "../overview/OverviewStatusBar";
import { AssetsListWorkspace } from "./AssetsListWorkspace";

/**
 * The list plus the Overview's status bar at the bottom edge. As in OverviewFrame, the margins undo the padding of `main`.
 * While the list fits the screen the frame has a fixed height, so only the rows scroll and the bar stays visible.
 * `data-asset-workspace` gives this page the Overview's 16px margin on tablets (see DashboardFrame).
 */
export function AssetsListFrame({ updatedAt, children }: { updatedAt?: string; children: ReactNode }) {
  return (
    <div
      data-asset-workspace
      className="-mt-2 -mb-4 flex min-h-[calc(100%+1.5rem)] flex-col min-[60rem]:has-data-[bounded=true]:h-[calc(100%+1.5rem)] xl:-mt-4 xl:-mb-6 xl:min-h-[calc(100%+2.5rem)] xl:has-data-[bounded=true]:h-[calc(100%+2.5rem)]"
    >
      <div className="min-h-0 flex-1 pb-3">
        <AssetsListWorkspace>{children}</AssetsListWorkspace>
      </div>
      <OverviewStatusBar updatedAt={updatedAt} />
    </div>
  );
}
