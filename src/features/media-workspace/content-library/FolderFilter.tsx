"use client";

import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { CheckIcon, ChevronDownIcon, FolderIcon, SearchIcon } from "@/components/ui/icons";
import { Input } from "@/components/ui/lovable/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/lovable/popover";
import { cn } from "@/lib/utils";
import type { ContentFolder } from "@/types/domain";
import { flattenFolders, pickerFolderCounts, type PickerFolder } from "../publications/picker-folder";
import { folderPath, folderSubtreeIds, folderTrail, foldersByParent } from "./folder-tree";

type Option = { key: PickerFolder; name: string; path: string; depth: number };

const rowClass = "flex min-h-9 w-full min-w-0 items-center gap-2 rounded-md py-1.5 pr-3 text-left transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none";
const linkClass = "rounded-sm underline underline-offset-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring";

/** Folder filter for the editor drawers (ticket 14ynqxzmb81): a searchable tree dropdown, then a
 *  breadcrumb with the next level of sub folders as chips. A folder includes everything nested
 *  under it, as in the Publish wizard's pickers. Renders nothing when the tenant has no folders. */
export function FolderFilter({ folders, items, value, onChange, compact = false }: {
  folders: ContentFolder[];
  /** Every item being filtered, for the subtree-inclusive counts. */
  items: ReadonlyArray<{ folder_id?: string | null }>;
  value: PickerFolder;
  onChange: (next: PickerFolder) => void;
  /** The Layout editor's narrow panel: smaller text and controls. */
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const counts = useMemo(() => pickerFolderCounts(items.map((item) => item.folder_id), folders), [items, folders]);
  const options = useMemo<Option[]>(() => [
    { key: "all", name: "All folders", path: "All folders", depth: 0 },
    ...flattenFolders(folders).map(({ folder, depth }) => ({ key: folder.id, name: folder.name, path: folderPath(folders, folder.id), depth })),
    { key: "uncategorized", name: "Uncategorized", path: "Uncategorized", depth: 0 },
  ], [folders]);

  if (!folders.length) return null;

  const needle = query.trim().toLowerCase();
  // Typing flattens the tree into full paths: once filtered, an indented name loses its parent.
  const shown = needle ? options.filter((option) => option.path.toLowerCase().includes(needle)) : options;
  const current = options.find((option) => option.key === value) ?? options[0];
  const text = compact ? "text-xs" : "text-sm";

  const choose = (key: PickerFolder) => {
    onChange(key);
    setOpen(false);
    setQuery("");
  };
  const moveFocus = (event: KeyboardEvent, step: 1 | -1) => {
    const buttons = [...(list.current?.querySelectorAll("button") ?? [])];
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const next = index + step;
    event.preventDefault();
    if (next < 0) input.current?.focus();
    else buttons[Math.min(next, buttons.length - 1)]?.focus();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowDown") moveFocus(event, 1);
    else if (event.key === "ArrowUp") moveFocus(event, -1);
  };

  return (
    <div className="flex flex-col gap-2">
      {/* modal: the Add Item drawer is a dialog whose scroll lock would otherwise swallow the list's wheel. */}
      <Popover open={open} modal onOpenChange={(next) => { setOpen(next); setQuery(""); }}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={`Folder: ${current.path}`}
            className={cn("flex w-full items-center gap-2 rounded-lg border border-border bg-card px-3 text-left text-xs text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30", compact ? "h-8" : "h-9")}
          >
            <FolderIcon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate">{current.path} ({counts[current.key] ?? 0})</span>
            <ChevronDownIcon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          side="bottom"
          collisionPadding={12}
          aria-label="Choose a folder"
          className="flex max-h-(--radix-popover-content-available-height) w-(--radix-popover-trigger-width) min-w-64 flex-col overflow-hidden rounded-control p-0 motion-reduce:animate-none"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            input.current?.focus();
          }}
          onKeyDown={onKeyDown}
        >
          <div className="relative shrink-0 border-b border-border p-2">
            <SearchIcon aria-hidden="true" className="pointer-events-none absolute left-5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={input}
              type="search"
              aria-label="ค้นหา folder"
              placeholder="ค้นหา folder…"
              autoComplete="off"
              aria-controls={listId}
              className="border-0 pl-9 shadow-none focus-visible:ring-0"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <ul ref={list} id={listId} aria-label="Folders" className={cn("min-h-0 max-h-80 space-y-0.5 overflow-y-auto overscroll-contain p-1.5", text)}>
            {shown.length ? shown.map((option) => {
              const selected = option.key === value;
              return (
                <li key={option.key}>
                  <button
                    type="button"
                    aria-current={selected ? "true" : undefined}
                    className={cn(rowClass, selected && "bg-accent font-semibold text-accent-foreground hover:bg-accent")}
                    style={{ paddingLeft: 12 + (needle ? 0 : option.depth) * 16 }}
                    onClick={() => choose(option.key)}
                  >
                    <span className="min-w-0 flex-1 wrap-anywhere">{needle ? option.path : option.name}</span>
                    <span className="shrink-0 tabular-nums text-muted-foreground">{counts[option.key] ?? 0}</span>
                    <CheckIcon aria-hidden="true" className={cn("size-4 shrink-0", selected ? "text-accent-foreground" : "invisible")} />
                  </button>
                </li>
              );
            }) : <li className="px-3 py-6 text-center text-xs text-muted-foreground">ไม่พบ folder ที่ชื่อตรงกับ “{query.trim()}”</li>}
          </ul>
        </PopoverContent>
      </Popover>
      <FolderScope folders={folders} value={value} count={counts[current.key] ?? 0} counts={counts} onChange={onChange} />
    </div>
  );
}

/** Where the filter stands: a breadcrumb back up the tree, a one-line summary and the sub folders one
 *  level down as chips. */
function FolderScope({ folders, value, count, counts, onChange }: {
  folders: ContentFolder[];
  value: PickerFolder;
  count: number;
  counts: Record<string, number>;
  onChange: (next: PickerFolder) => void;
}) {
  const isFolder = value !== "all" && value !== "uncategorized";
  const trail = isFolder ? folderTrail(folders, value) : [];
  const crumbs = [
    { key: "all", name: "All media" },
    ...trail.map((folder) => ({ key: folder.id, name: folder.name })),
    ...(value === "uncategorized" ? [{ key: "uncategorized", name: "Uncategorized" }] : []),
  ];
  const nested = isFolder ? folderSubtreeIds(folders, value).size - 1 : 0;
  const chips = value === "uncategorized" ? [] : foldersByParent(folders).get(isFolder ? value : null) ?? [];
  const summary = value === "all" ? `${count} ชิ้นทั้งหมด`
    : value === "uncategorized" ? `${count} ชิ้นที่ไม่อยู่ใน folder ไหน`
    : nested ? `${count} ชิ้น รวม ${nested} sub folder` : `${count} ชิ้น · ไม่มี sub folder`;

  return (
    <div className="rounded-lg bg-accent px-3 py-2 text-xs text-accent-foreground">
      <div className="flex items-start gap-2">
        <nav aria-label="Folder path" className="min-w-0 flex-1">
          <ol className="flex flex-wrap items-center gap-1">
            {crumbs.map((crumb, index) => (
              <li key={crumb.key} className="flex min-w-0 items-center gap-1">
                {index > 0 && <span aria-hidden="true">›</span>}
                {index < crumbs.length - 1
                  ? <button type="button" className={linkClass} onClick={() => onChange(crumb.key)}>{crumb.name}</button>
                  : <span aria-current="location" className="font-bold wrap-anywhere">{crumb.name}</span>}
              </li>
            ))}
          </ol>
        </nav>
        {value !== "all" && <button type="button" className={cn(linkClass, "shrink-0 font-semibold")} onClick={() => onChange("all")}>ล้าง</button>}
      </div>
      <p className="mt-0.5">{summary}</p>
      {chips.length > 0 && (
        <ul aria-label="Sub folders" className="mt-2 flex flex-wrap gap-1.5">
          {chips.map((folder) => (
            <li key={folder.id}>
              <button
                type="button"
                aria-label={`${folder.name}, ${counts[folder.id] ?? 0} items`}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-pill border border-border bg-card px-2.5 font-semibold text-foreground transition-colors hover:border-ring focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
                onClick={() => onChange(folder.id)}
              >
                <FolderIcon aria-hidden="true" className="size-3.5 text-muted-foreground" />
                {folder.name}
                <span className="font-normal tabular-nums text-muted-foreground">{counts[folder.id] ?? 0}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
