// Thunder One's shell-level nav — rendered by PlatformShellFrame when the active route belongs to
// no App (config/apps.tsx's resolveActiveApp returns null) — docs/adr/0033-thunder-one-shell-
// launcher-not-dropdown.md. Order, names and icons follow the Figma "Platform Home" main menu.
// Intelligence and Governance keep their routes but stay out of the menu (2026-09-16).
import {
  Activity,
  CircleCheck,
  FileText,
  Grid2x2,
  Headset,
  LayoutDashboard,
  Smile,
  Tv,
  Users,
  Warehouse,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { APPS, resolveActiveApp, type AppConfig } from "@/config/apps";

export interface ShellNavItem {
  label: string;
  sublabel: string;
  /** Omitted while the page does not exist yet: the item shows, but cannot be opened. */
  href?: string;
  icon: LucideIcon;
}

export const shellNavItems: ShellNavItem[] = [
  {
    label: "หน้าแรก",
    sublabel: "ภาพรวม",
    href: "/mission-control",
    icon: LayoutDashboard,
  },
  {
    label: "งานของฉัน",
    sublabel: "งานและการอนุมัติ",
    href: "/my-work",
    icon: FileText,
  },
  {
    label: "ทีมของฉัน",
    sublabel: "My Team",
    icon: Users,
  },
  {
    label: "ระบบการทำงาน",
    sublabel: "Business Flows",
    icon: Activity,
  },
  {
    label: "ห้องทำงาน",
    sublabel: "เข้าถึงทุกระบบของคุณ",
    href: "/work-space",
    icon: Grid2x2,
  },
  {
    label: "ที่ทำงาน",
    sublabel: "My Office",
    icon: Warehouse,
  },
];

/** Shell pages without a menu item still need a title in the header. */
const UNLISTED_PAGE_TITLES: Record<string, string> = {
  "/intelligence": "Intelligence",
  "/governance": "Governance",
};

const SETTINGS_ROUTE_PREFIXES = ["/profile", "/account-security"];

function isUnder(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/** /profile and /account-security: they have their own narrow sidebar (config/nav/settings.tsx). */
export function isSettingsRoute(pathname: string): boolean {
  return SETTINGS_ROUTE_PREFIXES.some((prefix) => isUnder(pathname, prefix));
}

/** Routes drawn in the platform shell: no App owns them and they are not account settings. */
export function isPlatformShellRoute(pathname: string): boolean {
  return resolveActiveApp(pathname) === null && !isSettingsRoute(pathname);
}

export function resolveShellNavItem(pathname: string): ShellNavItem | null {
  return shellNavItems.find((item) => item.href !== undefined && isUnder(pathname, item.href)) ?? null;
}

export function resolveShellTitle(pathname: string): string {
  const unlisted = Object.keys(UNLISTED_PAGE_TITLES).find((prefix) => isUnder(pathname, prefix));
  return resolveShellNavItem(pathname)?.label ?? (unlisted ? UNLISTED_PAGE_TITLES[unlisted] : "ThunderOne");
}

export interface ShellWorkspaceLink {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
}

const WORKSPACE_ICONS: Record<string, LucideIcon> = {
  "media-workspace": Tv,
  "asset-intelligence": Wrench,
  "asset-workspace": Wrench,
  people: Users,
  "thunder-care": Headset,
  "customer-workspace": Smile,
  "lead-approval": CircleCheck,
};

function workspaceLabel(app: AppConfig): string {
  // The tagline is the Workspace name, unless it is a slogan (ThunderCare) or two Apps share it
  // (Asset Intelligence beside the Asset Workspace MVP).
  const isUnique = APPS.filter((other) => other.tagline === app.tagline).length === 1;
  return isUnique && app.tagline.endsWith("Workspace") ? app.tagline : app.label;
}

const MAX_RECENT = 3;

/** The "ล่าสุด" group: known Apps this tenant may open, most recent first. `allowed` null = every App. */
export function resolveRecentWorkspaces(ids: string[], allowed: readonly string[] | null): ShellWorkspaceLink[] {
  return ids
    .filter((id) => allowed === null || allowed.includes(id))
    .flatMap((id) => APPS.find((app) => app.id === id) ?? [])
    .slice(0, MAX_RECENT)
    .map((app) => ({
      id: app.id,
      label: workspaceLabel(app),
      href: app.basePath,
      icon: WORKSPACE_ICONS[app.id] ?? Grid2x2,
    }));
}
