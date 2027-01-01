"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Search as LucideSearch } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  FileTextIcon as FileText,
  ImageIcon,
  GridIcon as LayoutGrid,
  SpinnerIcon as Loader2,
  MonitorPlayIcon as MonitorPlay,
  SearchIcon as Search,
  WarningTriangleIcon as TriangleAlert,
  UserIcon as User,
  SearchIcon,
} from "@/components/ui/icons";
import type { AppLocale } from "@/lib/app-locale";
import { useAppLocale } from "@/lib/use-app-locale";
import { isModShortcut, isSlashShortcut, isTypingTarget, MOD_LABEL, shortcutAria } from "@/lib/keyboard-shortcut";
import { useShortcutPlatform } from "./ShortcutPlatform";
import { matchPages } from "./search-index";

// "/" must not open the search on top of a dialog the user is working in.
const OPEN_DIALOG = '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]';

// The Topbar's search: the search bar opens a command palette (also ⌘K on
// Apple devices, Ctrl+K elsewhere, and "/" outside text fields — from anywhere;
// lib/keyboard-shortcut). Pages match instantly from the nav config
// (search-index.ts); people, Media files and channels come from
// /api/search, debounced, with the previous request aborted on every
// keystroke. ↑/↓ move, Enter opens, Esc closes.

interface Hit {
  id: string;
  title: string;
  subtitle: string;
  href: string;
}

type GroupKey = "pages" | "people" | "media" | "channels";

const GROUPS: { key: GroupKey; label: Record<AppLocale, string>; icon: typeof Search }[] = [
  { key: "pages", label: { th: "หน้า", en: "Pages" }, icon: LayoutGrid },
  { key: "people", label: { th: "บุคลากร", en: "People" }, icon: User },
  { key: "media", label: { th: "ไฟล์ใน Media Library", en: "Media Library files" }, icon: FileText },
  { key: "channels", label: { th: "Channels", en: "Channels" }, icon: MonitorPlay },
];

type Remote = { status: "idle" } | { status: "loading" } | { status: "error" } | {
  status: "done";
  people: Hit[] | null;
  media: Hit[] | null;
  channels: Hit[] | null;
};

const MIN_REMOTE_CHARS = 2;
const DEBOUNCE_MS = 250;

function useRemoteSearch(query: string): Remote {
  const [remote, setRemote] = useState<Remote>({ status: "idle" });
  const q = query.trim();

  useEffect(() => {
    if (q.length < MIN_REMOTE_CHARS) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setRemote({ status: "loading" });
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: controller.signal, cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const body = await res.json();
        setRemote({ status: "done", people: body.people ?? null, media: body.media ?? null, channels: body.channels ?? null });
      } catch (err) {
        if ((err as Error).name !== "AbortError") setRemote({ status: "error" });
      }
    }, DEBOUNCE_MS);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [q]);

  return q.length < MIN_REMOTE_CHARS ? { status: "idle" } : remote;
}

function GroupIcon({ group, hit }: { group: GroupKey; hit: Hit }) {
  if (group === "media" && hit.subtitle.startsWith("รูปภาพ")) return <ImageIcon className="h-4 w-4" />;
  const Icon = GROUPS.find((g) => g.key === group)?.icon ?? Search;
  return <Icon className="h-4 w-4" />;
}

export function GlobalSearch({ variant }: { variant: "default" | "media" | "shell" }) {
  const platform = useShortcutPlatform();
  const router = useRouter();
  const locale = useAppLocale();
  const tr = (th: string, en: string) => (locale === "th" ? th : en);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const remote = useRemoteSearch(query);

  // ⌘K (Apple) / Ctrl+K (Windows, Linux) toggles from anywhere; "/" opens it
  // unless the person is typing somewhere.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (isModShortcut(event, "k", platform)) {
        event.preventDefault();
        setOpen((o) => !o);
      } else if (isSlashShortcut(event) && !isTypingTarget(event.target) && !document.querySelector(OPEN_DIALOG)) {
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [platform]);

  const shortcut = `${MOD_LABEL[platform]} K`;

  const groups = useMemo(() => {
    const pages = matchPages(query).map((p) => ({ id: p.href, title: p.title, subtitle: p.context, href: p.href }));
    const byKey: Record<GroupKey, Hit[]> = {
      pages,
      people: remote.status === "done" ? (remote.people ?? []) : [],
      media: remote.status === "done" ? (remote.media ?? []) : [],
      channels: remote.status === "done" ? (remote.channels ?? []) : [],
    };
    return GROUPS.map((g) => ({ ...g, label: g.label[locale], hits: byKey[g.key] })).filter((g) => g.hits.length > 0);
  }, [query, remote, locale]);

  const flat = groups.flatMap((g) => g.hits.map((hit) => ({ group: g.key, hit })));
  // Each group's first row index in `flat`, for keyboard selection.
  const offsets = groups.map((_, gi) => groups.slice(0, gi).reduce((sum, g) => sum + g.hits.length, 0));
  const activeIndex = Math.min(active, Math.max(flat.length - 1, 0));

  function go(href: string) {
    setOpen(false);
    setQuery("");
    router.push(href);
  }

  function onInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (flat.length === 0) return;
      const next = (activeIndex + (event.key === "ArrowDown" ? 1 : -1) + flat.length) % flat.length;
      setActive(next);
      listRef.current?.querySelector(`[data-index="${next}"]`)?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter" && flat[activeIndex]) {
      event.preventDefault();
      go(flat[activeIndex].hit.href);
    }
  }

  const trimmed = query.trim();
  const searching = remote.status === "loading";
  const nothingFound = trimmed.length > 0 && flat.length === 0 && !searching && (trimmed.length < MIN_REMOTE_CHARS || remote.status === "done");

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <Dialog.Trigger asChild>
        {variant === "shell" ? (
          <button
            type="button"
            data-shell="search"
            aria-keyshortcuts={`${shortcutAria(platform, "k")} /`}
            aria-label={tr("ค้นหาทุกอย่างใน ThunderOne", "Search everything in ThunderOne")}
            className="relative flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-left text-muted-foreground hover:border-primary/40 xl:left-[1.5px] xl:mx-auto xl:w-full xl:max-w-md xl:justify-start xl:pl-9 xl:pr-14"
          >
            <LucideSearch
              aria-hidden="true"
              strokeWidth={2}
              className="pointer-events-none size-4 xl:absolute xl:left-3 xl:top-1/2 xl:-translate-y-1/2"
            />
            <span className="figma-search figma-snap hidden truncate xl:block">{tr("ค้นหาใน ThunderOne…", "Search in ThunderOne…")}</span>
            <kbd className="figma-micro absolute right-2 top-1/2 hidden h-[19.5px] -translate-y-1/2 items-center rounded border border-border bg-muted px-1.5 xl:flex pointer-coarse:hidden">{shortcut}</kbd>
          </button>
        ) : variant === "media" ? (
          <button
            type="button"
            aria-keyshortcuts={`${shortcutAria(platform, "k")} /`}
            aria-label={tr("ค้นหาทุกอย่างใน ThunderOne", "Search everything in ThunderOne")}
            className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-left text-xs text-muted-foreground hover:border-primary/40 xl:mx-auto xl:w-full xl:max-w-md xl:justify-start xl:pl-9 xl:pr-14"
          >
            <Search className="pointer-events-none h-4 w-4 text-muted-foreground xl:absolute xl:left-3 xl:top-1/2 xl:-translate-y-1/2" />
            <span className="hidden xl:block">{tr("ค้นหาทุกอย่างใน ThunderOne...", "Search everything in ThunderOne...")}</span>
            <kbd className="absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-muted px-1.5 py-0.5 text-2xs text-muted-foreground xl:block pointer-coarse:hidden">{shortcut}</kbd>
          </button>
        ) : (
          <button
            type="button"
            aria-keyshortcuts={`${shortcutAria(platform, "k")} /`}
            aria-label={tr("ค้นหาทุกอย่างใน ThunderOne", "Search everything in ThunderOne")}
            className="flex h-9 w-9 min-w-0 shrink-0 items-center justify-center gap-2.5 md:w-full md:max-w-[700px] md:justify-start md:shrink rounded-lg bg-accent px-2 md:px-3 text-left hover:bg-accent"
          >
            <SearchIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="hidden w-full truncate text-xs text-muted-foreground md:block">{tr("ค้นหาทุกอย่างใน ThunderOne...", "Search everything in ThunderOne...")}</span>
            <kbd className="hidden shrink-0 whitespace-nowrap text-xs text-muted-foreground lg:block pointer-coarse:hidden">{shortcut}</kbd>
          </button>
        )}
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-t1-black/30" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-[12vh] z-50 w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-xl border border-border bg-popover shadow-float"
        >
          <Dialog.Title className="sr-only">{tr("ค้นหาใน ThunderOne", "Search ThunderOne")}</Dialog.Title>
          <div className="flex items-center gap-2 border-b border-border px-4">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              autoFocus
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              onKeyDown={onInputKeyDown}
              placeholder={tr("ค้นหาหน้า บุคลากร ไฟล์ หรือ channel...", "Search pages, people, files or channels...")}
              aria-label={tr("ค้นหา", "Search")}
              role="combobox"
              aria-expanded={flat.length > 0}
              aria-controls="global-search-results"
              aria-activedescendant={flat[activeIndex] ? `global-search-${activeIndex}` : undefined}
              className="h-12 w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            {searching && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" />}
          </div>

          <div
            ref={listRef}
            id="global-search-results"
            role="listbox"
            className="max-h-[60vh] overflow-y-auto py-2"
          >
            {trimmed.length === 0 && (
              <p className="px-4 py-6 text-center text-xs text-muted-foreground">
                {tr("พิมพ์เพื่อค้นหาหน้า บุคลากร ไฟล์ใน Media Library หรือ channel", "Type to search pages, people, Media Library files or channels")}
              </p>
            )}

            {groups.map((group, gi) => (
              <div
                key={group.key}
                role="group"
                aria-label={group.label}
                className="py-1"
              >
                <p className="px-4 pb-1 pt-2 text-2xs font-bold uppercase tracking-[0.08em] text-muted-foreground">{group.label}</p>
                {group.hits.map((hit, hi) => {
                  const i = offsets[gi] + hi;
                  return (
                    <button
                      key={`${group.key}-${hit.id}`}
                      id={`global-search-${i}`}
                      data-index={i}
                      type="button"
                      role="option"
                      aria-selected={i === activeIndex}
                      onMouseMove={() => setActive(i)}
                      onClick={() => go(hit.href)}
                      className={`flex w-full items-center gap-3 px-4 py-2 text-left ${i === activeIndex ? "bg-accent" : ""}`}
                    >
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                        <GroupIcon
                          group={group.key}
                          hit={hit}
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-foreground">{hit.title}</span>
                        <span className="block truncate text-xs text-muted-foreground">{hit.subtitle}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}

            {trimmed.length > 0 && searching && flat.length === 0 && (
              <p className="px-4 py-6 text-center text-xs text-muted-foreground">{tr("กำลังค้นหา...", "Searching...")}</p>
            )}
            {nothingFound && (
              <p className="px-4 py-6 text-center text-xs text-muted-foreground">{tr(`ไม่พบผลลัพธ์สำหรับ “${trimmed}”`, `No results for “${trimmed}”`)}</p>
            )}
            {remote.status === "error" && (
              <p className="flex items-center justify-center gap-1.5 px-4 py-3 text-xs text-muted-foreground">
                <TriangleAlert className="h-3.5 w-3.5" />
                {tr("ค้นหาข้อมูลจากระบบไม่สำเร็จ แสดงเฉพาะผลลัพธ์หน้า", "Could not search the system. Showing pages only.")}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 border-t border-border px-4 py-2 text-2xs text-muted-foreground">
            <span>↑↓ {tr("เลือก", "Select")}</span>
            <span>Enter {tr("เปิด", "Open")}</span>
            <span>Esc {tr("ปิด", "Close")}</span>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
