import { Suspense, use, type ComponentType, type ReactNode } from "react";
import Link from "next/link";
import { Archive, Box, CircleCheck, ShieldCheck, UsersRound, Wrench } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { kpiFromCounts, warrantyKpi, type WarrantyCounts } from "../../domain/overview";
import { STATUS_TONE, TONE_ICON, TONE_SOFT, TONE_SOLID, WARRANTY_TONE } from "../../domain/status-tone";
import type { AssetReadResult, AssetSummaryData } from "../../services/assets-list-types";
import { ErrorState } from "../states/ErrorState";
import { Delta } from "../overview/OverviewKpiRow";
import { TH as TH_OVERVIEW, TH_STATUS } from "../overview/overview-th";
import {
  AssetsWarrantyTileLoading, SUMMARY_ROW, TILE, TILE_ICON, TILE_LINE, TILE_VALUE, WARRANTY_TILE, WARRANTY_TILE_ICON,
} from "./AssetsListLoading";
import { TH, TH_WARRANTY } from "./assets-th";

// The design's icons (Lucide).
const summaryIcons = {
  Available: CircleCheck, Assigned: UsersRound, "In Maintenance": Wrench, Retired: Archive,
};
// As the design: a rise is good news for these two and Total; for the others it stays grey.
const RISE = "text-t1-green-700";
const riseColor: Partial<Record<keyof typeof summaryIcons, string>> = { Available: RISE, Assigned: RISE };
const BRAND = "bg-accent text-primary";
const FOCUS = "rounded-lg text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [&>*]:h-full";
const NO_COUNTS = Promise.resolve(null);
const number = new Intl.NumberFormat("en-GB");
const percentage = new Intl.NumberFormat("en-GB", { style: "percent", maximumFractionDigits: 1 });

/** A tile filters the list by its status; the active tile or Total clears it. */
function StatusTile({ label, value, icon: Icon, chip, pressed, onClick, className = "", children }: {
  label: string; value: number; icon: ComponentType<{ className?: string }>; chip: string;
  pressed: boolean; onClick: () => void; className?: string; children: ReactNode;
}) {
  return (
    <button type="button" aria-pressed={pressed} onClick={onClick} className={`${FOCUS} ${className}`}>
      <Card className={TILE}>
        <span aria-hidden="true" className={`${TILE_ICON} ${chip}`}>
          <Icon className="size-3.25 min-[90rem]:size-5" />
        </span>
        <div className={`${TILE_LINE} self-stretch`}>
          <p className="font-semibold">{label}</p>
          <p className={TILE_VALUE}>{number.format(value)}</p>
          {children}
        </div>
      </Card>
    </button>
  );
}

function WarrantyTile({ counts }: { counts: Promise<WarrantyCounts | null> }) {
  const data = use(counts);
  const cover = data && warrantyKpi(data);
  const rows = cover ? [
    { status: "Active", label: TH_WARRANTY.Active, count: cover.active },
    { status: "Expiring Soon", label: TH_WARRANTY["Expiring Soon"], count: cover.expiring },
    { status: "Expired", label: TH_WARRANTY.Expired, count: cover.expired },
    // Not in the design; without it the rows do not add up to the total.
    ...(cover.none > 0 ? [{ status: "No Warranty", label: TH.noWarranty, count: cover.none } as const] : []),
  ] as const : [];
  return (
    <Card className={WARRANTY_TILE}>
      <span aria-hidden="true" className={`${WARRANTY_TILE_ICON} ${BRAND}`}>
        <ShieldCheck className="size-5" />
      </span>
      <div className={`${TILE_LINE} self-stretch`}>
        <p className="font-semibold">{TH_OVERVIEW.warrantyStatus}</p>
        <p className={TILE_VALUE}>{cover ? `${number.format(cover.covered)} / ${number.format(cover.total)}` : "—"}</p>
        <p>{cover ? percentage.format(cover.total && cover.covered / cover.total) : TH_OVERVIEW.widgetErrorTitle}</p>
      </div>
      {cover && (
        <ul className={`${TILE_LINE} ml-auto shrink-0 whitespace-nowrap`}>
          {rows.map((row) => (
            <li key={row.status} className="flex items-center gap-1.5">
              <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${TONE_SOLID[WARRANTY_TONE[row.status]]}`} />
              {row.label}
              <span className="ml-auto pl-1 font-semibold text-foreground">{number.format(row.count)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function AssetsSummary({ result, warranty = NO_COUNTS, status, onStatus }: {
  result: AssetReadResult<AssetSummaryData>; warranty?: Promise<WarrantyCounts | null>;
  status?: string; onStatus: (status: string | undefined) => void;
}) {
  if (!result.ok) {
    return <ErrorState title={TH.totalsFailed} body={result.message} />;
  }
  const { total, totalDelta, tiles } = kpiFromCounts(result.data.counts, result.data.lastMonth);

  return (
    <section aria-label={TH.totals} className="space-y-2">
      <div className={SUMMARY_ROW}>
        <StatusTile
          label={TH.allAssets}
          value={total}
          icon={Box}
          chip={BRAND}
          pressed={!status}
          onClick={() => onStatus(undefined)}
          className="max-sm:col-span-2"
        >
          <Delta delta={totalDelta} rise={RISE} />
        </StatusTile>
        {tiles.map((tile) => (
          <StatusTile
            key={tile.status}
            label={TH_STATUS[tile.status]}
            value={tile.count}
            icon={summaryIcons[tile.status]}
            chip={`${TONE_SOFT[STATUS_TONE[tile.status]]} ${TONE_ICON[STATUS_TONE[tile.status]]}`}
            pressed={tile.status === status}
            onClick={() => onStatus(tile.status === status ? undefined : tile.status)}
          >
            <p>{tile.percent}%</p>
            <Delta delta={tile.delta} rise={riseColor[tile.status]} />
          </StatusTile>
        ))}
        <Link href="/asset-workspace/lifecycle-warranty?tab=warranty" className={`${FOCUS} max-sm:col-span-2`}>
          <Suspense fallback={<AssetsWarrantyTileLoading />}>
            <WarrantyTile counts={warranty} />
          </Suspense>
        </Link>
      </div>
      {result.data.unmapped > 0 && (
        <p role="status" className="rounded-control bg-warning-muted p-3 text-xs text-foreground">
          {TH.unmapped(result.data.unmapped)}
        </p>
      )}
    </section>
  );
}
