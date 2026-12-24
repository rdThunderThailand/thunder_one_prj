import { Suspense } from "react";
import { OverviewPage, type OverviewData } from "@/features/asset-workspace/components/overview/OverviewPage";
import { OverviewSkeleton } from "@/features/asset-workspace/components/overview/OverviewSkeleton";
import {
  getCategoryCounts,
  getExpiredWarranties,
  getExpiringWarranties,
  getInMaintenance,
  getLocationCounts,
  getRecentActivity,
  getStatusCounts,
  getWarrantyCounts,
} from "@/features/asset-workspace/services/asset-overview-api";
import { getAuthToken, getSession } from "@/features/auth/services/get-session";

// Overview — every widget loads in parallel and fails on its own (docs/adr/0097 route `/`).
// The Suspense boundary gives this page its own skeleton (v4 frame B) without touching the other routes' loading state.
async function OverviewContent() {
  const session = await getSession();
  const token = await getAuthToken();
  const tenantId = session !== "forbidden" ? session.tenantId : null;

  const [statusCounts, warrantyCounts, categories, locations, expiring, expired, maintenance, activity] =
    token && tenantId
      ? await Promise.all([
          getStatusCounts(token, tenantId),
          getWarrantyCounts(token, tenantId),
          getCategoryCounts(token, tenantId),
          getLocationCounts(token, tenantId),
          getExpiringWarranties(token, tenantId),
          getExpiredWarranties(token, tenantId),
          getInMaintenance(token, tenantId),
          getRecentActivity(token, tenantId),
        ])
      : [null, null, null, null, null, null, null, null];

  // One half failing fails the widget: a partial list would read as "nothing else needs attention".
  const warranties = expiring && expired && [...expired, ...expiring];
  const data: OverviewData = { statusCounts, warrantyCounts, categories, locations, warranties, maintenance, activity };
  return (
    <OverviewPage
      data={data}
      updatedAt={new Date().toISOString()}
    />
  );
}

export default function AssetWorkspaceOverviewPage() {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <OverviewContent />
    </Suspense>
  );
}
