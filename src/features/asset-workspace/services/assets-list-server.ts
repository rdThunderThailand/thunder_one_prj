// The Assets page's first data, read from Core on the server. Server-only.
// The reads are not awaited: the page is sent first and each section streams in when it is ready.
// Every failure is `null`: the browser then loads that section and shows its own message.
import { categoryFolders, custodianFolders, locationFolders, type FolderSeeds } from "../domain/asset-folders";
import { openRecalls } from "../domain/asset-recall";
import { getWarrantyCounts } from "./asset-overview-api";
import { getAssetSummaryReport, getCustodyReport, getLocationReport, type ReportResult } from "./asset-reports-api";
import { assetServerReader } from "./asset-server-read";
import { getWorkspacePreferences } from "./asset-settings-api";
import { assetListQueryString, type AssetListDefaults, type AssetSearchParams } from "./assets-list-query";
import { firstAssetListQuery, FILTERS_KEY, SUMMARY_KEY, type AssetsListSeeds, type WaitingReturnsData } from "./assets-list-seed";
import { assetFiltersSchema, assetListSchema, assetSummarySchema } from "./assets-list-types";

const COUNTS_TIMEOUT_MS = 8000;

/** The report reads have no time limit of their own, and an open one would keep the page loading. */
function countsRead<T>(report: Promise<ReportResult<T>>): Promise<T | null> {
  const late = new Promise<null>((resolve) => setTimeout(() => resolve(null), COUNTS_TIMEOUT_MS));
  return Promise.race([report.then((result) => result === "unavailable" ? null : result), late]);
}

function startFolderCounts(token: string, tenantId: string): FolderSeeds {
  const summary = countsRead(getAssetSummaryReport(token, tenantId, {}));
  const locations = countsRead(getLocationReport(token, tenantId, {}));
  const custody = countsRead(getCustodyReport(token, tenantId, {}));
  return {
    categories: summary.then((total) => total && categoryFolders(total)).catch(() => null),
    locations: Promise.all([summary, locations]).then(([total, rows]) => total && rows && locationFolders(total, rows)).catch(() => null),
    custodians: Promise.all([summary, custody]).then(([total, rows]) => total && rows && custodianFolders(total, rows)).catch(() => null),
  };
}

async function readWaitingReturns(token: string, tenantId: string): Promise<WaitingReturnsData> {
  const [read, readMine] = await Promise.all([assetServerReader(token, tenantId), assetServerReader(token, tenantId, "me/assets")]);
  const query = { page: 1, sort: "created_at" } as const;
  const [requested, recalled, mine] = await Promise.all([
    // Only the totals are used.
    read(`/list?${assetListQueryString({ ...query, pageSize: 1, return_requested: "true" })}`, assetListSchema),
    read(`/list?${assetListQueryString({ ...query, pageSize: 1, return_recalled: "true" })}`, assetListSchema),
    readMine(`?${assetListQueryString({ ...query, pageSize: 200, return_recalled: "true" })}`, assetListSchema),
  ]);
  return { toReceive: requested?.total ?? 0, toAnswer: recalled?.total ?? 0, recalls: openRecalls(mine?.rows ?? []) };
}

export interface AssetsFirstData { listDefaults?: AssetListDefaults; seeds: AssetsListSeeds }

export async function startAssetsFirstData(token: string, tenantId: string, params: AssetSearchParams): Promise<AssetsFirstData> {
  const read = await assetServerReader(token, tenantId);
  const at = Date.now();
  const summary = { key: SUMMARY_KEY, at, data: read("/summary", assetSummarySchema) };
  const filters = { key: FILTERS_KEY, at, data: read("/filters", assetFiltersSchema) };
  const waiting = readWaitingReturns(token, tenantId);
  // The org's page size and sort start the list when the URL names none; any failure keeps the built-in defaults.
  const saved = await getWorkspacePreferences();
  const listDefaults = saved ? { pageSize: saved.pageSize, sort: saved.sort } : undefined;
  const query = firstAssetListQuery(params, listDefaults);
  const key = query ? assetListQueryString(query) : null;
  const list = key === null ? null : { key, at, data: read(`/list?${key}`, assetListSchema) };
  const warranty = countsRead(getWarrantyCounts(token, tenantId));
  return { listDefaults, seeds: { list, summary, filters, folders: startFolderCounts(token, tenantId), warranty, waiting } };
}
