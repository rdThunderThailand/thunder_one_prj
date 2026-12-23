"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import type { AssetWorkspaceRole } from "@/config/nav/asset-workspace-roles";
import { isPlatformShellRoute } from "@/config/nav/shell";
import { MobileNavigation } from "./MobileNavigation";
import { PlatformShellFrame, type PlatformShellFrameProps } from "./PlatformShellFrame";
import { Topbar } from "./Topbar";

type DashboardFrameProps = Omit<PlatformShellFrameProps, "activeHref" | "status"> & {
  assetWorkspaceRole: AssetWorkspaceRole;
  children: ReactNode;
};

/** Picks the chrome from the route, which the server layout cannot see: platform shell or App shell. */
export function DashboardFrame({ assetWorkspaceRole, ...shell }: DashboardFrameProps) {
  const pathname = usePathname();
  if (isPlatformShellRoute(pathname)) return <PlatformShellFrame {...shell} />;

  const { userName, roleLabel, avatarUrl, locale, helpSupport, today, tenantId, tenantName, availableTenants, children } = shell;
  return (
    <div className="flex h-full">
      <MobileNavigation
        sidebarProps={{
          tenantId,
          tenantName,
          availableTenants,
          assetWorkspaceRole,
        }}
      >
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <Topbar
            userName={userName}
            roleLabel={roleLabel}
            avatarUrl={avatarUrl}
            locale={locale}
            helpSupport={helpSupport}
            today={today}
            assetWorkspaceRole={assetWorkspaceRole}
          />
          {/* Pages with PageMarginMarker keep a 16px margin up to 1280px (Grid / Breakpoints standard). */}
          <main className="flex-1 min-w-0 overflow-y-auto bg-t1-gray-50 px-4 py-4 md:px-6 md:py-6 md:max-xl:has-[[data-asset-workspace]]:p-4">
            {children}
          </main>
        </div>
      </MobileNavigation>
    </div>
  );
}
