"use client";

import { CircleQuestionMark } from "lucide-react";
import { CalendarQuickView } from "@/features/calendar-quick-view";
import type { AvailableTenant } from "@/features/auth/services/get-session";
import { HelpTrigger } from "@/features/help/components/HelpTrigger";
import type { HelpSupportConfig } from "@/features/help/support";
import type { AppLocale } from "@/lib/app-locale";
import { GlobalSearch } from "./GlobalSearch";
import { useLanguageChoice } from "./LanguageSwitch";
import { MobileNavigationTrigger } from "./MobileNavigation";
import { NotificationBell } from "./NotificationBell";
import { UserMenu } from "./UserMenu";

interface PlatformShellHeaderProps {
  title: string;
  userName: string;
  roleLabel: string | null;
  avatarUrl: string | null;
  locale: AppLocale;
  tenantId: string | null;
  tenantName: string | null;
  availableTenants: AvailableTenant[];
  helpSupport?: HelpSupportConfig;
  today: string;
  showSampleUnreadDot: boolean;
}

export function PlatformShellHeader({
  title,
  userName,
  roleLabel,
  avatarUrl,
  locale,
  tenantId,
  tenantName,
  availableTenants,
  helpSupport,
  today,
  showSampleUnreadDot,
}: PlatformShellHeaderProps) {
  // Lives here, not in the menu, so <html lang> is set even when the menu is never opened.
  const language = useLanguageChoice(locale);

  return (
    <header
      data-shell="header"
      className="z-sticky flex h-17 shrink-0 items-center gap-2 border-b border-border bg-background px-4 pt-px md:pl-6 md:pr-[25px] xl:grid xl:grid-cols-[auto_minmax(0,1fr)_auto] xl:gap-4"
    >
      <MobileNavigationTrigger />
      <p
        data-shell="title"
        className="figma-page-title min-w-0 flex-1 truncate text-foreground xl:flex-none"
      >
        {title}
      </p>

      <GlobalSearch variant="shell" />

      <div className="flex shrink-0 items-center gap-1 md:gap-2">
        <div className="hidden md:block">
          <CalendarQuickView today={today} />
        </div>
        <NotificationBell
          variant="shell"
          showSampleUnreadDot={showSampleUnreadDot}
        />
        <HelpTrigger
          className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
          support={helpSupport}
        >
          <CircleQuestionMark
            aria-hidden="true"
            strokeWidth={2}
            className="size-4"
          />
        </HelpTrigger>
        <div className="flex items-center md:border-l md:border-border md:pl-3">
          <UserMenu
            userName={userName}
            roleLabel={roleLabel}
            avatarUrl={avatarUrl}
            variant="shell"
            language={language}
            tenant={{ tenantId, tenantName, tenants: availableTenants }}
          />
        </div>
      </div>
    </header>
  );
}
