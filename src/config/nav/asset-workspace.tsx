// Asset Workspace's sidebar nav — one nav for the whole App, filtered by role
// (docs/adr/0097). Unlike Asset Intelligence (one nav per persona URL
// segment), the role picks the items, not the URL. Which items each role sees
// lives in ./asset-workspace-roles.ts; this file adds the Thai names and icons
// of the approved Figma menu "Sidebar/Menu/Asset Workspace", and for employees
// those of the approved My Assets screens (Flow 2.1).
import type { ReactNode } from "react";
import {
  ChartColumn,
  LayoutDashboard,
  MapPin,
  Package,
  QrCode,
  Settings2,
  ShieldCheck,
  Tag,
  Warehouse,
} from "lucide-react";
import { sectionsForRole, standaloneLinksForRole, type AssetWorkspaceRole } from "./asset-workspace-roles";
import type { NavConfig } from "./types";

const iconClass = "h-full w-full";

const SECTION_LABELS: Record<string, string> = {
  "Asset Management": "การจัดการทรัพย์สิน",
  "Asset Structure": "โครงสร้างทรัพย์สิน",
  Management: "การบริหาร",
};

const MENU_ITEMS: Record<string, { label: string; icon: ReactNode }> = {
  Assets: { label: "ทรัพย์สิน", icon: <Package className={iconClass} /> },
  Inventory: { label: "ตรวจนับ", icon: <Warehouse className={iconClass} /> },
  Categories: { label: "หมวดหมู่", icon: <Tag className={iconClass} /> },
  Locations: { label: "สถานที่", icon: <MapPin className={iconClass} /> },
  "Lifecycle & Warranty": { label: "วงจรชีวิตและประกัน", icon: <ShieldCheck className={iconClass} /> },
  Reports: { label: "รายงาน", icon: <ChartColumn className={iconClass} /> },
  Settings: { label: "การตั้งค่า", icon: <Settings2 className={iconClass} /> },
};

const EMPLOYEE_ITEMS: Record<string, { label: string; icon: ReactNode }> = {
  "My Assets": { label: "ทรัพย์สินของฉัน", icon: <Package className={iconClass} /> },
  "My Tasks": { label: "งานของฉัน", icon: <Warehouse className={iconClass} /> },
  "Scan Asset": { label: "สแกนทรัพย์สิน", icon: <QrCode className={iconClass} /> },
};

const overviewItem = {
  label: "ภาพรวม",
  href: "/asset-workspace",
  icon: <LayoutDashboard className="h-4 w-4 shrink-0" />,
};

// Employees' pinned item: Home is their overview, like Overview for admins (persona map §3).
const homeItem = {
  label: "หน้าแรก",
  href: "/asset-workspace/home",
  icon: <LayoutDashboard className="h-4 w-4 shrink-0" />,
};

export function filterAssetWorkspaceNav(role: AssetWorkspaceRole): NavConfig {
  const standaloneLinks = standaloneLinksForRole(role);
  return {
    overviewItem: role === "employee" ? homeItem : overviewItem,
    sections: sectionsForRole(role).map((section) => ({
      label: SECTION_LABELS[section.label],
      items: section.items.map((item) => ({ ...item, ...MENU_ITEMS[item.label] })),
    })),
    standaloneLinks: standaloneLinks.map((item) => ({ ...item, label: EMPLOYEE_ITEMS[item.label].label })),
    standaloneIcons: standaloneLinks.map((item) => EMPLOYEE_ITEMS[item.label].icon),
  };
}

/** The header title: the name of the menu item the route belongs to. */
export function resolveAssetWorkspaceTitle(role: AssetWorkspaceRole, pathname: string): string {
  const nav = filterAssetWorkspaceNav(role);
  if (pathname === nav.overviewItem.href) return nav.overviewItem.label;
  const items = [...nav.sections.flatMap((section) => section.items), ...nav.standaloneLinks];
  const current = items.find((item) => item.href && (pathname === item.href || pathname.startsWith(`${item.href}/`)));
  return current?.label ?? "Asset Workspace";
}
