import { useMemo } from "react";
import { CheckIcon, ChevronDownIcon, FolderIcon } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/Skeleton";
import { FolderPopover, type FolderOption } from "@/features/media-workspace/content-library/FolderPopover";
import { folderPath, folderTrail } from "@/features/media-workspace/content-library/folder-tree";
import { flattenFolders } from "@/features/media-workspace/publications/picker-folder";
import type { ContentFolder } from "@/types/domain";
import type { FoldersStatus } from "./useUploadQueue";

const UNCATEGORIZED = "uncategorized";

/** Where the queued files will land: the folder's name first, its parents on a smaller line. */
export function UploadFolderPicker({ folders, status, value, preselected, disabled, onChange }: {
  folders: ContentFolder[];
  status: FoldersStatus;
  value: string | null;
  /** The value still is the folder the library was showing. */
  preselected: boolean;
  disabled: boolean;
  onChange: (folderId: string | null) => void;
}) {
  const options = useMemo<FolderOption[]>(() => [
    { key: UNCATEGORIZED, name: "Uncategorized", path: "Uncategorized", depth: 0 },
    ...flattenFolders(folders).map(({ folder, depth }) => ({ key: folder.id, name: folder.name, path: folderPath(folders, folder.id), depth })),
  ], [folders]);

  if (status === "loading") return <Skeleton className="h-14 w-full rounded-lg" aria-label="กำลังโหลด folder" role="status" />;

  const trail = value ? folderTrail(folders, value) : [];
  const parents = trail.slice(0, -1).map((folder) => folder.name).join(" / ");
  const name = trail.at(-1)?.name ?? (value ? "Folder ที่เลือกไว้" : "Uncategorized");
  const place = !value ? "ไม่อยู่ใน folder ไหน" : parents ? `อยู่ใน ${parents}` : trail.length ? "Folder ระดับบนสุด" : "โหลดชื่อ folder ไม่ได้";

  return (
    <>
      <FolderPopover options={options} value={value ?? UNCATEGORIZED} showIcons listClassName="text-sm" onSelect={(key) => onChange(key === UNCATEGORIZED ? null : key)}>
        <button
          type="button"
          disabled={disabled}
          aria-label={`Folder ปลายทาง: ${name}, ${place}`}
          className="flex min-h-14 w-full items-center gap-2.5 rounded-lg border border-border bg-card px-3 py-2 text-left outline-none transition-colors hover:border-ring focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:border-border disabled:bg-muted"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
            <FolderIcon aria-hidden="true" className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold wrap-anywhere text-foreground">{name}</span>
            <span className="block text-xs wrap-anywhere text-muted-foreground">{place}</span>
          </span>
          <ChevronDownIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </FolderPopover>
      {status === "error" && <p role="alert" className="mt-2 text-xs text-error">โหลดรายการ folder ไม่ได้ รีเฟรชหน้าแล้วลองใหม่</p>}
      {status === "ready" && preselected && (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-primary">
          <CheckIcon aria-hidden="true" className="size-3.5 shrink-0" />
          เลือกให้จาก folder ที่เปิดอยู่
        </p>
      )}
    </>
  );
}
