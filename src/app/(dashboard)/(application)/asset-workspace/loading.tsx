"use client";

import { usePathname } from "next/navigation";
import { OverviewSkeleton } from "@/features/asset-workspace/components/overview/OverviewSkeleton";
import { LoadingState } from "@/features/asset-workspace/components/states/states";

// This boundary wraps every Asset Workspace route, so the Overview would show the generic rows first and then
// its own skeleton. Showing the same skeleton here makes the two boundaries look like one loading state.
export default function AssetWorkspaceLoading() {
  return usePathname() === "/asset-workspace" ? <OverviewSkeleton /> : <LoadingState />;
}
