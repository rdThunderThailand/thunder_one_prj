// Asset Workspace Overview, Thai, v3 (CEO-approved 2026-12-22; Figma file Culktxz1s4AI85RjBvUhqw, section 236:1288).
// Scope in E:\ThunderOne\docs\asset-ws-overview-fe-checklist.md §1.
// Each widget gets its own data or `null` (Core failed) and renders its own error / empty state. Two page-wide
// states follow v3: no assets at all (frame D) and the asset counts failing (frame E, trigger: `statusCounts` is null).
// KPI "vs last month" shows once Core has last month's month-end rows. Connected Devices, Register Device and
// the device alert tab are Phase 2 (decision 2026-12-23).
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import {
  AssignmentIcon,
  BoxIcon,
  DisposeIcon,
  FilePlusIcon,
  PlusIcon,
  RetireIcon,
  ReturnIcon,
  ToolIcon,
  TransferIcon,
} from "@/components/ui/icons";
import { Button } from "@/components/ui/lovable/button";
import { attentionRows, kpiFromCounts, type AttentionRow, type BreakdownInput } from "../../domain/overview";
import { STATUS_TONE } from "../../domain/status-tone";
import type { ActivityEntry, LocationCount } from "../../services/asset-overview-api";
import type { AssetStatus } from "../../domain/asset-status";
import { IconChip } from "../IconChip";
import { ErrorState } from "../states/ErrorState";
import { EmptyState } from "../states/states";
import { Widget } from "../Widget";
import { AlertsPanel, type AlertItem } from "./AlertsPanel";
import { AssetMap } from "./AssetMap";
import { FilterableBreakdown } from "./FilterableBreakdown";
import { OverviewFrame } from "./OverviewFrame";
import { OverviewHeader, QUICK_ACTIONS } from "./OverviewHeader";
import { OverviewKpiRow, OverviewZeroKpiRow } from "./OverviewKpiRow";
import { thDate, thDateTime, thDaysInMaintenance, thDaysLeft, TH, TH_MAP, TH_REASON } from "./overview-th";

const BASE = "/asset-workspace";

export interface OverviewData {
  statusCounts: { now: Partial<Record<AssetStatus, number>>; lastMonth: Partial<Record<AssetStatus, number>> | null } | null;
  categories: BreakdownInput[] | null;
  locations: LocationCount[] | null;
  warranties: AttentionRow[] | null;
  maintenance: AttentionRow[] | null;
  activity: ActivityEntry[] | null;
}

export function OverviewPage({ data, updatedAt }: { data: OverviewData; updatedAt: string }) {
  // v3 frame E: without the asset counts there is no page to show, so one error card replaces the content.
  if (!data.statusCounts) {
    return (
      <OverviewFrame updatedAt={updatedAt}>
        <OverviewHeader />
        <Card className="p-4">
          <ErrorState
            title={TH.errorTitle}
            body={TH.errorBody}
            retryLabel={TH.retry}
          />
        </Card>
      </OverviewFrame>
    );
  }

  const kpi = kpiFromCounts(data.statusCounts.now, data.statusCounts.lastMonth);
  const total = kpi.total;

  // v3 frame D: no assets yet, so zero KPI cards and one empty card instead of empty widgets.
  if (total === 0) {
    return (
      <OverviewFrame updatedAt={updatedAt}>
        <OverviewHeader />
        <OverviewZeroKpiRow />
        <Card className="p-4">
          <EmptyState
            title={TH.emptyWorkspaceTitle}
            body={TH.emptyWorkspaceBody}
            action={
              <Button asChild>
                <Link href={`${BASE}/assets/register`}>
                  <PlusIcon className="h-4 w-4" />
                  {TH.registerFirst}
                </Link>
              </Button>
            }
          />
        </Card>
      </OverviewFrame>
    );
  }

  return (
    <OverviewFrame updatedAt={updatedAt}>
      <OverviewHeader />

      <OverviewKpiRow {...kpi} />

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
          title={TH.onMap}
          viewAll={`${BASE}/locations`}
          viewAllLabel={TH.viewAll}
        >
          {data.locations ? (
            <AssetMap
              locations={data.locations}
              labels={TH_MAP}
              className="h-44"
            />
          ) : (
            <ErrorState title={TH.widgetErrorTitle} retryLabel={TH.retry} />
          )}
        </Widget>
      </div>

      {/* From 1440px the table card is wider than the two lists (v3), so all five columns fit. */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3 min-[90rem]:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <Widget
          title={TH.needingAttention}
          viewAll={`${BASE}/lifecycle-warranty`}
          viewAllLabel={TH.viewAll}
        >
          <AttentionBody warranties={data.warranties} maintenance={data.maintenance} />
        </Widget>
        <Widget title={TH.recentActivities}>
          <ActivityBody entries={data.activity} />
        </Widget>
        <Widget
          title={TH.alerts}
          viewAll={`${BASE}/lifecycle-warranty`}
          viewAllLabel={TH.viewAll}
        >
          {data.warranties && data.maintenance ? (
            <AlertsPanel items={alertItems(data.warranties, data.maintenance)} />
          ) : (
            <ErrorState title={TH.widgetErrorTitle} retryLabel={TH.retry} />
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {QUICK_ACTIONS.map(({ label, href, Icon, primary }) => (
          <Link
            key={label}
            href={href}
          >
            <Card className="flex items-center gap-3 p-3 transition-colors hover:bg-muted">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-lg ${
                  primary ? "bg-primary text-primary-foreground" : "bg-accent text-primary"
                }`}
              >
                <Icon />
              </span>
              <span className="text-xs font-semibold text-primary">{label}</span>
            </Card>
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
      const left = Math.max(Math.ceil((Date.parse(row.date) - now) / DAY_MS), 0);
      return {
        key: `w-${row.assetId}`,
        kind: "Warranty" as const,
        title: `${row.assetName} ${TH.warrantyExpiring}`,
        detail: detail(row),
        href: `${BASE}/assets/${row.assetId}`,
        due: thDaysLeft(left),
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

// Activity icon and chip by Core's `audit_events.event_action`, glyphs from ADR 0098 §4. First matching prefix wins,
// so specific actions come before their group; an unknown action falls back to the box and never loses its row.
const CHIP = {
  blue: "bg-accent text-primary",
  green: "bg-success-muted text-t1-green-700",
  yellow: "bg-warning-muted text-t1-amber-700",
  neutral: "bg-muted text-muted-foreground",
};
const ACTIVITY_ICONS = [
  ["asset.create", FilePlusIcon, CHIP.blue],
  ["asset.custody.transfer", TransferIcon, CHIP.blue],
  ["asset.custody.return", ReturnIcon, CHIP.blue],
  ["asset.custody.", AssignmentIcon, CHIP.green],
  ["asset.location.", TransferIcon, CHIP.blue],
  ["asset.lifecycle.retire", RetireIcon, CHIP.neutral],
  ["asset.lifecycle.dispose", DisposeIcon, CHIP.neutral],
  ["asset.lifecycle.", ToolIcon, CHIP.yellow],
] as const;
const activityIcon = (action: string) => ACTIVITY_ICONS.find(([prefix]) => action.startsWith(prefix)) ?? ["", BoxIcon, CHIP.blue];

function AttentionBody({ warranties, maintenance }: { warranties: AttentionRow[] | null; maintenance: AttentionRow[] | null }) {
  // Either half failing is shown as an error: a partial list would read as "nothing else needs attention".
  if (!warranties || !maintenance) return <ErrorState title={TH.widgetErrorTitle} retryLabel={TH.retry} />;
  const rows = attentionRows(warranties, maintenance);
  if (rows.length === 0) return <EmptyState title={TH.nothingAttentionTitle} body={TH.nothingAttentionBody} />;

  // Columns drop by card width, not window width: below 1440px the card has no room for all five.
  return (
    <div className="@container">
      <table className="w-full text-2xs leading-4.5">
        <thead>
          <tr className="text-left text-muted-foreground">
            <th className="pb-2 pr-3 font-medium">{TH.colAsset}</th>
            <th className="hidden pb-2 pr-3 font-medium @min-[460px]:table-cell">{TH.colType}</th>
            <th className="pb-2 pr-3 font-medium">{TH.colStatus}</th>
            <th className="hidden pb-2 pr-3 font-medium @min-[360px]:table-cell">{TH.colLocation}</th>
            <th className="pb-2 text-right font-medium">{TH.colDue}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => (
            <tr key={`${row.reason}-${row.assetId}`}>
              <td className="py-2 pr-3">
                <div className="flex items-start gap-2">
                  <IconChip
                    icon={BoxIcon}
                    className={`@max-[460px]:hidden ${CHIP.neutral}`}
                  />
                  <div className="min-w-0">
                    <Link
                      href={`${BASE}/assets/${row.assetId}`}
                      className="line-clamp-2 break-words font-semibold text-foreground hover:underline"
                    >
                      {row.assetName}
                    </Link>
                    <span className="text-muted-foreground">
                      {row.assetTag}
                      {row.category && <span className="@min-[460px]:hidden"> · {row.category}</span>}
                    </span>
                  </div>
                </div>
              </td>
              <td className="hidden py-2 pr-3 text-muted-foreground @min-[460px]:table-cell">{row.category ?? "—"}</td>
              <td className="py-2 pr-3">
                <Badge
                  variant="pill"
                  color={row.reason === "In Maintenance" ? STATUS_TONE["In Maintenance"] : "yellow"}
                  className="whitespace-nowrap text-xs"
                >
                  {TH_REASON[row.reason]}
                </Badge>
              </td>
              <td className="hidden py-2 pr-3 text-muted-foreground @min-[360px]:table-cell">{row.location ?? "—"}</td>
              <td className="py-2 text-right tabular-nums text-muted-foreground">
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
  if (!entries) return <ErrorState title={TH.widgetErrorTitle} retryLabel={TH.retry} />;
  if (entries.length === 0) return <EmptyState title={TH.noActivityTitle} body={TH.noActivityBody} />;

  const now = new Date();
  return (
    <ul className="divide-y divide-border">
      {entries.map((entry) => {
        const [, Icon, chip] = activityIcon(entry.action);
        return (
          <li
            key={entry.id}
            className="flex items-start gap-3 py-2 text-2xs leading-4.5"
          >
            <IconChip
              icon={Icon}
              className={chip}
            />
            <div className="min-w-0 flex-1">
              <p
                className="truncate font-semibold text-foreground"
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
