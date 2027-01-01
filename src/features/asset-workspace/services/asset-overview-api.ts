// Core reads for the Overview (E:\ThunderOne\docs\asset-ws-overview-fe-checklist.md §2). Server-only,
// like asset-list-api.ts: the token comes from the session cookie and is passed in. Each call
// fails open to `null` so one missing endpoint shows that widget's error state, not a broken page.
//
// All are Core v2 reads under `/api/core/v2/tenants/{id}/asset-workspace/`: `assets/summary`, `assets/list`, `categories`,
// `locations`, `activity`, `warranties`, `warranties/expiring` and `reports/warranty-expiry`.
import { env } from "@/config/env";
import type { AssetStatus } from "../domain/asset-status";
import {
  ATTENTION_LIMIT,
  ATTENTION_WARRANTY_DAYS,
  expiredSince,
  type AttentionRow,
  type BreakdownInput,
  type WarrantyCounts,
} from "../domain/overview";

async function coreGet<T>(path: string, token: string): Promise<T | null> {
  try {
    const res = await fetch(`${env.coreApiUrl}/api/core/v2${path}`, {
      headers: { "x-api-key": env.coreApiKey, Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const body = await res.json().catch(() => null);
    return (body?.data as T) ?? null;
  } catch {
    return null;
  }
}

/** `assets/summary`: counts per lifecycle status now and, once snapshotted, at the end of last month. */
export async function getStatusCounts(token: string, tenantId: string) {
  type ByStatus = { status: AssetStatus; count: number }[];
  const data = await coreGet<{ byStatus: ByStatus; lastMonth?: { month: string; byStatus: ByStatus } | null }>(
    `/tenants/${tenantId}/asset-workspace/assets/summary`,
    token,
  );
  const toCounts = (rows: ByStatus) => Object.fromEntries(rows.map((row) => [row.status, row.count]));
  return data && { now: toCounts(data.byStatus), lastMonth: data.lastMonth ? toCounts(data.lastMonth.byStatus) : null };
}

interface NamedCount {
  id: string;
  name: string;
  /** Assets in this group, Disposed not counted. */
  assetCount: number;
}

/** `categories`: categories with asset counts. */
export async function getCategoryCounts(token: string, tenantId: string): Promise<BreakdownInput[] | null> {
  const data = await coreGet<NamedCount[]>(`/tenants/${tenantId}/asset-workspace/categories`, token);
  return data && data.map((c) => ({ id: c.id, label: c.name, count: c.assetCount }));
}

export interface LocationCount extends BreakdownInput {
  latitude: number | null;
  longitude: number | null;
}

/** `locations`: locations with asset counts and coordinates (coordinates feed Assets on Map). */
export async function getLocationCounts(token: string, tenantId: string): Promise<LocationCount[] | null> {
  const data = await coreGet<(NamedCount & { latitude: number | null; longitude: number | null })[]>(
    `/tenants/${tenantId}/asset-workspace/locations`,
    token,
  );
  return (
    data &&
    data.map((l) => ({ id: l.id, label: l.name, count: l.assetCount, latitude: l.latitude, longitude: l.longitude }))
  );
}

/** Asset fields the v2 list and warranty reads share. */
interface AssetRef {
  id: string;
  name: string;
  assetTag: string;
  category: { id: string; name: string } | null;
  location: { id: string; name: string } | null;
}

function attentionRow(a: AssetRef, reason: AttentionRow["reason"], date: string): AttentionRow {
  return {
    assetId: a.id,
    assetName: a.name,
    assetTag: a.assetTag,
    category: a.category?.name ?? null,
    location: a.location?.name ?? null,
    reason,
    date,
  };
}

/** `warranties/expiring`: current warranties ending within 30 days, soonest first. */
export async function getExpiringWarranties(token: string, tenantId: string): Promise<AttentionRow[] | null> {
  const data = await coreGet<(AssetRef & { endDate: string })[]>(
    `/tenants/${tenantId}/asset-workspace/warranties/expiring?days=${ATTENTION_WARRANTY_DAYS}&limit=${ATTENTION_LIMIT}`,
    token,
  );
  return data && data.map((a) => attentionRow(a, "Warranty expiring", a.endDate));
}

/** `reports/warranty-expiry`: assets per warranty status, Disposed not counted. */
export async function getWarrantyCounts(token: string, tenantId: string): Promise<WarrantyCounts | null> {
  const data = await coreGet<{ byStatus: WarrantyCounts }>(`/tenants/${tenantId}/asset-workspace/reports/warranty-expiry`, token);
  return data && data.byStatus;
}

/** `warranties`: current warranties that ended within the last 30 days. This read has no location. */
export async function getExpiredWarranties(token: string, tenantId: string): Promise<AttentionRow[] | null> {
  const query = new URLSearchParams({ status: "Expired", end_from: expiredSince(), pageSize: String(ATTENTION_LIMIT) });
  const page = await coreGet<{ data: (Omit<AssetRef, "id" | "location"> & { assetId: string; endDate: string })[] }>(
    `/tenants/${tenantId}/asset-workspace/warranties?${query}`,
    token,
  );
  return page && page.data.map((a) => attentionRow({ ...a, id: a.assetId, location: null }, "Warranty expired", a.endDate));
}

/** `assets/list`: assets In Maintenance, longest first. */
export async function getInMaintenance(token: string, tenantId: string): Promise<AttentionRow[] | null> {
  const query = new URLSearchParams({
    status: "In Maintenance",
    sort: "status_since",
    pageSize: String(ATTENTION_LIMIT),
  });
  const page = await coreGet<{ data: (AssetRef & { statusSince: string })[] }>(
    `/tenants/${tenantId}/asset-workspace/assets/list?${query}`,
    token,
  );
  return page && page.data.map((a) => attentionRow(a, "In Maintenance", a.statusSince));
}

export interface ActivityEntry {
  id: string;
  /** `audit_events.event_action`, shown as-is so a new action never vanishes. */
  action: string;
  summary: string | null;
  assetId: string | null;
  assetName: string | null;
  actorName: string | null;
  at: string;
}

/** `activity`: latest asset events from `audit_events`. */
export function getRecentActivity(token: string, tenantId: string) {
  return coreGet<ActivityEntry[]>(`/tenants/${tenantId}/asset-workspace/activity?limit=5`, token);
}
