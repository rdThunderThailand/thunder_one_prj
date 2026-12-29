// My Assets (EMP-02): URL → Core `/me/assets` query, and the filter choices. Pure, so its .check.mts runs with node.
import { RETURN_MAX_ASSETS } from "../../domain/asset-return-request.ts";
import type { AssetStatus } from "../../domain/asset-status.ts";
import { readAssetListQuery, type AssetListQuery, type AssetSearchParams } from "../../services/assets-list-query.ts";

/** What a held asset can be; the design has a status filter in place of the old tabs. */
export const MY_ASSET_STATUSES = ["Assigned", "In Maintenance"] as const satisfies readonly AssetStatus[];

/** Home and older links still name a tab. */
const TAB_STATUS: Record<string, AssetStatus | undefined> = { assigned: "Assigned", "in-maintenance": "In Maintenance" };

/** Keys the page reads from its URL; custody is forced by Core, so it is never read or sent. */
const URL_KEYS = ["q", "category_id", "location_id", "condition", "sort", "page", "pageSize"] as const;
/** Every row on a page can go into one return request. */
export const MY_ASSET_PAGE_SIZES = [10, 25, RETURN_MAX_ASSETS] as const;

/** The status the list is filtered by; one that a held asset cannot have is ignored. */
export function myAssetStatus(get: (key: string) => string | undefined) {
  const status = get("status") ?? TAB_STATUS[get("tab") ?? ""];
  return MY_ASSET_STATUSES.find((value) => value === status);
}

/** `null` = the URL is invalid (e.g. a hand-edited id); the page shows the error state. */
export function myAssetsQuery(sp: AssetSearchParams): AssetListQuery | null {
  const input: AssetSearchParams = {};
  for (const key of URL_KEYS) input[key] = sp[key];
  input.status = myAssetStatus((key) => (typeof sp[key] === "string" ? sp[key] : undefined));
  const parsed = readAssetListQuery(input);
  return parsed.success ? { ...parsed.data, pageSize: Math.min(parsed.data.pageSize, RETURN_MAX_ASSETS) } : null;
}

export interface FilterChoice {
  value: string;
  label: string;
}

/** Category and Location choices from the assets the caller holds (no `/me` filters route).
 *  shortcut: built from the first 200 held assets; add a `/me/assets/filters` route if employees ever hold more. */
export function choicesFrom(rows: { asset_category_id: string | null; category_name: string | null; location_id: string | null; location_name: string | null }[]) {
  const unique = (pairs: [string | null, string | null][]): FilterChoice[] => {
    const map = new Map<string, string>();
    for (const [id, name] of pairs) if (id) map.set(id, name || "ไม่มีชื่อ");
    return [...map].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label));
  };
  return {
    categories: unique(rows.map((row) => [row.asset_category_id, row.category_name])),
    locations: unique(rows.map((row) => [row.location_id, row.location_name])),
  };
}

const DAY = 86_400_000;
const day = (value: string | null) => (value && /^\d{4}-\d{2}-\d{2}/.test(value) ? Date.parse(`${value.slice(0, 10)}T00:00:00Z`) : NaN);

/** Warranty time left on the asset view: days until `endDate` (calendar dates, `today` = YYYY-MM-DD in Bangkok) and
 *  how much of the period has passed. `null` = no end date. */
export function warrantyLeft(startDate: string | null, endDate: string | null, today: string) {
  const end = day(endDate);
  const now = day(today);
  if (Number.isNaN(end) || Number.isNaN(now)) return null;
  const left = Math.round((end - now) / DAY);
  const start = day(startDate);
  const usedPct = Number.isNaN(start) || end <= start ? null : Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
  const text = left > 1 ? `${left} days left` : left === 1 ? "1 day left" : left === 0 ? "Ends today" : left === -1 ? "Ended 1 day ago" : `Ended ${-left} days ago`;
  return { left, text, usedPct };
}
