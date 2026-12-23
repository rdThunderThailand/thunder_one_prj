"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { CheckIcon, ChevronDownIcon, GlobeIcon, LockIcon, LogoutIcon, SettingsIcon, UserIcon } from "@/components/ui/icons";
import type { AvailableTenant } from "@/features/auth/services/get-session";
import { APP_LOCALES } from "@/lib/app-locale";
import { LANGUAGE_NAME, type LanguageChoice } from "./LanguageSwitch";
import { TenantSwitcher } from "./TenantSwitcher";

interface UserMenuProps {
  userName: string;
  roleLabel?: string | null;
  /** Profile picture URL (Session.avatarUrl); initials when null. */
  avatarUrl?: string | null;
  /** Media Workspace's Topbar (docs/adr/0075 §4) uses the smaller, token-colored
   *  treatment from the Lovable reference instead of the shell's default sizing. */
  variant?: "default" | "compact" | "shell";
  /** Platform shell only: its header has no language switch, so the choice lives in this menu. */
  language?: LanguageChoice;
  /** Platform shell only: its sidebar has no organisation row. Shown with more than one tenant. */
  tenant?: { tenantId: string | null; tenantName: string | null; tenants: AvailableTenant[] };
}

export function UserMenu({ userName, roleLabel, avatarUrl = null, variant = "default", language, tenant }: UserMenuProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const compact = variant === "compact";
  const shell = variant === "shell";

  async function handleLogout() {
    setIsSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      // The cookie is gone either way; proxy.ts sends unauthenticated traffic to
      // /login, and replace() keeps the dashboard out of the back-button history.
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <div className="relative" onKeyDown={(event) => {
      // React also bubbles keys from the organisation dialog, which is portalled out of this element.
      if (event.key === "Escape" && event.currentTarget.contains(event.target as Node)) setIsOpen(false);
    }}>
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-label={`Account: ${userName}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className={
          shell
            ? "flex items-center gap-2 rounded-lg hover:bg-muted"
            : compact
            ? "flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-accent"
            : "flex items-center gap-3 rounded-lg px-1.5 py-1 hover:bg-t1-gray-50"
        }
      >
        {/* 2026-09-19: 44px -> 32px, matching the design reference's own
            avatar size exactly (measured 32x32). */}
        <Avatar name={userName} src={avatarUrl} size={32} className={shell ? "bg-foreground! text-background!" : "shadow-sm"} />
        {/* 2026-09-19: matched to the design reference's user-block
            typography direction (bold name, small light role label) — was
            text-base (16px) and a bespoke 12.8px, both noticeably larger
            than the reference's own (very compact) 10px/8px. */}
        <span className={shell ? "-mt-px hidden text-left leading-tight lg:block" : "hidden text-left leading-tight lg:block"}>
          <span className={shell ? "figma-user-name block max-w-36 truncate text-foreground" : compact ? "block max-w-36 truncate text-xs font-semibold text-foreground" : "block text-2xs font-bold text-foreground"}>
            {userName}
          </span>
          {roleLabel && (
            <span className={shell ? "figma-user-role block max-w-36 truncate text-muted-foreground" : compact ? "block text-2xs text-muted-foreground" : "block text-3xs text-muted-foreground"}>{roleLabel}</span>
          )}
        </span>
        {!shell && (
          <ChevronDownIcon className={compact ? "hidden h-3.5 w-3.5 text-muted-foreground lg:block" : "hidden h-4 w-4 text-muted-foreground lg:block"} />
        )}
      </button>

      {isOpen && (
        <>
          {/* Closes the menu on any outside click without a document listener. */}
          <button
            type="button"
            aria-hidden="true"
            tabIndex={-1}
            className="fixed inset-0 z-10 cursor-default"
            onClick={() => setIsOpen(false)}
          />
          <div
            role="menu"
            className="absolute right-0 z-20 mt-1 w-56 rounded-lg border border-border bg-card py-1 shadow-lg"
          >
            <Link
              href="/profile"
              role="menuitem"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 text-sm text-foreground hover:bg-t1-gray-50"
            >
              <UserIcon className="h-4 w-4 text-t1-gray-400" />
              โปรไฟล์ของฉัน
            </Link>
            <Link
              href="/account-security"
              role="menuitem"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 text-sm text-foreground hover:bg-t1-gray-50"
            >
              <LockIcon className="h-4 w-4 text-t1-gray-400" />
              บัญชีและความปลอดภัย
            </Link>
            {/* Deep-links into Profile's own "รูปแบบการแสดงผล" card — Core has
                no separate app-settings endpoint to back a standalone page. */}
            <Link
              href="/profile"
              role="menuitem"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 text-sm text-foreground hover:bg-t1-gray-50"
            >
              <SettingsIcon className="h-4 w-4 text-t1-gray-400" />
              การตั้งค่าส่วนบุคคล
            </Link>
            {tenant && tenant.tenants.length > 1 && (
              <>
                <div className="my-1 border-t border-border" />
                <TenantSwitcher
                  {...tenant}
                  collapsed={false}
                  variant="menu"
                />
              </>
            )}
            {language && (
              <div
                role="group"
                aria-label="ภาษา"
                className="mt-1 border-t border-border pt-1"
              >
                {APP_LOCALES.map((locale) => (
                  <button
                    key={locale}
                    type="button"
                    role="menuitemradio"
                    aria-checked={locale === language.locale}
                    lang={locale}
                    onClick={() => language.choose(locale)}
                    className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-foreground hover:bg-t1-gray-50"
                  >
                    <GlobeIcon className="h-4 w-4 text-t1-gray-400" />
                    <span className="flex-1">{LANGUAGE_NAME[locale]}</span>
                    {locale === language.locale && <CheckIcon className="h-4 w-4 text-primary" />}
                  </button>
                ))}
              </div>
            )}
            <div className="my-1 border-t border-border" />
            <button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              disabled={isSigningOut}
              className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-t1-red-700 hover:bg-error-muted disabled:opacity-60"
            >
              <LogoutIcon className="h-4 w-4" />
              {isSigningOut ? "กำลังออกจากระบบ..." : "ออกจากระบบ"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
