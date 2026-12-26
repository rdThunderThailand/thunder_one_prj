// KPI row (v4 Row 1): label and value with a 32px icon tile on the right, then share of Total and delta vs last month.
// The sixth card is Warranty Status; it replaced Connected Devices (CEO decision 2026-12-23).
import Link from "next/link";
import type { ComponentType, ReactNode } from "react";
import { Archive, CircleCheck, Package, Settings2, ShieldCheck, UserCheck } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { warrantyKpi, type kpiFromCounts, type WarrantyCounts } from "../../domain/overview";
import { STATUS_TONE, TONE_ICON, TONE_SOFT } from "../../domain/status-tone";
import { deltaText, TH, TH_STATUS } from "./overview-th";

const BASE = "/asset-workspace";

// v4 spec: all six cards stay in one row from 1280px, at least 156px wide each.
export const KPI_ROW = "grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 xl:gap-2 min-[90rem]:gap-4";

// Figma v4 icons (Lucide).
const TILE_ICON = {
  Available: CircleCheck,
  Assigned: UserCheck,
  "In Maintenance": Settings2,
  Retired: Archive,
} as const;

const BRAND_CHIP = "bg-accent text-primary";
const statusChip = (status: keyof typeof TILE_ICON) => `${TONE_SOFT[STATUS_TONE[status]]} ${TONE_ICON[STATUS_TONE[status]]}`;

// v4 delta colours: a fall is red; a rise is green for Total and Available, blue for Assigned. A rise in
// Maintenance or Retired is not good news, so it stays grey.
const RISE_COLOR: Partial<Record<keyof typeof TILE_ICON, string>> = { Available: "text-t1-green-700", Assigned: "text-primary" };

export function Delta({ delta, rise }: { delta: number | null; rise?: string }) {
  const text = deltaText(delta);
  return text ? <p className={delta! < 0 ? "text-t1-red-700" : delta! > 0 ? rise : undefined}>{text}</p> : null;
}

function KpiCard({
  label,
  value,
  icon: Icon,
  chip,
  children,
}: {
  label: string;
  value: string;
  icon: ComponentType<{ className?: string }>;
  chip: string;
  children?: ReactNode;
}) {
  return (
    <Card
      data-kpi
      className="flex h-full min-h-41 flex-col gap-3 p-4 xl:max-[90rem]:px-3.5"
    >
      <div className="flex items-start justify-between gap-1">
        <div className="min-w-0">
          <p className="text-ui leading-5 font-semibold text-muted-foreground">{label}</p>
          <p className="mt-2 whitespace-nowrap text-2xl leading-9 font-bold tabular-nums text-foreground">{value}</p>
        </div>
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${chip}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="text-2xs leading-4.5 tabular-nums text-muted-foreground">{children}</div>
    </Card>
  );
}

export function OverviewKpiRow({
  total,
  totalDelta,
  tiles,
  warranty,
}: ReturnType<typeof kpiFromCounts> & { warranty: WarrantyCounts | null }) {
  const cover = warranty && warrantyKpi(warranty);
  return (
    <div className={KPI_ROW}>
      <Link href={`${BASE}/assets`}>
        <KpiCard
          label={TH.totalAssets}
          value={total.toLocaleString()}
          icon={Package}
          chip={BRAND_CHIP}
        >
          <Delta
            delta={totalDelta}
            rise="text-t1-green-700"
          />
        </KpiCard>
      </Link>
      {tiles.map((tile) => (
        <Link
          key={tile.status}
          href={`${BASE}/assets?status=${encodeURIComponent(tile.status)}`}
        >
          <KpiCard
            label={TH_STATUS[tile.status]}
            value={tile.count.toLocaleString()}
            icon={TILE_ICON[tile.status]}
            chip={statusChip(tile.status)}
          >
            <p>{tile.percent}%</p>
            <Delta
              delta={tile.delta}
              rise={RISE_COLOR[tile.status]}
            />
          </KpiCard>
        </Link>
      ))}
      <Link href={`${BASE}/lifecycle-warranty?tab=warranty`}>
        <KpiCard
          label={TH.warrantyStatus}
          value={cover ? `${cover.covered.toLocaleString()} / ${cover.total.toLocaleString()}` : "—"}
          icon={ShieldCheck}
          chip={BRAND_CHIP}
        >
          {cover ? (
            <>
              <p className="text-t1-green-700">{`${TH.warrantyActive} ${cover.active.toLocaleString()}`}</p>
              <p className="text-t1-amber-700">{`${TH.warrantySoon} ${cover.expiring.toLocaleString()}`}</p>
              <p className="text-t1-red-700">{`${TH.warrantyEnded} ${cover.expired.toLocaleString()}`}</p>
              {/* Not in v4; without it the lines do not add up to the total. */}
              {cover.none > 0 && <p>{`${TH.warrantyNone} ${cover.none.toLocaleString()}`}</p>}
            </>
          ) : (
            <p>{TH.widgetErrorTitle}</p>
          )}
        </KpiCard>
      </Link>
    </div>
  );
}

/** Empty workspace: the same six cards at zero, nothing under the value (v4 frame C). */
export function OverviewZeroKpiRow() {
  const cards = [
    { label: TH.totalAssets, icon: Package, chip: BRAND_CHIP },
    ...(["Available", "Assigned", "In Maintenance", "Retired"] as const).map((s) => ({
      label: TH_STATUS[s],
      icon: TILE_ICON[s],
      chip: statusChip(s),
    })),
    { label: TH.warrantyStatus, icon: ShieldCheck, chip: BRAND_CHIP },
  ];
  return (
    <div className={KPI_ROW}>
      {cards.map((card) => (
        <KpiCard
          key={card.label}
          value="0"
          {...card}
        />
      ))}
    </div>
  );
}
