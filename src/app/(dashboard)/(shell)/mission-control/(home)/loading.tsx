import { getSession } from "@/features/auth/services/get-session";
import { buildHomeView, PlatformHome } from "@/features/platform-home";
import { homeContext } from "./home-context";

// In the (home) route group so this fallback wraps only the homepage — a
// loading.tsx directly in mission-control/ would also wrap the
// approvals/insights/reports sub-routes and flash the home skeleton there.
//
// Reads the session so the greeting shows at once. The dashboard layout has
// already awaited the same request-cached call, so this adds no wait.
export default async function Loading() {
  return <PlatformHome view={buildHomeView(homeContext(await getSession(), new Date()), null)} />;
}
