import type { ReactNode } from "react";
import { OverviewStatusBar } from "../overview/OverviewStatusBar";
import { CategoriesWorkspace } from "./CategoriesWorkspace";

/**
 * A category page plus the Overview's status bar at the bottom edge. As in AssetsListFrame, the margins undo the padding
 * of `main`, and `data-asset-workspace` keeps that padding at 16px on tablets (see DashboardFrame).
 */
export function CategoriesFrame({ updatedAt, children }: { updatedAt?: string; children: ReactNode }) {
  return (
    <div
      data-asset-workspace
      data-category-frame
      className="-mb-4 flex min-h-[calc(100%+1rem)] flex-col xl:-mt-2 xl:-mb-6 xl:min-h-[calc(100%+2rem)]"
    >
      <div className="min-w-0 pb-3">
        <CategoriesWorkspace>{children}</CategoriesWorkspace>
      </div>
      <OverviewStatusBar updatedAt={updatedAt} />
    </div>
  );
}
