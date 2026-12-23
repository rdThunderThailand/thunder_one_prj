import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DashboardFrame } from "@/components/layout/DashboardFrame";
import { ShortcutPlatformProvider } from "@/components/layout/ShortcutPlatform";
import { resolveRoleLabel, resolveRole } from "@/config/rbac";
import { resolveAssetWorkspaceRole } from "@/config/asset-workspace-access";
import { env } from "@/config/env";
import { resolveAllowedAppIds } from "@/config/tenant-access";
import { canSwitchTenant, getSession } from "@/features/auth/services/get-session";
import { headers } from "next/headers";
import { getAppLocale } from "@/lib/app-locale.server";
import { platformFromHeaders } from "@/lib/keyboard-shortcut";

// Everything behind login is private tenant data — never index it, even if
// a crawler somehow gets a session (robots.ts also disallows crawling).
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

// Route-group layout for the authenticated dashboard shell. Gates the whole
// shell on tenant access so a member of no served tenant never reaches a page
// that would only fail request by request. /no-access deliberately lives
// outside this group — inside it, the redirect below would loop.
export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSession();
  if (session === "forbidden") {
    redirect("/no-access");
  }
  const { userName, avatarUrl, tenantId, tenantName, availableTenants, jobTitle } = session;
  // 2026-09-16 — the Topbar shows the person's real job title (Personnel's
  // own `job_title` field) when their membership has one, not the RBAC
  // access-tier label; falls back to the tier label (e.g. "Company
  // Administrator") only for members with no job_title set.
  const roleLabel = jobTitle ?? resolveRoleLabel(resolveRole(session));
  // "none" shows the admin nav; the Asset Workspace route gate redirects them.
  const workspaceAccess = resolveAssetWorkspaceRole(resolveRole(session));
  const assetWorkspaceRole = workspaceAccess === "none" ? "asset_admin" : workspaceAccess;
  const locale = await getAppLocale(session.preferredLanguage);
  // ⌘ on Apple devices, Ctrl elsewhere, for every shortcut hint in the shell (lib/keyboard-shortcut).
  const shortcutPlatform = platformFromHeaders(await headers());
  const allowedAppIds = resolveAllowedAppIds(session);
  // en-CA writes dates as yyyy-mm-dd.
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());

  return (
    <ShortcutPlatformProvider platform={shortcutPlatform}>
      <DashboardFrame
        userName={userName}
        roleLabel={roleLabel}
        avatarUrl={avatarUrl}
        locale={locale}
        tenantId={tenantId}
        tenantName={tenantName}
        availableTenants={canSwitchTenant(session) ? availableTenants : []}
        assetWorkspaceRole={assetWorkspaceRole}
        allowedAppIds={allowedAppIds && [...allowedAppIds]}
        today={today}
        helpSupport={{
          contactUrl: env.helpSupportUrl || undefined,
          chatUrl: env.helpSupportChatUrl || undefined,
          email: env.helpSupportEmail || undefined,
          phone: env.helpSupportPhone || undefined,
          hours: env.helpSupportHours || undefined,
          statusUrl: env.helpStatusUrl || undefined,
        }}
      >
        {children}
      </DashboardFrame>
    </ShortcutPlatformProvider>
  );
}

