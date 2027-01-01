import { mapCoreOrgTree } from "@/features/people/org-structure/core-mapper";
import { getOrganizations } from "@/features/people/org-structure/services/organizations-api";
import { mapCoreOffboarding, mapCoreOffboardingCounts } from "@/features/people/departures/core-mapper";
import { getOffboardings } from "@/features/people/departures/services/offboarding-api";
import { DeparturesPage } from "@/features/people/departures";
import { getAuthToken, getSession } from "@/features/auth/services/get-session";

// HR Manager — departures roster + offboarding detail panel ("ออกจากองค์กร"). Real data from Core's
// GET /tenants/:id/offboardings (People P5) + GET /tenants/:id/organizations (only to turn the member's
// default_department_id into a "Division / Team" label, as people/personnel does).
export default async function PeopleDeparturesPage() {
  const session = await getSession();
  const token = await getAuthToken();
  const tenantId = session !== "forbidden" ? session.tenantId : null;

  if (!token || !tenantId) {
    return <DeparturesPage rows={null} counts={null} tenantId={null} />;
  }

  const [page, orgTree] = await Promise.all([getOffboardings(token, tenantId), getOrganizations(token, tenantId)]);
  if (!page) {
    return <DeparturesPage rows={null} counts={null} tenantId={tenantId} />;
  }

  const { units } = mapCoreOrgTree(orgTree ?? [], []);
  return (
    <DeparturesPage
      rows={page.data.map((row) => mapCoreOffboarding(row, units))}
      counts={mapCoreOffboardingCounts(page)}
      tenantId={tenantId}
    />
  );
}
