import { z } from "zod";
import { ASSET_STATUSES } from "../domain/asset-status.ts";
import { ASSET_CONDITIONS } from "../domain/asset-condition.ts";

export const ASSET_SORT_KEYS = ["created_at", "status_since"] as const;
export const ASSET_PAGE_SIZES = [10, 25, 50, 100, 200] as const;
export const ASSET_SEARCH_MAX_LENGTH = 100;

const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(25),
  q: z.string().trim().max(ASSET_SEARCH_MAX_LENGTH).transform((value) => value || undefined).optional(),
  category_id: z.guid().optional(),
  include_child_categories: z.enum(["true", "false"]).optional(),
  location_id: z.guid().optional(),
  status: z.enum(ASSET_STATUSES).optional(),
  condition: z.enum(ASSET_CONDITIONS).optional(),
  custody_type: z.enum(["person", "org_unit"]).optional(),
  custody_id: z.guid().optional(),
  import_batch_id: z.uuid().optional(),
  return_requested: z.literal("true").optional(),
  return_recalled: z.literal("true").optional(),
  transfer_requested: z.literal("true").optional(),
  sort: z.enum(ASSET_SORT_KEYS).default("created_at"),
}).strict().refine((value) => !value.custody_id || Boolean(value.custody_type), {
  message: "A custody identifier requires a custody type.",
});

export type AssetListQuery = z.infer<typeof querySchema>;
export type AssetSearchParams = Record<string, string | string[] | undefined>;

export function readAssetListQuery(params: AssetSearchParams) {
  const input: Record<string, string> = {};
  for (const key of Object.keys(querySchema.shape)) {
    // Accept previously bookmarked page_size URLs locally; requests only use pageSize.
    const value = key === "pageSize" ? params.pageSize ?? params.page_size : params[key];
    if (Array.isArray(value)) return { success: false as const };
    if (value !== undefined && value !== "") input[key] = value;
  }
  return querySchema.safeParse(input);
}

export function readAssetListSearch(search: string) {
  const params = new URLSearchParams(search);
  const input: AssetSearchParams = {};
  for (const key of new Set(params.keys())) {
    const values = params.getAll(key);
    input[key] = values.length > 1 ? values : values[0];
  }
  return readAssetListQuery(input);
}

export type AssetView = "cards" | "list";

/** `view` stays in the page's URL; the query schema never sends it to Core. */
export function assetView(search: string): AssetView {
  return new URLSearchParams(search).get("view") === "list" ? "list" : "cards";
}

// The server cannot know the screen, so the first page always reads what the largest one shows.
const CARDS_LARGE = 12;
const CARDS_SMALL = 6;
const LIST_LARGE = 15;
const LIST_SMALL = 10;

const isCardPageSize = (size: number) => size === CARDS_LARGE || size === CARDS_SMALL;

type Page = { page: number; pageSize: number };

/** The size the URL names for the list. The cards on page 1 follow the screen whatever it names. */
function pickedSize(search: string) {
  const params = new URLSearchParams(search);
  const size = params.get("pageSize") ?? params.get("page_size");
  return assetView(search) === "list" && size !== null ? Number(size) : undefined;
}

/** A first page whose size nobody picked: smaller screens show fewer of its rows. */
export function followsScreen({ page, pageSize }: Page, search: string) {
  return page === 1 && (pageSize === CARDS_LARGE || pageSize === LIST_LARGE) && pickedSize(search) !== pageSize;
}

/** That page on a smaller screen: 6 of the 12 cards or 10 of the 15 rows that were read, paged by 6 or 10. */
export function fitSmallScreen<T extends Page & { rows: unknown[]; total: number; totalPages: number }>(data: T, search: string): T {
  if (!followsScreen(data, search)) return data;
  const pageSize = data.pageSize === CARDS_LARGE ? CARDS_SMALL : LIST_SMALL;
  return { ...data, rows: data.rows.slice(0, pageSize), pageSize, totalPages: Math.ceil(data.total / pageSize) };
}

/** The org's Workspace Preferences that start a list (page size, sort). The URL wins: they apply only when it names none. */
export type AssetListDefaults = Pick<AssetListQuery, "pageSize" | "sort">;

/** Page 1 of the cards follows the screen, whatever size the URL names. Later pages keep theirs, so a link shows the same cards. */
const cardRows = (query: AssetListQuery) => query.page > 1 && isCardPageSize(query.pageSize) ? query.pageSize : CARDS_LARGE;

export function withListDefaults(query: AssetListQuery, search: string, defaults?: AssetListDefaults): AssetListQuery {
  const params = new URLSearchParams(search);
  // Core answers 25 when the org never chose a size, so only a larger one is known to be a choice.
  // A later page without a size is an older link, from when the list had 10 rows at every width.
  const listRows = defaults && defaults.pageSize > 25 ? defaults.pageSize : query.page > 1 ? LIST_SMALL : LIST_LARGE;
  const listSize = params.has("pageSize") || params.has("page_size") ? query.pageSize : listRows;
  return {
    ...query,
    pageSize: assetView(search) === "list" ? listSize : cardRows(query),
    sort: params.has("sort") || !defaults ? query.sort : defaults.sort,
  };
}

export function assetListQueryString(query: AssetListQuery, options: { omitDefaultSort?: boolean } = {}): string {
  const params = new URLSearchParams();
  // The schema is the endpoint allowlist; UI-only and obsolete URL keys never reach Core.
  for (const [key, value] of Object.entries(querySchema.parse(query))) {
    if (options.omitDefaultSort && key === "sort" && value === "created_at") continue;
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  return params.toString();
}
