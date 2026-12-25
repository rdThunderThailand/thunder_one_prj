import { AssetsHistoryView } from "@/features/asset-workspace/components/assets-history/AssetsHistoryView";
import type { AssignmentSearchParams } from "@/features/asset-workspace/domain/assignment-current";
import { readAssignmentHistoryQuery } from "@/features/asset-workspace/domain/assignment-history";
import { getAssignmentHistory } from "@/features/asset-workspace/services/asset-assignments-api";
import { getAuthToken, getSession } from "@/features/auth/services/get-session";

export default async function AssignmentHistoryPage({ searchParams }: { searchParams: Promise<AssignmentSearchParams> }) {
  const [params, session, token] = await Promise.all([searchParams, getSession(), getAuthToken()]);
  const parsed = readAssignmentHistoryQuery(params);
  const query = parsed.ok ? parsed.query : { page: 1, pageSize: 20 };
  const failed = (code: string) => ({ ok: false as const, code });
  const result = !token ? failed("UNAUTHENTICATED")
    : session === "forbidden" || !session.tenantId ? failed("PERMISSION_DENIED")
      : !parsed.ok ? failed("VALIDATION")
        : await getAssignmentHistory({ tenantId: session.tenantId, token }, query);
  return (
    <AssetsHistoryView
      result={result}
      query={query}
      filtered={parsed.ok && parsed.filtered}
      readAt={new Date().toISOString()}
    />
  );
}
