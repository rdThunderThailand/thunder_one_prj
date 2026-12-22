"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactElement } from "react";
import { CheckIcon, FolderIcon, SearchIcon } from "@/components/ui/icons";
import { Input } from "@/components/ui/lovable/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/lovable/popover";
import { cn } from "@/lib/utils";

export type FolderOption = { key: string; name: string; path: string; depth: number; count?: number };

const rowClass = "flex min-h-9 w-full min-w-0 items-center gap-2 rounded-md py-1.5 pr-3 text-left transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none";

/** The searchable folder tree behind every folder dropdown. The caller owns the trigger button. */
export function FolderPopover({ options, value, onSelect, showIcons = false, listClassName, children }: {
  options: FolderOption[];
  value: string;
  onSelect: (key: string) => void;
  showIcons?: boolean;
  listClassName?: string;
  children: ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  const needle = query.trim().toLowerCase();
  // Typing flattens the tree into full paths: once filtered, an indented name loses its parent.
  const shown = needle ? options.filter((option) => option.path.toLowerCase().includes(needle)) : options;

  const choose = (key: string) => {
    onSelect(key);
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
    // modal: the Add Item drawer is a dialog whose scroll lock would otherwise swallow the list's wheel.
    <Popover open={open} modal onOpenChange={(next) => { setOpen(next); setQuery(""); }}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        align="start"
        side="bottom"
        collisionPadding={12}
        aria-label="Choose a folder"
        className="flex max-h-(--radix-popover-content-available-height) w-(--radix-popover-trigger-width) min-w-64 flex-col overflow-hidden rounded-control p-0 motion-reduce:animate-none"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          list.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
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
        <ul ref={list} id={listId} aria-label="Folders" className={cn("min-h-0 max-h-80 space-y-0.5 overflow-y-auto overscroll-contain p-1.5", listClassName)}>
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
                  {showIcons && <FolderIcon aria-hidden="true" className={cn("size-4 shrink-0", !selected && "text-muted-foreground")} />}
                  <span className="min-w-0 flex-1 wrap-anywhere">{needle ? option.path : option.name}</span>
                  {option.count !== undefined && <span className="shrink-0 tabular-nums text-muted-foreground">{option.count}</span>}
                  <CheckIcon aria-hidden="true" className={cn("size-4 shrink-0", selected ? "text-accent-foreground" : "invisible")} />
                </button>
              </li>
            );
          }) : <li className="px-3 py-6 text-center text-xs text-muted-foreground">ไม่พบ folder ที่ชื่อตรงกับ “{query.trim()}”</li>}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
