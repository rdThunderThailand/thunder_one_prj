import { AssetsHistoryView } from "@/features/asset-workspace/components/assets-history/AssetsHistoryView";
import type { AssignmentSearchParams } from "@/features/asset-workspace/domain/assignment-current";
import { readCustodianHistoryQuery } from "@/features/asset-workspace/domain/assignment-history";
import { getAssignmentFilters, getAssignmentHistory } from "@/features/asset-workspace/services/asset-assignments-api";
import { getAuthToken, getSession } from "@/features/auth/services/get-session";

export default async function AssignmentHistoryPage({ searchParams }: { searchParams: Promise<AssignmentSearchParams> }) {
  const [params, session, token] = await Promise.all([searchParams, getSession(), getAuthToken()]);
  const parsed = readCustodianHistoryQuery(params);
  const query = parsed.ok ? parsed.query : { page: 1, pageSize: 20 };
  const failed = (code: string) => ({ ok: false as const, code });
  const auth = token && session !== "forbidden" && session.tenantId ? { tenantId: session.tenantId, token } : null;
  const denied = failed(token ? "PERMISSION_DENIED" : "UNAUTHENTICATED");
  const [result, options] = auth
    ? await Promise.all([parsed.ok ? getAssignmentHistory(auth, query) : failed("VALIDATION"), getAssignmentFilters(auth)])
    : [denied, denied];
  return (
    <AssetsHistoryView
      result={result}
      options={options}
      query={query}
      filtered={parsed.ok && parsed.filtered}
      readAt={new Date().toISOString()}
    />
  );
}
