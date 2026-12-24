// Asset Workspace Overview, Thai, v4 (CEO-approved 2026-12-23; Figma file Culktxz1s4AI85RjBvUhqw, section 363:19782).
// Scope in E:\ThunderOne\docs\asset-ws-overview-fe-checklist.md §1.
// Each widget gets its own data or `null` (Core failed) and renders its own error / empty state. Two page-wide
// states follow v4: no assets at all (frame C) and the asset counts failing (frame D, trigger: `statusCounts` is null).
// KPI "vs last month" shows once Core has last month's month-end rows. Waiting for Core data: the Inspection alert tab
// and the status counts in the map popup. Recent Activities has no "view all" because no page lists all activity.
import Link from "next/link";
import { Archive, ChevronRight, FilePlus2, Inbox, Package, Plus, Settings2, ShieldCheck, Trash2, Undo2, Upload, UserCheck } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/lovable/button";
import { attentionRows, kpiFromCounts, type AttentionRow, type BreakdownInput, type WarrantyCounts } from "../../domain/overview";
import { STATUS_TONE, WARRANTY_TONE } from "../../domain/status-tone";
import type { ActivityEntry, LocationCount } from "../../services/asset-overview-api";
import type { AssetStatus } from "../../domain/asset-status";
import { IconChip } from "../IconChip";
import { EmptyState } from "../states/states";
import { Widget } from "../Widget";
import { AlertsPanel, type AlertItem } from "./AlertsPanel";
import { AssetMap } from "./AssetMap";
import { FilterableBreakdown } from "./FilterableBreakdown";
import { LIST_ROW, OverviewFrame } from "./OverviewFrame";
import { OverviewError } from "./OverviewError";
import { OverviewHeader, QUICK_ACTIONS } from "./OverviewHeader";
import { OverviewKpiRow, OverviewZeroKpiRow } from "./OverviewKpiRow";
import { thDate, thDateTime, thDaysAgo, thDaysInMaintenance, thDaysLeft, TH, TH_ACTIONS, TH_MAP, TH_REASON } from "./overview-th";

const BASE = "/asset-workspace";

/** The one card that replaces the widgets when there is nothing to show; it fills the page (v4). */
const STATE_CARD = "grid min-h-96 flex-1 place-items-center p-4";

export interface OverviewData {
  statusCounts: { now: Partial<Record<AssetStatus, number>>; lastMonth: Partial<Record<AssetStatus, number>> | null } | null;
  warrantyCounts: WarrantyCounts | null;
  categories: BreakdownInput[] | null;
  locations: LocationCount[] | null;
  /** Ended within the last 30 days or ending within the next 30. */
  warranties: AttentionRow[] | null;
  maintenance: AttentionRow[] | null;
  activity: ActivityEntry[] | null;
}

export function OverviewPage({ data, updatedAt }: { data: OverviewData; updatedAt: string }) {
  // v4 frame D: without the asset counts there is no page to show, so one error card replaces the content.
  if (!data.statusCounts) {
    return (
      <OverviewFrame updatedAt={updatedAt}>
        <OverviewHeader />
        <Card className={STATE_CARD}>
          <OverviewError
            title={TH.errorTitle}
            body={TH.errorBody}
          />
        </Card>
      </OverviewFrame>
    );
  }

  const kpi = kpiFromCounts(data.statusCounts.now, data.statusCounts.lastMonth);
  const total = kpi.total;

  // v4 frame C: no assets yet, so zero KPI cards and one empty card instead of empty widgets.
  if (total === 0) {
    return (
      <OverviewFrame updatedAt={updatedAt}>
        <OverviewHeader />
        <OverviewZeroKpiRow />
        <Card className={STATE_CARD}>
          <EmptyState
            icon={Inbox}
            title={TH.emptyWorkspaceTitle}
            body={TH.emptyWorkspaceBody}
            action={
              <div className="flex flex-wrap justify-center gap-3">
                <Button
                  asChild
                  className="h-10 px-4"
                >
                  <Link href={`${BASE}/assets/register`}>
                    <Plus className="h-4 w-4" />
                    {TH.addAsset}
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-10 px-4"
                >
                  <Link href={`${BASE}/assets/import`}>
                    <Upload className="h-4 w-4" />
                    {TH_ACTIONS.import}
                  </Link>
                </Button>
              </div>
            }
          />
        </Card>
        <QuickActions />
      </OverviewFrame>
    );
  }

  return (
    <OverviewFrame updatedAt={updatedAt}>
      <OverviewHeader />

      <OverviewKpiRow
        {...kpi}
        warranty={data.warrantyCounts}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <FilterableBreakdown
          title={TH.byCategory}
          items={data.categories}
          total={total}
          hrefBase={`${BASE}/assets?category_id=`}
          chart="donut"
          restLabel={TH.noCategory}
          allLabel={TH.allCategories}
        />
        <FilterableBreakdown
          title={TH.byLocation}
          items={data.locations}
          total={total}
          hrefBase={`${BASE}/assets?location_id=`}
          chart="bars"
          restLabel={TH.noLocation}
          allLabel={TH.allLocations}
        />
        <Widget
          density="chart"
          title={TH.onMap}
          viewAll={`${BASE}/locations`}
          viewAllLabel={TH.viewAll}
        >
          {data.locations ? (
            <AssetMap
              locations={data.locations}
              labels={TH_MAP}
              className="h-41"
            />
          ) : (
            <OverviewError />
          )}
        </Widget>
      </div>

      <div className={LIST_ROW}>
        <Widget
          density="list"
          title={TH.needingAttention}
          viewAll={`${BASE}/lifecycle-warranty`}
          viewAllLabel={TH.viewAll}
        >
          <AttentionBody warranties={data.warranties} maintenance={data.maintenance} />
        </Widget>
        <Widget
          density="list"
          title={TH.recentActivities}
        >
          <ActivityBody entries={data.activity} />
        </Widget>
        <Widget
          density="list"
          title={TH.alerts}
          viewAll={`${BASE}/lifecycle-warranty`}
          viewAllLabel={TH.viewAll}
        >
          {data.warranties && data.maintenance ? (
            <AlertsPanel items={alertItems(data.warranties, data.maintenance)} />
          ) : (
            <OverviewError />
          )}
        </Widget>
      </div>

      <QuickActions />
    </OverviewFrame>
  );
}

function QuickActions() {
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-bold text-foreground">{TH.quickActions}</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {QUICK_ACTIONS.map(({ label, href, Icon }) => (
          <Link
            key={label}
            href={href}
            className="flex items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:border-primary/30 hover:bg-accent"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-primary">
              <Icon className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1 text-sm leading-6 font-semibold text-foreground">{label}</span>
            <ChevronRight className="h-4 w-4 shrink-0" />
          </Link>
        ))}
      </div>
    </section>
  );
}

const DAY_MS = 86_400_000;

// Built on the server, so "today" is the request time; the client panel only switches tabs.
function alertItems(warranties: AttentionRow[], maintenance: AttentionRow[]): AlertItem[] {
  const now = Date.now();
  const detail = (row: AttentionRow) => [row.assetTag, row.location].filter(Boolean).join(" · ");
  return [
    ...warranties.map((row) => {
      const left = Math.ceil((Date.parse(row.date) - now) / DAY_MS);
      const urgent = row.reason === "Warranty expired";
      return {
        key: `w-${row.assetId}`,
        kind: "Warranty" as const,
        title: `${row.assetName} ${TH_REASON[row.reason]}`,
        detail: detail(row),
        href: `${BASE}/assets/${row.assetId}`,
        due: urgent ? thDaysAgo(Math.max(-left, 1)) : thDaysLeft(Math.max(left, 0)),
        urgent,
      };
    }),
    ...maintenance.map((row) => ({
      key: `m-${row.assetId}`,
      kind: "Maintenance" as const,
      title: `${row.assetName} อยู่ระหว่างซ่อมบำรุง`,
      detail: detail(row),
      href: `${BASE}/assets/${row.assetId}`,
      due: thDaysInMaintenance(Math.max(Math.floor((now - Date.parse(row.date)) / DAY_MS), 0)),
    })),
  ];
}

// Activity icon by Core's `audit_events.event_action`, Lucide icons as in v4, which has no return, retire or dispose example; every tile is blue. First matching
// prefix wins, so specific actions come before their group; an unknown action falls back to the box and never loses its row.
const ACTIVITY_ICONS = [
  ["asset.create", FilePlus2],
  ["asset.custody.transfer", Package],
  ["asset.custody.return", Undo2],
  ["asset.custody.", UserCheck],
  ["asset.location.", Package],
  ["asset.warranty.", ShieldCheck],
  ["asset.lifecycle.retire", Archive],
  ["asset.lifecycle.dispose", Trash2],
  ["asset.lifecycle.", Settings2],
] as const;
const activityIcon = (action: string) => ACTIVITY_ICONS.find(([prefix]) => action.startsWith(prefix))?.[1] ?? Package;

const REASON_ICON = {
  "Warranty expiring": Inbox,
  "Warranty expired": ShieldCheck,
  "In Maintenance": Settings2,
};

const REASON_TONE = {
  "Warranty expiring": WARRANTY_TONE["Expiring Soon"],
  "Warranty expired": WARRANTY_TONE.Expired,
  "In Maintenance": STATUS_TONE["In Maintenance"],
};

function AttentionBody({ warranties, maintenance }: { warranties: AttentionRow[] | null; maintenance: AttentionRow[] | null }) {
  // Either half failing is shown as an error: a partial list would read as "nothing else needs attention".
  if (!warranties || !maintenance) return <OverviewError />;
  const rows = attentionRows(warranties, maintenance);
  if (rows.length === 0) return <EmptyState icon={Inbox} title={TH.nothingAttentionTitle} body={TH.nothingAttentionBody} />;

  // Columns drop by card width, not window width: in a narrow card the type moves under the name. A click anywhere on a
  // row opens the asset (v4): the name link covers the whole row.
  return (
    <div className="@container overflow-hidden rounded-sm border border-border">
      <table className="w-full table-fixed text-2xs leading-4.5">
        <thead className="bg-surface-subtle">
          <tr className="text-left text-muted-foreground *:py-1.5 *:pr-1 *:font-semibold">
            <th className="pl-2">{TH.colAsset}</th>
            <th className="hidden w-17 @min-[460px]:table-cell">{TH.colType}</th>
            <th className="w-28.5">{TH.colStatus}</th>
            <th className="hidden w-19.5 @min-[400px]:table-cell">{TH.colLocation}</th>
            <th className="w-18">{TH.colDue}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={`${row.reason}-${row.assetId}`}
              className="relative border-t border-border-subtle transition-colors *:py-1.75 *:pr-1 hover:bg-muted/60"
            >
              <td className="pl-2">
                <div className="flex items-center gap-2">
                  <IconChip
                    icon={REASON_ICON[row.reason]}
                    className="mt-0 bg-surface-subtle text-muted-foreground"
                  />
                  <div className="min-w-0">
                    <Link
                      href={`${BASE}/assets/${row.assetId}`}
                      title={row.assetName}
                      className="block truncate font-semibold text-foreground after:absolute after:inset-0"
                    >
                      {row.assetName}
                    </Link>
                    <span className="block truncate text-muted-foreground">
                      {row.assetTag}
                      {row.category && <span className="@min-[460px]:hidden"> · {row.category}</span>}
                    </span>
                  </div>
                </div>
              </td>
              <td className="hidden truncate text-muted-foreground @min-[460px]:table-cell">{row.category ?? "—"}</td>
              <td>
                <Badge
                  variant="pill"
                  color={REASON_TONE[row.reason]}
                  className="gap-1.5 rounded-md px-2 text-xs leading-5 font-semibold whitespace-nowrap"
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-current"
                  />
                  {TH_REASON[row.reason]}
                </Badge>
              </td>
              <td className="hidden truncate text-foreground @min-[400px]:table-cell">{row.location ?? "—"}</td>
              <td className="tabular-nums text-muted-foreground">
                {/* Maintenance has no due date, only the day it started. */}
                {row.reason === "In Maintenance" && <span className="block">{TH.since}</span>}
                <span className="whitespace-nowrap">{thDate(row.date)}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ActivityBody({ entries }: { entries: ActivityEntry[] | null }) {
  if (!entries) return <OverviewError />;
  if (entries.length === 0) return <EmptyState icon={Inbox} title={TH.noActivityTitle} body={TH.noActivityBody} />;

  const now = new Date();
  return (
    <ul className="space-y-2">
      {entries.map((entry) => {
        return (
          <li
            key={entry.id}
            className="flex items-center gap-3 px-1 py-1.5 text-2xs leading-4.5"
          >
            <IconChip
              icon={activityIcon(entry.action)}
              className="mt-0 h-7 w-7 bg-accent text-primary"
            />
            <div className="min-w-0 flex-1">
              <p
                className="truncate text-xs leading-5 font-semibold text-foreground"
                title={entry.summary ?? entry.action}
              >
                {entry.summary ?? entry.action}
              </p>
              {entry.assetId && entry.assetName && (
                <Link
                  href={`${BASE}/assets/${entry.assetId}`}
                  className="block truncate text-muted-foreground hover:underline"
                >
                  {entry.assetName}
                </Link>
              )}
            </div>
            <div className="max-w-[40%] shrink-0 text-right text-muted-foreground">
              <p className="whitespace-nowrap tabular-nums">{thDateTime(entry.at, now)}</p>
              {entry.actorName && (
                <p
                  className="truncate"
                  title={entry.actorName}
                >
                  {entry.actorName}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
