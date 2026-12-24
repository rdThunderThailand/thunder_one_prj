"use client";

import { useId, useState, type FocusEvent, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { PanelLeftClose, PanelLeftOpen, type LucideIcon } from "lucide-react";
import { shellNavItems, type ShellNavItem, type ShellWorkspaceLink } from "@/config/nav/shell";
import type { AvailableTenant } from "@/features/auth/services/get-session";
import { cn } from "@/lib/utils";
import { TenantSwitcher } from "./TenantSwitcher";

const NOT_AVAILABLE = "ยังไม่เปิดใช้งาน";

// Drawn in a portal: the menu scrolls and the mobile drawer is transformed, both would clip it.
function MenuTooltip({ label, children }: { label: string | null; children: (tooltipId: string | undefined) => ReactNode }) {
  const id = useId();
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const isShown = label !== null && position !== null;

  function show(event: MouseEvent<HTMLDivElement> | FocusEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    setPosition({ top: box.top + box.height / 2, left: box.right + 14 });
  }

  return (
    <div
      onMouseEnter={show}
      onMouseLeave={() => setPosition(null)}
      onFocus={(event) => event.target.matches(":focus-visible") && show(event)}
      onBlur={() => setPosition(null)}
      onKeyDown={(event) => event.key === "Escape" && setPosition(null)}
    >
      {children(isShown ? id : undefined)}
      {isShown &&
        createPortal(
          <div className="platform-shell">
            <span
              id={id}
              role="tooltip"
              style={position}
              className="figma-search pointer-events-none fixed z-tooltip -translate-y-1/2 whitespace-nowrap rounded-md bg-foreground px-3 py-1.5 text-background shadow-float"
            >
              {label}
            </span>
          </div>,
          document.body,
        )}
    </div>
  );
}

const ROW = "flex h-8 w-full items-center gap-3 rounded-md px-3 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary";

function RowIcon({ icon: Icon, active = false }: { icon: LucideIcon; active?: boolean }) {
  return (
    <Icon
      aria-hidden="true"
      strokeWidth={2}
      className={cn("size-4 shrink-0", active ? "text-primary" : "text-muted-foreground group-hover:text-foreground")}
    />
  );
}

function PlatformItem({ item, active, collapsed }: { item: ShellNavItem; active: boolean; collapsed: boolean }) {
  if (!item.href) {
    return (
      <MenuTooltip label={collapsed ? `${item.label} · ${NOT_AVAILABLE}` : NOT_AVAILABLE}>
        {(tooltipId) => (
          <span
            role="link"
            aria-disabled="true"
            aria-label={`${item.label} (${NOT_AVAILABLE})`}
            aria-describedby={tooltipId}
            tabIndex={0}
            className={cn(ROW, "figma-nav figma-snap-box-thai cursor-not-allowed text-sidebar-foreground", collapsed && "justify-center px-0")}
          >
            <RowIcon icon={item.icon} />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </span>
        )}
      </MenuTooltip>
    );
  }

  return (
    <MenuTooltip label={collapsed ? item.label : null}>
      {(tooltipId) => (
        <Link
          href={item.href!}
          aria-label={collapsed ? item.label : undefined}
          aria-current={active ? "page" : undefined}
          aria-describedby={tooltipId}
          className={cn(
            ROW,
            "group",
            active ? "figma-nav-active bg-accent text-link" : "figma-nav figma-snap-box-thai text-sidebar-foreground hover:bg-muted",
            collapsed && "justify-center px-0",
          )}
        >
          <RowIcon
            icon={item.icon}
            active={active}
          />
          {!collapsed && <span className="truncate">{item.label}</span>}
        </Link>
      )}
    </MenuTooltip>
  );
}

function RecentItem({ workspace, collapsed }: { workspace: ShellWorkspaceLink; collapsed: boolean }) {
  return (
    <MenuTooltip label={collapsed ? workspace.label : null}>
      {(tooltipId) => (
        <Link
          href={workspace.href}
          aria-label={collapsed ? workspace.label : undefined}
          aria-describedby={tooltipId}
          className={cn(ROW, "group figma-nav-latin figma-snap-box text-sidebar-foreground hover:bg-muted", collapsed && "justify-center px-0")}
        >
          <RowIcon icon={workspace.icon} />
          {!collapsed && <span className="truncate">{workspace.label}</span>}
        </Link>
      )}
    </MenuTooltip>
  );
}

interface PlatformShellSidebarProps {
  activeItem: ShellNavItem | null;
  recentWorkspaces: ShellWorkspaceLink[];
  /** null hides the organisation row above the collapse button. */
  tenant: { tenantId: string | null; tenantName: string | null; tenants: AvailableTenant[] } | null;
  collapsed: boolean;
  /** Omitted in the mobile drawer, which has no collapsed form. */
  onToggleCollapsed?: () => void;
}

export function PlatformShellSidebar({ activeItem, recentWorkspaces, tenant, collapsed, onToggleCollapsed }: PlatformShellSidebarProps) {
  const toggleLabel = collapsed ? "ขยายเมนู" : "ย่อเมนู";
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <aside
      data-shell="sidebar"
      className={cn(
        "flex h-full shrink-0 flex-col border-r border-border bg-card transition-[width] duration-150 motion-reduce:transition-none",
        collapsed ? "w-17" : "w-56",
      )}
    >
      <Link
        href="/"
        data-shell="brand"
        className={cn("flex h-17 shrink-0 items-center border-b border-border", collapsed ? "justify-center" : "pl-[18px]")}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- brand SVG, no optimization needed */}
        <img
          src={collapsed ? "/brand/thunderone-mark-t1-dark.svg" : "/brand/thunderone-logo-horizontal-color.svg"}
          alt="ThunderOne"
          className={collapsed ? "size-9 max-w-none" : "h-12 w-[172px] max-w-none"}
        />
      </Link>

      <nav
        aria-label="เมนูหลัก"
        className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-2 py-3"
      >
        <ul className="flex flex-col gap-0.5">
          {shellNavItems.map((item) => (
            <li key={item.label}>
              <PlatformItem
                item={item}
                active={item === activeItem}
                collapsed={collapsed}
              />
            </li>
          ))}
        </ul>

        {recentWorkspaces.length > 0 && (
          <div className="pt-3.5">
            {collapsed ? (
              <div className="flex h-[17px] items-center justify-center">
                <span className="h-px w-6 bg-border" />
              </div>
            ) : (
              <h2 className="figma-group-label flex h-5 items-center px-3 pb-1 text-muted-foreground">ล่าสุด</h2>
            )}
            <ul
              aria-label="ล่าสุด"
              className="mt-0.5 flex flex-col gap-0.5"
            >
              {recentWorkspaces.map((workspace) => (
                <li key={workspace.id}>
                  <RecentItem
                    workspace={workspace}
                    collapsed={collapsed}
                  />
                </li>
              ))}
            </ul>
          </div>
        )}
      </nav>

      {(tenant || onToggleCollapsed) && (
        <div className="flex shrink-0 flex-col gap-2 border-t border-border p-2">
          {tenant && (
            <TenantSwitcher
              {...tenant}
              collapsed={collapsed}
              variant="shell"
            />
          )}
          {onToggleCollapsed && (
            <MenuTooltip label={collapsed ? toggleLabel : null}>
              {(tooltipId) => (
                <button
                  type="button"
                  data-shell="collapse"
                  onClick={onToggleCollapsed}
                  aria-label={toggleLabel}
                  aria-expanded={!collapsed}
                  aria-describedby={tooltipId}
                  className={cn(
                    "figma-collapse flex h-10 w-full items-center gap-2 rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary",
                    collapsed ? "justify-center" : "px-3",
                  )}
                >
                  <ToggleIcon
                    aria-hidden="true"
                    strokeWidth={2}
                    className="size-4 shrink-0"
                  />
                  {!collapsed && toggleLabel}
                </button>
              )}
            </MenuTooltip>
          )}
        </div>
      )}
    </aside>
  );
}
