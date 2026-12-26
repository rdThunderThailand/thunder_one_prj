"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { APPS } from "@/config/apps";
import { resolveRecentWorkspaces, resolveShellNavItem, resolveShellTitle } from "@/config/nav/shell";
import type { AvailableTenant } from "@/features/auth/services/get-session";
import type { HelpSupportConfig } from "@/features/help/support";
import type { AppLocale } from "@/lib/app-locale";
import { useRecentWorkspaces } from "@/lib/workspace-prefs";
import { MobileNavigation } from "./MobileNavigation";
import { PlatformShellHeader } from "./PlatformShellHeader";
import { PlatformShellSidebar } from "./PlatformShellSidebar";
import { PlatformShellStatusBar, type ShellStatus } from "./PlatformShellStatusBar";

export interface PlatformShellFrameProps {
  userName: string;
  roleLabel: string | null;
  avatarUrl: string | null;
  locale: AppLocale;
  tenantId: string | null;
  tenantName: string | null;
  availableTenants: AvailableTenant[];
  helpSupport?: HelpSupportConfig;
  /** yyyy-mm-dd in Bangkok time. */
  today: string;
  /** Overrides the route for the active menu item; used by the comparison route only. */
  activeHref?: string;
  /** Apps this tenant may open; null or omitted means every App. Narrows the "ล่าสุด" group. */
  allowedAppIds?: readonly string[] | null;
  /** Overrides the status bar. Real routes leave it out: auto refresh off, time the page was opened. */
  status?: ShellStatus;
  children: ReactNode;
}

// What the Figma frame shows; only used when `activeHref` marks the comparison route.
const FRAME_ASSET_ID = APPS.some((app) => app.id === "asset-workspace") ? "asset-workspace" : "asset-intelligence";
const FRAME_RECENT_IDS = ["media-workspace", FRAME_ASSET_ID, "people"];
const FRAME_STATUS: ShellStatus = { autoRefresh: true, updatedAt: "08:00:12", isSample: true };

/** The platform shell (Figma "Platform Home"): only the content zone scrolls. */
export function PlatformShellFrame({
  tenantId,
  tenantName,
  availableTenants,
  activeHref,
  allowedAppIds = null,
  status,
  children,
  ...header
}: PlatformShellFrameProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const recents = useRecentWorkspaces();
  const isComparison = activeHref !== undefined;
  const location = activeHref ?? pathname;
  const sidebar = {
    // The Figma frame has no organisation row, so the comparison route leaves it out.
    tenant: isComparison ? null : { tenantId, tenantName, tenants: availableTenants },
    activeItem: resolveShellNavItem(location),
    recentWorkspaces: isComparison
      ? resolveRecentWorkspaces(FRAME_RECENT_IDS, allowedAppIds)
      : resolveRecentWorkspaces(recents.map((recent) => recent.id), allowedAppIds),
  };

  return (
    <div className="platform-shell flex h-full bg-background">
      <MobileNavigation
        drawerClassName="platform-shell"
        renderSidebar={(isMobile) => (
          <PlatformShellSidebar
            {...sidebar}
            collapsed={!isMobile && collapsed}
            onToggleCollapsed={isMobile ? undefined : () => setCollapsed((value) => !value)}
          />
        )}
      >
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <PlatformShellHeader
            {...header}
            title={resolveShellTitle(location)}
            showSampleUnreadDot={isComparison}
          />
          {/* The 8px scrollbar, 4px from the edge, sits inside the 24px side padding and stays
              reserved, so content does not shift when a page starts to scroll. */}
          <main
            data-shell="content"
            className="platform-shell-scroll mr-1 min-h-0 min-w-0 flex-1 overflow-y-auto pb-5 pl-4 pr-1 pt-5 md:pl-6 md:pr-3"
          >
            {children}
          </main>
          <PlatformShellStatusBar status={status ?? (isComparison ? FRAME_STATUS : undefined)} />
        </div>
      </MobileNavigation>
    </div>
  );
}
