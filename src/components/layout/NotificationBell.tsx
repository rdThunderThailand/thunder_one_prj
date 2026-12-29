"use client";

import Link from "next/link";
import { Bell as LucideBell } from "lucide-react";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import {
  BellIcon as Bell,
  CheckCircleIcon as CheckCircle2,
  ClipboardIcon as ClipboardList,
  ClockIcon as Clock,
  ImageIcon,
  WarningTriangleIcon as TriangleAlert,
  BellIcon,
} from "@/components/ui/icons";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";

// The Topbar bell, fed by /api/notifications — "things that need you",
// i.e. My Work's real items (Core has no notifications system of its own)
// and asset return notices, which My Work does not have (`bellOnly`).
// Read state is per browser: ids the viewer has already seen live in
// localStorage, so the badge counts only items that are new since the last
// time the dropdown was opened. Refetches on open and on window focus, so a
// long-lived tab doesn't sit on a stale count.

type Kind = "approval" | "task" | "draft" | "waiting";

interface NotificationItem {
  id: string;
  kind: Kind;
  title: string;
  dateNote: string;
  href: string;
  /** Not in My Work, so the link to My Work does not count it. */
  bellOnly?: boolean;
}

type FeedState = { status: "loading" } | { status: "error" } | { status: "ready"; items: NotificationItem[] };

const SEEN_KEY = "thunderone-seen-notifications";
const SEEN_EVENT = "thunderone-seen-notifications-change";
const MAX_SEEN = 300;
const MAX_LISTED = 8;

const KIND_ICON: Record<Kind, { icon: typeof Bell; tone: string }> = {
  approval: { icon: CheckCircle2, tone: "bg-success-muted text-t1-green-700" },
  task: { icon: ClipboardList, tone: "bg-accent text-primary" },
  draft: { icon: ImageIcon, tone: "bg-info-muted text-t1-blue-700" },
  waiting: { icon: Clock, tone: "bg-in-progress-muted text-t1-purple-700" },
};

function readSeen(): string | null {
  try {
    return window.localStorage.getItem(SEEN_KEY);
  } catch {
    return null;
  }
}

function parseSeen(raw: string | null): Set<string> {
  try {
    const value = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(value) ? value.filter((id) => typeof id === "string") : []);
  } catch {
    return new Set();
  }
}

function markSeen(ids: string[]): void {
  try {
    const merged = [...new Set([...ids, ...parseSeen(readSeen())])].slice(0, MAX_SEEN);
    window.localStorage.setItem(SEEN_KEY, JSON.stringify(merged));
    window.dispatchEvent(new Event(SEEN_EVENT));
  } catch {
    // Storage unavailable — the badge just resets on reload.
  }
}

function subscribeSeen(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(SEEN_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(SEEN_EVENT, onChange);
  };
}

async function fetchFeed(): Promise<FeedState> {
  try {
    const res = await fetch("/api/notifications", { cache: "no-store" });
    if (!res.ok) return { status: "error" };
    const body = (await res.json()) as { items?: NotificationItem[]; available?: boolean };
    if (!body.available || !Array.isArray(body.items)) return { status: "error" };
    return { status: "ready", items: body.items };
  } catch {
    return { status: "error" };
  }
}

interface NotificationBellProps {
  variant: "default" | "media" | "shell";
  /** The comparison route has no session to load notifications with; it shows the frame's dot. */
  showSampleUnreadDot?: boolean;
}

export function NotificationBell({ variant, showSampleUnreadDot = false }: NotificationBellProps) {
  const [feed, setFeed] = useState<FeedState>({ status: "loading" });
  const [open, setOpen] = useState(false);
  // Ids that were unread at the moment the dropdown opened — still shown
  // with a "new" dot while it stays open, even though they're now marked seen.
  const [newWhileOpen, setNewWhileOpen] = useState<Set<string>>(new Set());
  const seen = parseSeen(useSyncExternalStore(subscribeSeen, readSeen, () => null));

  const refresh = useCallback(async () => {
    const next = await fetchFeed();
    setFeed((prev) => (next.status === "error" && prev.status === "ready" ? prev : next));
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchFeed().then((next) => {
      if (!cancelled) setFeed(next);
    });
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", onFocus);
    };
  }, [refresh]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const items = feed.status === "ready" ? feed.items : [];
  const unread = items.filter((item) => !seen.has(item.id));
  const inMyWork = items.filter((item) => !item.bellOnly).length;

  function toggle() {
    if (open) {
      setOpen(false);
      return;
    }
    setNewWhileOpen(new Set(unread.map((item) => item.id)));
    markSeen(items.map((item) => item.id));
    setOpen(true);
    void refresh();
  }

  const buttonClass =
    variant === "media"
      ? "relative grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"
      : variant === "shell"
        ? "relative grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
        : "relative grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-t1-gray-50 hover:text-foreground";

  return (
    <div className="relative">
      <button
        type="button"
        className={buttonClass}
        aria-label={unread.length > 0 ? `Notifications, ${unread.length} new` : "Notifications"}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={toggle}
      >
        {variant === "shell" ? (
          <LucideBell
            aria-hidden="true"
            strokeWidth={2}
            className="size-4"
          />
        ) : variant === "media" ? (
          <Bell className="h-4 w-4" />
        ) : (
          <BellIcon className="h-5 w-5" />
        )}
        {variant === "shell" && (unread.length > 0 || showSampleUnreadDot) && (
          <span className="absolute right-2 top-2 size-1 rounded-full bg-error" />
        )}
        {variant !== "shell" && unread.length > 0 && (
          <span
            className={`absolute flex h-4 min-w-4 items-center justify-center rounded-full bg-error px-1 text-2xs font-medium text-error-foreground ${
              "-right-0.5 -top-0.5"
            }`}
          >
            {unread.length > 9 ? "9+" : unread.length}
          </span>
        )}
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-hidden="true"
            tabIndex={-1}
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div
            role="dialog"
            aria-label="Notifications"
            className="absolute right-0 top-10 z-50 w-80 rounded-lg border border-border bg-popover shadow-float"
          >
            <div className="flex items-center justify-between border-b border-border px-3 py-2.5">
              <p className="text-sm font-semibold text-foreground">Notifications</p>
              {feed.status === "ready" && items.length > 0 && (
                <span className="text-xs text-muted-foreground">{items.length} need your attention</span>
              )}
            </div>

            {feed.status === "loading" ? (
              <ul className="flex flex-col gap-3 p-3">
                {[0, 1, 2].map((i) => (
                  <li
                    key={i}
                    className="flex items-center gap-2.5"
                  >
                    <Skeleton className="h-8 w-8 rounded-lg" />
                    <div className="flex-1">
                      <Skeleton className="h-3.5 w-48" />
                      <Skeleton className="mt-1.5 h-3 w-24" />
                    </div>
                  </li>
                ))}
              </ul>
            ) : feed.status === "error" ? (
              <EmptyState
                icon={TriangleAlert}
                title="Couldn't load notifications"
                detail="Try again in a moment."
                compact
              />
            ) : items.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title="You're all caught up"
                detail="Nothing needs your attention right now."
                compact
              />
            ) : (
              <ul className="max-h-96 overflow-y-auto py-1">
                {items.slice(0, MAX_LISTED).map((item) => {
                  const { icon: Icon, tone } = KIND_ICON[item.kind];
                  return (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className="flex items-start gap-2.5 px-3 py-2.5 hover:bg-accent"
                      >
                        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${tone}`}>
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm text-foreground">{item.title}</span>
                          {/* A return notice carries what the reader must see in full, such as why a recall was declined. */}
                          <span className={`block text-xs text-muted-foreground ${item.bellOnly ? "wrap-anywhere" : "truncate"}`}>{item.dateNote}</span>
                        </span>
                        {newWhileOpen.has(item.id) && (
                          <span
                            className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary"
                            aria-label="New"
                          />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}

            <Link
              href="/my-work"
              onClick={() => setOpen(false)}
              className="block border-t border-border px-3 py-2.5 text-center text-xs font-semibold text-primary hover:bg-accent"
            >
              {items.length > MAX_LISTED && inMyWork > 0 ? `View all ${inMyWork} in My Work` : "Open My Work"}
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
