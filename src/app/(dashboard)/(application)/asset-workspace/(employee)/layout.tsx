import { requireAssetWorkspacePortal } from "@/config/asset-workspace-guard";
import { getSession } from "@/features/auth/services/get-session";

// Employee portal; Asset Admins go back to Overview (config/asset-workspace-guard.ts).
export default async function AssetWorkspaceEmployeeLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  requireAssetWorkspacePortal(await getSession(), "employee");
  return children;
}
