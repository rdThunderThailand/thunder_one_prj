// Real Thunder_Core integration for the Departures page (/people/departures).
// Core's People P5 routes (Thunder_Core `src/app/api/core/v1/tenants/[id]/offboardings/**`,
// on production since v0.37.0). The same data is served by the People Service at
// /people/v1/tenants/{tenantId}/offboardings; this page switches path once the BFF
// talks to the gateway (ClickUp CU-14ynqxzj21u, gateway 1/2).
//
// `getOffboardings` is server-only (coreGet, fails open to null). The writes are
// client-safe (requestApi via /api/proxy), same split as people/new-hires.
import { coreGet } from "@/lib/core/core-get";
import { requestApi } from "@/lib/api/media-api";

export type CoreOffboardingStatus = "in_progress" | "completed" | "cancelled";
export type CoreExitType = "resignation" | "contract_end" | "retirement" | "termination" | "other";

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

export interface CoreOffboardingStep {
  step_index: number;
  label: string;
  done: boolean;
  pending_label: string | null;
  completed_at: string | null;
}

export interface CoreOffboarding {
  id: string;
  tenant_id: string;
  membership_id: string;
  exit_type: CoreExitType;
  exit_date: string | null;
  reason: string | null;
  status: CoreOffboardingStatus;
  responsible_membership_id: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
  member: CoreMemberSummary | null;
  responsible: CoreMemberSummary | null;
  progress: { done: number; total: number };
  days_until_exit: number | null;
  due_soon: boolean;
  steps: CoreOffboardingStep[];
}

export interface CoreOffboardingPage {
  data: CoreOffboarding[];
  count: number;
  /** Tenant-wide: in_progress, due_soon (a subset of in_progress), completed, cancelled. */
  counts: Record<string, number>;
}

export async function getOffboardings(token: string, tenantId: string): Promise<CoreOffboardingPage | null> {
  return coreGet<CoreOffboardingPage>(`/tenants/${tenantId}/offboardings?limit=100`, token);
}

/** PATCH .../offboardings/:id/steps — answers the whole case. */
export async function updateOffboardingStep(
  tenantId: string,
  offboardingId: string,
  stepIndex: number,
  done: boolean
): Promise<CoreOffboarding> {
  return requestApi<CoreOffboarding>("PATCH", `/tenants/${tenantId}/offboardings/${offboardingId}/steps`, {
    step_index: stepIndex,
    done,
  });
}

/** PATCH .../offboardings/:id with `action`. Completing the case also removes the
 *  member's access to the tenant (Core's offboarding saga, a minute later). */
export async function closeOffboarding(
  tenantId: string,
  offboardingId: string,
  action: "complete" | "cancel"
): Promise<CoreOffboarding> {
  return requestApi<CoreOffboarding>("PATCH", `/tenants/${tenantId}/offboardings/${offboardingId}`, { action });
}
