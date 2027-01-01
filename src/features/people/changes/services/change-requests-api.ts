// Real Thunder_Core integration for the Changes page (/people/changes). Core's People P4 routes
// (Thunder_Core `src/app/api/core/v1/tenants/[id]/changes/**`, on production since v0.37.0). The same data is
// served by the People Service at /people/v1/tenants/{tenantId}/changes; this page switches path once the BFF
// talks to the gateway (ClickUp CU-14ynqxzj21u, gateway 1/2).
//
// `getChangeRequests` is server-only (coreGet, fails open to null); `decideChangeRequest` is client-safe
// (requestApi via /api/proxy). Approve and reject need tenant admin: Core answers 403 for a manager.
import { coreGet } from "@/lib/core/core-get";
import { requestApi } from "@/lib/api/media-api";

/** Core's member summary (`fetchMemberSummaries` in @thunder/tenant-access). */
export interface CoreMemberSummary {
  id: string;
  name: string;
  email: string | null;
  avatar_url: string | null;
  employee_code: string | null;
  job_title: string | null;
  default_department_id: string | null;
}

export type CoreChangeType =
  | "transfer"
  | "position"
  | "manager"
  | "employment_type"
  | "location"
  | "work_hours"
  | "company";

export type CoreChangeStatus = "pending_approval" | "in_progress" | "needs_info" | "completed" | "cancelled";

export interface CoreChangeRequest {
  id: string;
  tenant_id: string;
  membership_id: string;
  change_type: CoreChangeType;
  from_value: string | null;
  to_value: string;
  details: Record<string, unknown>;
  effective_date: string | null;
  reason: string | null;
  note: string | null;
  status: CoreChangeStatus;
  requested_by: string | null;
  decided_by: string | null;
  decided_at: string | null;
  decision_note: string | null;
  created_at: string;
  updated_at: string;
  member: CoreMemberSummary | null;
  requested_by_name: string | null;
  decided_by_name: string | null;
}

export interface CoreChangeRequestPage {
  data: CoreChangeRequest[];
  count: number;
  /** Tenant-wide, one entry per status. */
  counts: Record<string, number>;
}

export async function getChangeRequests(token: string, tenantId: string): Promise<CoreChangeRequestPage | null> {
  return coreGet<CoreChangeRequestPage>(`/tenants/${tenantId}/changes?limit=100`, token);
}

/** PATCH .../changes/:id with `action`: approve → completed, reject → cancelled. Records the decision only;
 *  Core does not apply the new value to the member (People P4 v1). */
export async function decideChangeRequest(
  tenantId: string,
  changeId: string,
  action: "approve" | "reject"
): Promise<CoreChangeRequest> {
  return requestApi<CoreChangeRequest>("PATCH", `/tenants/${tenantId}/changes/${changeId}`, { action });
}
