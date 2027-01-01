import type { Metadata } from "next";
import { getAssetSummary } from "@/features/asset-intelligence/assets";
import { requireShellAccess, resolveRole } from "@/config/rbac";
import { getAuthToken, getSession } from "@/features/auth/services/get-session";
import { computeHomeStats } from "@/features/mission-control/core-mapper";
import { getChannelHealthSummary } from "@/features/mission-control/services/channels-api";
import { getRecentLogs } from "@/features/mission-control/services/dashboard-api";
import { loadMyWork } from "@/features/my-work/load-my-work";
import { EMPTY_MY_WORK } from "@/features/my-work/work-items";
import { getMembers } from "@/features/people/personnel";
import { buildHomeView, PlatformHome, type HomeSources } from "@/features/platform-home";
import { homeContext } from "./home-context";

export const metadata: Metadata = { title: "หน้าแรก" };

/** A source that throws counts as failed (`null`), like one that answers with an error, so it only
 *  ever breaks its own zone. */
async function orNull<T>(source: Promise<T | null>): Promise<T | null> {
  try {
    return await source;
  } catch (error) {
    console.error("[home] source failed", error);
    return null;
  }
}

// The dashboard layout already gates this route on tenant access; the
// session is re-fetched here for the greeting's display name and for the
// access gate + persona below, matching getSession's own "nothing is
// trusted to a single check" philosophy.
export default async function MissionControlRoute() {
  const session = await getSession();
  requireShellAccess(resolveRole(session));

  const now = new Date();
  const context = homeContext(session, now);
  const executive = context.persona === "executive";
  const token = await getAuthToken();
  const tenantId = session !== "forbidden" ? session.tenantId : null;
  const userId = session !== "forbidden" ? session.userId : null;
  const none = Promise.resolve(null);

  // Deliberately not awaited: PlatformHome streams each zone behind its own
  // <Suspense> skeleton, so the greeting paints right away. No token or
  // tenant reads as "every source failed", never as zeros.
  let sources: HomeSources = { work: Promise.resolve(EMPTY_MY_WORK), stats: none, logs: none };
  if (token && tenantId) {
    sources = {
      // Same scope as My Work and the bell for this user.
      work: orNull(loadMyWork(token, tenantId, userId, context.persona === "employee" ? "personal" : "admin")).then(
        (work) => work ?? EMPTY_MY_WORK
      ),
      // Only the executive home shows tenant-wide numbers and the tenant-wide audit trail.
      stats: executive
        ? Promise.all([
            orNull(getMembers(token, tenantId, { limit: 100 })),
            orNull(getAssetSummary(token, tenantId)),
            orNull(getChannelHealthSummary(token)),
          ]).then(([members, assets, channels]) => computeHomeStats(members, assets, channels, now))
        : none,
      logs: executive ? orNull(getRecentLogs(token, tenantId)) : none,
    };
  }

  return <PlatformHome view={buildHomeView(context, sources)} />;
}
