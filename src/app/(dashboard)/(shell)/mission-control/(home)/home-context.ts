import { APPS, resolveActiveApp } from "@/config/apps";
import { resolveRole, resolveShellVariant, type ShellVariant } from "@/config/rbac";
import { canOpenApp, resolveAllowedAppIds } from "@/config/tenant-access";
import type { SessionResult } from "@/features/auth/services/get-session";
import type { HomeContext } from "@/features/platform-home";

const PERSONA: Record<ShellVariant, HomeContext["persona"]> = {
  ceo: "executive",
  manager: "manager",
  employee: "employee",
};

/** What the home needs from the session, shared by the page and its loading state. */
export function homeContext(session: SessionResult, now: Date): HomeContext {
  const allowed = resolveAllowedAppIds(session);
  const basePath = (...ids: string[]) =>
    ids.map((id) => APPS.find((app) => app.id === id && canOpenApp(allowed, id))?.basePath).find(Boolean) ?? null;

  return {
    persona: PERSONA[resolveShellVariant(resolveRole(session))],
    // getSession() falls back to "Account" when Core sends no name; that is not a name to greet.
    userName: session === "forbidden" || session.userName === "Account" ? null : session.userName,
    tenantName: session === "forbidden" ? null : session.tenantName,
    now,
    apps: {
      people: basePath("people"),
      asset: basePath("asset-intelligence", "asset-workspace"),
      media: basePath("media-workspace"),
    },
    canOpen: (href) => {
      const app = resolveActiveApp(href);
      return app === null || canOpenApp(allowed, app.id);
    },
  };
}
