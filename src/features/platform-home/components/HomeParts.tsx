import Link from "next/link";
import {
  Activity,
  Bell,
  CalendarDays,
  ChevronRight,
  CircleCheck,
  Clock,
  Inbox,
  Package,
  TriangleAlert,
  Tv,
  UserCheck,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import type { HomeIcon, SectionHeading } from "../home-model";
import { RetryButton } from "./RetryButton";

export const ICONS: Record<HomeIcon, LucideIcon> = {
  activity: Activity,
  bell: Bell,
  calendar: CalendarDays,
  check: CircleCheck,
  clock: Clock,
  inbox: Inbox,
  package: Package,
  tv: Tv,
  "user-check": UserCheck,
  users: Users,
  wrench: Wrench,
};

export const CARD = "rounded-xl border border-border bg-card";

/**
 * Wraps at spaces only, as the frames do; browsers also break Thai between words. Each run is an
 * inline block, so one that is wider than the column still wraps inside itself.
 */
export function ThaiText({ text }: { text: string }) {
  return text.split(/(\s+)|(?<=\/)(?=\D)/).map((run, i) =>
    run?.trim() ? (
      <span key={i} className="inline-block max-w-full">
        {run}
      </span>
    ) : (
      run
    )
  );
}

export function SectionHeader({ heading, count }: { heading: SectionHeading; count?: number | null }) {
  const { title, link } = heading;
  const content = (
    <>
      {link.label}
      <ChevronRight aria-hidden size={12} strokeWidth={2} className={link.href === null ? undefined : "text-primary"} />
    </>
  );

  return (
    <div className="flex h-5 items-center gap-[12.5px] whitespace-nowrap">
      <h2 className="figma-section text-foreground">
        {title}
        {count != null && ` (${count})`}
      </h2>
      {link.href === null ? (
        <span
          role="link"
          aria-disabled
          title="ยังไม่พร้อมใช้งาน"
          className="figma-link flex cursor-not-allowed items-center gap-1 text-muted-foreground opacity-60"
        >
          {content}
        </span>
      ) : (
        <Link href={link.href} className="figma-link flex items-center gap-1 text-link hover:underline">
          {content}
        </Link>
      )}
    </div>
  );
}

/** The centred message of an empty or failed zone; a failed one can be retried. */
export function StateMessage({
  title,
  detail,
  icon: Icon = TriangleAlert,
  retry = false,
}: {
  title: string;
  detail: string;
  icon?: LucideIcon;
  retry?: boolean;
}) {
  return (
    <div role={retry ? "alert" : "status"} className="flex flex-col items-center py-4 text-center">
      <span
        className={`mb-3 flex size-10 items-center justify-center rounded-full bg-muted ${retry ? "text-foreground" : "text-muted-foreground"}`}
      >
        <Icon aria-hidden size={16} strokeWidth={2} />
      </span>
      <p className="figma-label text-[14px]! leading-5! text-foreground">{title}</p>
      <p className="figma-search figma-snap mt-1 text-muted-foreground">{detail}</p>
      {retry && (
        <div className="mt-4 h-8">
          <RetryButton />
        </div>
      )}
    </div>
  );
}

function Bar({ className }: { className: string }) {
  return <span className={`block animate-pulse rounded-md bg-accent motion-reduce:animate-none ${className}`} />;
}

/** Skeleton card for the main column. */
export function LoadingCard({ label }: { label: string }) {
  return (
    <div role="status" className={`${CARD} p-4 shadow-panel`}>
      <p className="figma-section text-muted-foreground">{label}</p>
      <div aria-hidden className="mt-3 flex flex-col gap-2">
        {[0, 1, 2, 3].map((row) => (
          <Bar key={row} className="h-3 w-[calc(100%-48px)]" />
        ))}
      </div>
    </div>
  );
}

/** Skeleton rows for the side column. */
export function LoadingRows() {
  return (
    <div role="status" aria-label="กำลังโหลด" className="flex flex-col gap-2">
      {[0, 1, 2, 3].map((row) => (
        <div key={row} aria-hidden className="flex items-center gap-3 rounded-md border-b border-hairline p-3">
          <span className="h-9 w-12 shrink-0 animate-pulse rounded-md bg-accent motion-reduce:animate-none" />
          <span className="flex flex-1 flex-col gap-2">
            <Bar className="h-3 w-full" />
            <Bar className="h-2.5 w-3/4" />
          </span>
        </div>
      ))}
    </div>
  );
}

export function Card({ children, className = "p-5" }: { children: ReactNode; className?: string }) {
  return <section className={`${CARD} ${className}`}>{children}</section>;
}
