// The Assets page's first data, read from Core on the server. Server-only.
// The reads are not awaited: the page is sent first and each section streams in when it is ready.
// Every failure is `null`: the browser then loads that section and shows its own message.
import { categoryFolders, custodianFolders, locationFolders, type FolderSeeds } from "../domain/asset-folders";
import { transferWaitingCountSchema } from "../domain/asset-transfer-request";
import { getWarrantyCounts } from "./asset-overview-api";
import { getAssetSummaryReport, getCustodyReport, getLocationReport, type ReportResult } from "./asset-reports-api";
import { assetServerReader } from "./asset-server-read";
import { getWorkspacePreferences } from "./asset-settings-api";
import { assetListQueryString, type AssetListDefaults, type AssetSearchParams } from "./assets-list-query";
import { firstAssetListQuery, FILTERS_KEY, SUMMARY_KEY, type AssetsListSeeds } from "./assets-list-seed";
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

export interface AssetsFirstData { listDefaults?: AssetListDefaults; seeds: AssetsListSeeds }

export async function startAssetsFirstData(token: string, tenantId: string, params: AssetSearchParams): Promise<AssetsFirstData> {
  const read = await assetServerReader(token, tenantId);
  const readMine = await assetServerReader(token, tenantId, "me");
  const at = Date.now();
  const summary = { key: SUMMARY_KEY, at, data: read("/summary", assetSummarySchema) };
  const filters = { key: FILTERS_KEY, at, data: read("/filters", assetFiltersSchema) };
  const transferRequests = readMine("/transfer-notices", transferWaitingCountSchema);
  // The org's page size and sort start the list when the URL names none; any failure keeps the built-in defaults.
  const saved = await getWorkspacePreferences();
  const listDefaults = saved ? { pageSize: saved.pageSize, sort: saved.sort } : undefined;
  const query = firstAssetListQuery(params, listDefaults);
  const key = query ? assetListQueryString(query) : null;
  const list = key === null ? null : { key, at, data: read(`/list?${key}`, assetListSchema) };
  const warranty = countsRead(getWarrantyCounts(token, tenantId));
  return { listDefaults, seeds: { list, summary, filters, folders: startFolderCounts(token, tenantId), warranty, transferRequests } };
}
