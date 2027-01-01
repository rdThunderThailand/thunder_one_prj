import Link from "next/link";
import type { ReactNode } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import type { NavConfig, NavItem } from "@/config/nav/types";

// Asset Workspace's own nav list, brand and collapse button (Sidebar.tsx picks them, like the Media
// Workspace ones), in the platform shell's look: same rows and type as PlatformShellSidebar, icons
// only (label as tooltip) when the sidebar is collapsed. Needs the `platform-shell` class above it.

export function AssetWorkspaceBrand({ collapsed }: { collapsed: boolean }) {
  if (collapsed) {
    // eslint-disable-next-line @next/next/no-img-element -- brand SVG, no optimization needed
    return <img src="/brand/thunderone-mark-t1-dark.svg" alt="ThunderOne" className="size-9 max-w-none" />;
  }
  return (
    <span className="relative block shrink-0">
      {/* eslint-disable-next-line @next/next/no-img-element -- brand SVG, no optimization needed */}
      <img
        src="/brand/thunderone-logo-horizontal-title-color.svg"
        alt="ThunderOne"
        className="h-[39.22px] w-[184.26px] max-w-none"
      />
      {/* The logo leaves this line free for the Workspace name, which Figma keeps as live text. */}
      <span className="absolute left-[67.3px] top-[24.2px] whitespace-nowrap text-[10px] font-bold uppercase leading-[14px] tracking-[0.08em] text-muted-foreground">
        Asset Workspace
      </span>
    </span>
  );
}

export function AssetWorkspaceCollapseButton({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const label = collapsed ? "ขยายเมนู" : "ย่อเมนู";
  const Icon = collapsed ? PanelLeftOpen : PanelLeftClose;
  return (
    <button
      type="button"
      onClick={onToggle}
      title={collapsed ? label : undefined}
      aria-label={label}
      aria-expanded={!collapsed}
      className={`figma-collapse flex h-10 w-full items-center gap-2 rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary ${
        collapsed ? "justify-center" : "px-3"
      }`}
    >
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      {!collapsed && label}
    </button>
  );
}

function isActivePath(pathname: string, href?: string) {
  if (!href) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLink({
  item,
  icon,
  pathname,
  collapsed,
  strong = false,
}: {
  item: NavItem;
  icon?: ReactNode;
  pathname: string;
  collapsed: boolean;
  strong?: boolean;
}) {
  // The pinned Overview/Home is the app's root: only its own page highlights it, not every sub-page.
  const active = strong ? pathname === item.href : isActivePath(pathname, item.href);
  const content = (
    <>
      <span
        aria-hidden="true"
        className={`flex h-4 w-4 shrink-0 items-center justify-center ${
          active ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
        }`}
      >
        {icon}
      </span>
      {!collapsed && <span className="min-w-0 flex-1 truncate">{item.label}</span>}
    </>
  );
  const className = `group flex h-8 w-full items-center gap-3 rounded-md outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary ${
    collapsed ? "justify-center" : "px-3"
  }`;

  if (!item.href) {
    return (
      <span
        className={`${className} figma-nav figma-snap-box-thai cursor-not-allowed text-sidebar-foreground`}
        aria-disabled="true"
        title={collapsed ? item.label : "Not built yet"}
      >
        {content}
      </span>
    );
  }

  return (
    <Link
      href={item.href}
      title={collapsed ? item.label : undefined}
      aria-label={collapsed ? item.label : undefined}
      aria-current={active ? "page" : undefined}
      className={`${className} ${
        active ? "figma-nav-active bg-accent text-link" : "figma-nav figma-snap-box-thai text-sidebar-foreground hover:bg-muted"
      }`}
    >
      {content}
    </Link>
  );
}

export function AssetWorkspaceNav({
  nav,
  pathname,
  collapsed,
}: {
  nav: NavConfig;
  pathname: string;
  collapsed: boolean;
}) {
  return (
    <nav
      className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-2 py-3"
      aria-label="เมนูหลัก"
    >
      <NavLink item={nav.overviewItem} icon={nav.overviewItem.icon} pathname={pathname} collapsed={collapsed} strong />

      {nav.sections.map((section) => (
        <section key={section.label} className="pt-3.5">
          {collapsed ? (
            <div className="flex h-[17px] items-center justify-center">
              <span className="h-px w-6 bg-border" />
            </div>
          ) : (
            <h2 className="figma-group-label flex h-5 items-center px-3 pb-1 text-muted-foreground">{section.label}</h2>
          )}
          <div className="mt-0.5 space-y-0.5">
            {section.items.map((item) => (
              <NavLink key={item.label} item={item} icon={item.icon} pathname={pathname} collapsed={collapsed} />
            ))}
          </div>
        </section>
      ))}

      {nav.standaloneLinks.length > 0 && (
        <div className="space-y-0.5 pt-0.5">
          {nav.standaloneLinks.map((item, index) => (
            <NavLink
              key={item.label}
              item={item}
              icon={nav.standaloneIcons[index]}
              pathname={pathname}
              collapsed={collapsed}
            />
          ))}
        </div>
      )}
    </nav>
  );
}
