"use client";

import { Button } from "@/components/ui/Button";
import { FilterIcon, SearchIcon } from "@/components/ui/icons";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../../publications/delivery-copy";
import type { Sort, SortKey } from "../list-filtering";
import type { ChannelFilters } from "../types";

const selectClasses =
  "h-9 rounded-lg border border-border bg-card px-3 text-sm text-muted-foreground outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/30";

// D1's "Sort by" dropdown. Name offers both directions; Location/Status sort ascending only —
// there is no mockup evidence for a Z-A reading of either.
const SORT_OPTIONS: { value: string; label: [th: string, en: string]; key: SortKey; dir: "asc" | "desc" }[] = [
  { value: "name:asc", label: ["ชื่อ (A–Z)", "Name (A–Z)"], key: "name", dir: "asc" },
  { value: "name:desc", label: ["ชื่อ (Z–A)", "Name (Z–A)"], key: "name", dir: "desc" },
  { value: "location:asc", label: ["สถานที่", "Location"], key: "location", dir: "asc" },
  { value: "status:asc", label: ["สถานะ", "Status"], key: "status", dir: "asc" },
];

function sortToValue(sort: Sort): string {
  const match = SORT_OPTIONS.find((option) => option.key === sort.key && option.dir === sort.dir);
  return match?.value ?? SORT_OPTIONS[0]!.value;
}

export function ChannelFiltersBar({
  value,
  sort,
  onChange,
  onSortChange,
  onClearAll,
}: {
  value: ChannelFilters;
  sort: Sort;
  onChange: (next: ChannelFilters) => void;
  onSortChange: (sort: Sort) => void;
  /** Omitted when the whole list state is already at its default, which is also exactly
   *  when the URL carries no query string — so the button appears only when it would do
   *  something. Resets sort and paging too, not just the filters shown here. */
  onClearAll?: () => void;
}) {
  const tr = trFor(useAppLocale());
  const updateFilters = (next: ChannelFilters, target: HTMLSelectElement) => {
    onChange(next);
    target.closest("details")?.removeAttribute("open");
  };

  return (
    <div className="flex flex-wrap items-center gap-2.5 border-b border-border px-4 py-3">
      <label className="relative min-w-60 flex-1">
        <span className="sr-only">{tr("ค้นหา Channel", "Search channels")}</span>
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={value.search}
          onChange={(event) => onChange({ ...value, search: event.target.value })}
          placeholder={tr("ค้นหา Channel สถานที่ หรือเครื่องเล่น", "Search channel, location or device")}
          className="h-9 w-full rounded-lg border border-border bg-muted pl-9 pr-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-ring focus:bg-card focus:ring-2 focus:ring-ring/30"
        />
      </label>

      <details className="relative">
        <summary
          aria-label={tr("กรอง Channel", "Filter channels")}
          className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-muted"
        >
          <FilterIcon />
        </summary>
        <div className="absolute right-0 z-20 mt-2 grid w-52 gap-2 rounded-lg border border-border bg-card p-3 shadow-lg">
          <select
            aria-label={tr("ประเภท", "Type")}
            value={value.type}
            onChange={(event) =>
              updateFilters({ ...value, type: event.target.value as ChannelFilters["type"] }, event.currentTarget)
            }
            className={selectClasses}
          >
            <option value="all">{tr("ทุกประเภท", "All types")}</option>
            <option value="screen">Screen</option>
            <option value="tv">TV</option>
            <option value="kiosk">Kiosk</option>
            <option value="multi">Multi-screen</option>
          </select>

          <select
            aria-label={tr("สถานะ", "Status")}
            value={value.status}
            onChange={(event) =>
              updateFilters({ ...value, status: event.target.value as ChannelFilters["status"] }, event.currentTarget)
            }
            className={selectClasses}
          >
            <option value="all">{tr("ทุกสถานะ", "All statuses")}</option>
            <option value="online">Online</option>
            <option value="warning">Warning</option>
            <option value="offline">Offline</option>
            <option value="no_player">No player</option>
          </select>

          <select
            aria-label={tr("การใช้งาน", "Lifecycle")}
            value={value.lifecycle}
            onChange={(event) =>
              updateFilters(
                { ...value, lifecycle: event.target.value as ChannelFilters["lifecycle"] },
                event.currentTarget,
              )
            }
            className={selectClasses}
          >
            <option value="all">{tr("ทุกการใช้งาน", "All lifecycle")}</option>
            <option value="draft">Draft</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </details>

      <select
        aria-label={tr("เรียงตาม", "Sort by")}
        value={sortToValue(sort)}
        onChange={(event) => {
          const option = SORT_OPTIONS.find((candidate) => candidate.value === event.target.value);
          if (option) onSortChange({ key: option.key, dir: option.dir });
        }}
        className={selectClasses}
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {tr("เรียงตาม", "Sort by")}: {tr(...option.label)}
          </option>
        ))}
      </select>

      {onClearAll ? (
        <Button variant="ghost" onClick={onClearAll} className="h-9 px-3 py-0">
          {tr("ล้างทั้งหมด", "Clear all")}
        </Button>
      ) : null}
    </div>
  );
}
