// Asset Workspace's sidebar nav — one nav for the whole App, filtered by role
// (docs/adr/0097). Unlike Asset Intelligence (one nav per persona URL
// segment), the role picks the items, not the URL. Which items each role sees
// lives in ./asset-workspace-roles.ts; this file adds the Thai names and icons
// of the approved Figma menu "Sidebar/Menu/Asset Workspace". That menu has no
// employee items, so those keep their own names and icons.
import type { ReactNode } from "react";
import {
  ChartColumn,
  LayoutDashboard,
  MapPin,
  Package,
  Settings2,
  ShieldCheck,
  Tag,
  UserCheck,
  Warehouse,
} from "lucide-react";
import { CheckSquareIcon, ClipboardIcon, HomeIcon, ScanIcon } from "@/components/ui/icons";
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
  Assignments: { label: "การมอบหมาย", icon: <UserCheck className={iconClass} /> },
  Inventory: { label: "ตรวจนับ", icon: <Warehouse className={iconClass} /> },
  Categories: { label: "หมวดหมู่", icon: <Tag className={iconClass} /> },
  Locations: { label: "สถานที่", icon: <MapPin className={iconClass} /> },
  "Lifecycle & Warranty": { label: "วงจรชีวิตและประกัน", icon: <ShieldCheck className={iconClass} /> },
  Reports: { label: "รายงาน", icon: <ChartColumn className={iconClass} /> },
  Settings: { label: "การตั้งค่า", icon: <Settings2 className={iconClass} /> },
};

const STANDALONE_ICONS: Record<string, ReactNode> = {
  "My Assets": <ClipboardIcon className="h-4 w-4" />,
  "My Tasks": <CheckSquareIcon className="h-4 w-4" />,
  "Scan Asset": <ScanIcon className="h-4 w-4" />,
};

const overviewItem = {
  label: "ภาพรวม",
  href: "/asset-workspace",
  icon: <LayoutDashboard className="h-4 w-4 shrink-0" />,
};

// Employees' pinned item: Home is their overview, like Overview for admins (persona map §3).
const homeItem = {
  label: "Home",
  href: "/asset-workspace/home",
  icon: <HomeIcon className="h-4 w-4 shrink-0" />,
};

export function filterAssetWorkspaceNav(role: AssetWorkspaceRole): NavConfig {
  const standaloneLinks = standaloneLinksForRole(role);
  return {
    overviewItem: role === "employee" ? homeItem : overviewItem,
    sections: sectionsForRole(role).map((section) => ({
      label: SECTION_LABELS[section.label],
      items: section.items.map((item) => ({ ...item, ...MENU_ITEMS[item.label] })),
    })),
    standaloneLinks,
    standaloneIcons: standaloneLinks.map((item) => STANDALONE_ICONS[item.label]),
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
