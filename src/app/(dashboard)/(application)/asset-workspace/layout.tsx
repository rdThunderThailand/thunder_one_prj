import type { Metadata } from "next";
import { requireAppAccess } from "@/config/tenant-access";
import { PageMarginMarker } from "@/features/asset-workspace/components/PageMarginMarker";
import { getSession } from "@/features/auth/services/get-session";

// Sets the browser-tab title for every page in this App
// ("Asset Workspace | ThunderOne" via the root title template). Hidden on
// Production by env.assetWorkspaceMvp until Core ships its API — gated in
// src/proxy.ts (docs/adr/0097). A tenant without this App switched on is sent
// to an App it may open instead (config/tenant-access.ts).
export const metadata: Metadata = { title: "Asset Workspace" };

export default async function AssetWorkspaceLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  requireAppAccess(await getSession(), "asset-workspace");
  return (
    <>
      <PageMarginMarker />
      {children}
    </>
  );
}
