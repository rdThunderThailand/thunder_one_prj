import { NextResponse } from "next/server";
import { resolveAssetWorkspaceRole } from "@/config/asset-workspace-access";
import { resolveRole, resolveShellVariant } from "@/config/rbac";
import { bellFeed } from "@/features/asset-workspace/domain/bell-feed";
import { loadReturnNotices } from "@/features/asset-workspace/services/return-notices";
import { loadTransferNotices } from "@/features/asset-workspace/services/transfer-notices";
import { getAuthToken, getSession } from "@/features/auth/services/get-session";
import { loadMyWork } from "@/features/my-work/load-my-work";

export const dynamic = "force-dynamic";

// Feed for the Topbar bell. Core has no notifications system, so the bell
// shows "things that need you" — exactly My Work's items (same sources,
// same employee/admin scoping via features/my-work/work-items.ts), so the
// two can never disagree. Asset return and transfer notices come on top of
// them, marked `bellOnly`. Read/unread lives per browser on the client.
//
// `available: false` means there is nothing to show and a source could not be
// read (no session, Core down) — the bell shows an error state rather than
// "all caught up".
export async function GET() {
  const session = await getSession();
  const token = await getAuthToken();
  if (session === "forbidden" || !token || !session.tenantId) {
    return NextResponse.json({ items: [], available: false }, { status: 401 });
  }

  const scope = resolveShellVariant(resolveRole(session)) === "employee" ? "personal" : "admin";
  const admin = resolveAssetWorkspaceRole(session) !== "employee";
  const [work, returns, transfers] = await Promise.all([
    loadMyWork(token, session.tenantId, session.userId, scope),
    loadReturnNotices(token, session.tenantId, admin),
    loadTransferNotices(token, session.tenantId, admin),
  ]);

  return NextResponse.json(bellFeed([returns, transfers], {
    items: work.items.map(({ id, kind, title, dateNote, href }) => ({ id, kind, title, dateNote, href })),
    available: Object.values(work.available).some(Boolean),
  }));
}
