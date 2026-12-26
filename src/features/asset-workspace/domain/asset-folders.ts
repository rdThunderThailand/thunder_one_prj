import type { AssetSummaryReport, CustodyReport, NamedCount } from "../services/asset-reports-api.ts";

export const FOLDER_TABS = ["categories", "locations", "custodians"] as const;
export type FolderTab = (typeof FOLDER_TABS)[number];

/** `type` is set for custodians only. */
export interface Folder extends NamedCount { type?: "person" | "org_unit" }
export interface FolderList { total: number; folders: Folder[] }
/** One read per tab, so a failed one leaves the others working. `null`: the counts could not be read. */
export type FolderSeeds = Record<FolderTab, Promise<FolderList | null>>;

/** The first row of the Custodians tab: every asset with the Assigned status. */
export const ALL_ASSIGNED = "assigned";

type ReadUrl = (key: string) => string | undefined;

/** `tab` in the URL, or for links without it the tab of the filter they carry. */
export function openFolderTab(get: ReadUrl): FolderTab {
  const named = FOLDER_TABS.find((tab) => tab === get("tab"));
  if (named) return named;
  if (get("category_id")) return "categories";
  if (get("location_id")) return "locations";
  return get("custody_type") ? "custodians" : "categories";
}

/** The list is filtered by a folder, of any tab. */
export function hasFolderFilter(get: ReadUrl): boolean {
  return Boolean(get("category_id") || get("location_id") || get("custody_type"));
}

/** The open folder of a tab, or `null` when the tab shows all assets. */
export function openFolderId(tab: FolderTab, get: ReadUrl): string | null {
  if (tab === "categories") return get("category_id") ?? null;
  if (tab === "locations") return get("location_id") ?? null;
  if (get("custody_type")) return get("custody_id") ?? null;
  return get("status") === "Assigned" && !hasFolderFilter(get) ? ALL_ASSIGNED : null;
}

/**
 * URL changes that show another tab. The Custodians tab starts on "All assigned", unless a folder or a status is already chosen;
 * leaving it removes that status again, so "All Assets" of the other tabs is true. Otherwise only the tab changes.
 */
export function tabUpdates(tab: FolderTab, get: ReadUrl): Record<string, string | undefined> {
  if (tab === "custodians" && !hasFolderFilter(get) && !get("status")) return folderUpdates(tab, { id: ALL_ASSIGNED }, get);
  if (openFolderTab(get) === "custodians" && openFolderId("custodians", get) === ALL_ASSIGNED) return { tab, status: undefined };
  return { tab, page: get("page") };
}

/** URL changes that open a folder; `null` goes back to all assets. One folder at a time: the folders of the other tabs close. */
export function folderUpdates(tab: FolderTab, folder: Pick<Folder, "id" | "type"> | null, get: ReadUrl): Record<string, string | undefined> {
  const closed = {
    tab, category_id: undefined, include_child_categories: undefined, location_id: undefined, custody_type: undefined, custody_id: undefined,
  };
  if (tab === "categories") return { ...closed, category_id: folder?.id };
  if (tab === "locations") return { ...closed, location_id: folder?.id };
  if (folder?.id === ALL_ASSIGNED) return { ...closed, status: "Assigned" };
  return {
    ...closed,
    // This tab has no "All Assets" row, so going back shows the tab that has one.
    tab: folder ? tab : "categories",
    custody_type: folder?.type,
    custody_id: folder?.id,
    // "All assigned" is a status filter. A custodian can also hold assets in maintenance, so it must not stay on.
    ...(get("status") === "Assigned" && !get("custody_type") && { status: undefined }),
  };
}

export function categoryFolders(summary: AssetSummaryReport): FolderList {
  return { total: summary.total, folders: summary.byCategory };
}

export function locationFolders(summary: AssetSummaryReport, locations: NamedCount[]): FolderList {
  return { total: summary.total, folders: locations };
}

export function custodianFolders(summary: AssetSummaryReport, custody: CustodyReport): FolderList {
  return {
    total: summary.byStatus.Assigned ?? 0,
    folders: custody.targets.map((target) => ({ id: target.targetId, name: target.name, count: target.count, type: target.targetType })),
  };
}
