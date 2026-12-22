"use client";

import { useMemo } from "react";
import { ChevronDownIcon, FolderIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import type { ContentFolder } from "@/types/domain";
import { flattenFolders, pickerFolderCounts, type PickerFolder } from "../publications/picker-folder";
import { FolderPopover, type FolderOption } from "./FolderPopover";
import { folderPath, folderSubtreeIds, folderTrail, foldersByParent } from "./folder-tree";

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
  const counts = useMemo(() => pickerFolderCounts(items.map((item) => item.folder_id), folders), [items, folders]);
  const options = useMemo<FolderOption[]>(() => [
    { key: "all", name: "All folders", path: "All folders", depth: 0, count: counts.all },
    ...flattenFolders(folders).map(({ folder, depth }) => ({ key: folder.id, name: folder.name, path: folderPath(folders, folder.id), depth, count: counts[folder.id] ?? 0 })),
    { key: "uncategorized", name: "Uncategorized", path: "Uncategorized", depth: 0, count: counts.uncategorized },
  ], [folders, counts]);

  if (!folders.length) return null;

  const current = options.find((option) => option.key === value) ?? options[0];

  return (
    <div className="flex flex-col gap-2">
      <FolderPopover options={options} value={value} onSelect={onChange} listClassName={compact ? "text-xs" : "text-sm"}>
        <button
          type="button"
          aria-label={`Folder: ${current.path}`}
          className={cn("flex w-full items-center gap-2 rounded-lg border border-border bg-card px-3 text-left text-xs text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30", compact ? "h-8" : "h-9")}
        >
          <FolderIcon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1 truncate">{current.path} ({counts[current.key] ?? 0})</span>
          <ChevronDownIcon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
        </button>
      </FolderPopover>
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
