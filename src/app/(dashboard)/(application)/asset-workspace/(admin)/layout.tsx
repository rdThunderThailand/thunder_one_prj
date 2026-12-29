import { requireAssetWorkspacePortal } from "@/config/asset-workspace-guard";
import { getSession } from "@/features/auth/services/get-session";

// Asset Admin pages; employees go to My Assets (config/asset-workspace-guard.ts).
export default async function AssetWorkspaceAdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  requireAssetWorkspacePortal(await getSession(), "admin");
  return children;
}
