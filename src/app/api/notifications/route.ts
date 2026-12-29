import { NextResponse } from "next/server";
import { resolveAssetWorkspaceRole } from "@/config/asset-workspace-access";
import { resolveRole, resolveShellVariant } from "@/config/rbac";
import { loadReturnNotices } from "@/features/asset-workspace/services/return-notices";
import { getAuthToken, getSession } from "@/features/auth/services/get-session";
import { loadMyWork } from "@/features/my-work/load-my-work";

export const dynamic = "force-dynamic";

// Feed for the Topbar bell. Core has no notifications system, so the bell
// shows "things that need you" — exactly My Work's items (same sources,
// same employee/admin scoping via features/my-work/work-items.ts), so the
// two can never disagree. Asset return notices come on top of them, marked
// `bellOnly`. Read/unread lives per browser on the client.
//
// `available: false` means none of the sources could be read (no session,
// Core down) — the bell shows an error state rather than "all caught up".
export async function GET() {
  const session = await getSession();
  const token = await getAuthToken();
  if (session === "forbidden" || !token || !session.tenantId) {
    return NextResponse.json({ items: [], available: false }, { status: 401 });
  }

  const scope = resolveShellVariant(resolveRole(session)) === "employee" ? "personal" : "admin";
  const [work, returns] = await Promise.all([
    loadMyWork(token, session.tenantId, session.userId, scope),
    loadReturnNotices(token, session.tenantId, resolveAssetWorkspaceRole(session) !== "employee"),
  ]);

  return NextResponse.json({
    // Returns first: the bell lists only the first items.
    items: [...returns, ...work.items.map(({ id, kind, title, dateNote, href }) => ({ id, kind, title, dateNote, href }))],
    available: returns.length > 0 || Object.values(work.available).some(Boolean),
  });
}
