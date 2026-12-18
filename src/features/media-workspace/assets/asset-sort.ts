// Media sort shared by the Media Library page and the Playlist editor's Add media drawer.
// Same keys, default and empty-last rule as the Playlists and Layouts lists.

import type { MediaAsset } from "../../../types/domain";

export const ASSET_SORT_OPTIONS = [
  { value: "updated", label: "Last Modified" },
  { value: "name", label: "Name" },
  { value: "type", label: "Type" },
  { value: "duration", label: "Duration" },
] as const;
export type AssetSortKey = (typeof ASSET_SORT_OPTIONS)[number]["value"];
export const DEFAULT_ASSET_SORT: AssetSortKey = "updated";

/** A dropdown cannot flip direction, so each key keeps the direction the Playlists list
 *  starts it with: newest and longest first, everything else A→Z. */
const DESC_KEYS: ReadonlySet<AssetSortKey> = new Set(["updated", "duration"]);

/** null means "empty" and always sorts last, whatever the direction. */
function sortValue(asset: MediaAsset, key: AssetSortKey): string | number | null {
  switch (key) {
    case "name":
      return asset.title ?? asset.file?.original_filename ?? null;
    case "type":
      return asset.kind ?? null;
    case "duration":
      return asset.duration_seconds ?? null;
    case "updated": {
      const ms = Date.parse(asset.updated_at ?? asset.created_at ?? "");
      return Number.isNaN(ms) ? null : ms;
    }
  }
}

export function sortAssets(assets: MediaAsset[], key: AssetSortKey): MediaAsset[] {
  const dir = DESC_KEYS.has(key) ? -1 : 1;
  const name = (asset: MediaAsset) => asset.title ?? asset.file?.original_filename ?? "";
  return [...assets].sort((a, b) => {
    const va = sortValue(a, key);
    const vb = sortValue(b, key);
    if (va !== vb) {
      if (va === null) return 1;
      if (vb === null) return -1;
      const raw = typeof va === "string" ? va.localeCompare(vb as string) : va - (vb as number);
      if (raw !== 0) return raw * dir;
    }
    return name(a).localeCompare(name(b)) || a.id.localeCompare(b.id);
  });
}
