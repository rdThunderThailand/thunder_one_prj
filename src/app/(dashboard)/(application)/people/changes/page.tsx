import { mapCoreChangeCounts, mapCoreChangeRequest } from "@/features/people/changes/core-mapper";
import { getChangeRequests } from "@/features/people/changes/services/change-requests-api";
import { ChangesPage } from "@/features/people/changes";
import { getAuthToken, getSession } from "@/features/auth/services/get-session";

// HR Manager — change requests roster + approve/reject detail panel ("การเปลี่ยนแปลง"). Real data from Core's
// GET /tenants/:id/changes (People P4).
export default async function PeopleChangesPage() {
  const session = await getSession();
  const token = await getAuthToken();
  const tenantId = session !== "forbidden" ? session.tenantId : null;

  if (!token || !tenantId) {
    return <ChangesPage rows={null} counts={null} tenantId={null} />;
  }

  const page = await getChangeRequests(token, tenantId);
  if (!page) {
    return <ChangesPage rows={null} counts={null} tenantId={tenantId} />;
  }

  const now = new Date();
  return (
    <ChangesPage
      rows={page.data.map((row) => mapCoreChangeRequest(row, now))}
      counts={mapCoreChangeCounts(page)}
      tenantId={tenantId}
    />
  );
}
