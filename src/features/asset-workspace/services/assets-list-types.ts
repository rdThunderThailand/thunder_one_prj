import { z } from "zod";
import { ASSET_STATUSES, type AssetStatus } from "../domain/asset-status.ts";
import { ASSET_CONDITIONS } from "../domain/asset-condition.ts";
import { returnRequestSchema } from "../domain/asset-return-request.ts";
import { transferRequestSchema } from "../domain/asset-transfer-request.ts";

const referenceSchema = z.object({ id: z.string(), name: z.string().nullable() });
const custodySchema = referenceSchema.extend({ type: z.enum(["person", "org_unit"]) });

export const assetRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  assetTag: z.string(),
  serialNumber: z.string().nullable(),
  // iconKey: the icon chosen for the category; null or absent (a Core without it) shows the default icon.
  category: referenceSchema.extend({ iconKey: z.string().nullable().optional() }).nullable(),
  location: referenceSchema.nullable(),
  // Legacy values must remain visible without guessing their canonical meaning.
  lifecycleStatus: z.string(),
  condition: z.string().nullable(),
  // since: when the open assignment started.
  custody: custodySchema.extend({ since: z.string().nullable().optional() }).nullable(),
  acquisitionDate: z.string().nullable(),
  registrationDate: z.string(),
  updatedAt: z.string(),
  statusSince: z.string(),
  // Signed one-hour thumbnail of the first photo; null (or absent before Core PR A) shows the icon.
  thumbnailUrl: z.string().nullable().optional(),
  // Reports Lifecycle table only; status is Core's Asia/Bangkok bucket (Active / Expiring Soon / Expired).
  currentWarranty: z.object({ endDate: z.string().nullable(), status: z.string() }).nullable().optional(),
  // The open return request; absent from a Core without returns.
  returnRequest: returnRequestSchema.nullable().optional(),
  // The open transfer request; absent from a Core without them.
  transferRequest: transferRequestSchema.nullable().optional(),
}).transform((row) => ({
  // Adapt Core's transport names once; list consumers retain the feature's row model.
  id: row.id, name: row.name, asset_code: row.assetTag, serial_number: row.serialNumber,
  asset_category_id: row.category?.id ?? null, category_name: row.category?.name ?? null,
  category_icon: row.category?.iconKey ?? null,
  location_id: row.location?.id ?? null, location_name: row.location?.name ?? null,
  status: row.lifecycleStatus, condition: row.condition, custody: row.custody,
  purchase_date: row.acquisitionDate, created_at: row.registrationDate,
  updated_at: row.updatedAt, status_since: row.statusSince, thumbnail_url: row.thumbnailUrl ?? null,
  current_warranty: row.currentWarranty ?? null,
  return_request: row.returnRequest ?? null,
  transfer_request: row.transferRequest ?? null,
}));

export const assetListSchema = z.object({
  data: z.array(assetRowSchema),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive().max(200),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
}).transform(({ data, ...pagination }) => ({ rows: data, ...pagination }));

const statusCountsSchema = z.array(z.object({
  status: z.enum(ASSET_STATUSES),
  count: z.number().int().nonnegative(),
})).length(ASSET_STATUSES.length).refine((entries) => new Set(entries.map((entry) => entry.status)).size === ASSET_STATUSES.length)
  .transform((entries): Partial<Record<AssetStatus, number>> => Object.fromEntries(entries.map((entry) => [entry.status, entry.count])));

export const assetSummarySchema = z.object({
  byStatus: statusCountsSchema,
  unmapped: z.number().int().nonnegative(),
  // Only adds the change from last month, so a missing or malformed one must not fail the counts.
  lastMonth: z.object({ byStatus: statusCountsSchema }).nullish().catch(null),
}).transform(({ byStatus, unmapped, lastMonth }) => ({ counts: byStatus, unmapped, lastMonth: lastMonth?.byStatus ?? null }));

export const assetFiltersSchema = z.object({
  categories: z.array(referenceSchema),
  locations: z.array(referenceSchema),
  custodyTargets: z.array(custodySchema),
  statuses: z.array(z.enum(ASSET_STATUSES)),
  conditions: z.array(z.enum(ASSET_CONDITIONS)),
});

export type AssetListRow = z.infer<typeof assetRowSchema>;
export type AssetListData = z.infer<typeof assetListSchema>;
export type AssetSummaryData = z.infer<typeof assetSummarySchema>;
export type AssetFilterOptions = z.infer<typeof assetFiltersSchema>;
export type AssetReadResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; message: string };

export interface AssetsPageData {
  list: AssetReadResult<AssetListData>;
  summary: AssetReadResult<AssetSummaryData>;
  filters: AssetReadResult<AssetFilterOptions>;
}
