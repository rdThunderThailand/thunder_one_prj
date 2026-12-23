// KPI row (v3 Row 1): icon tile 28px, label, value, share of Total, delta vs last month, share bar.
// Phase 2: the sixth card, Connected Devices, joins when Core has device data (decision 2026-12-23).
import Link from "next/link";
import type { ComponentType } from "react";
import { Card } from "@/components/ui/Card";
import { AssignmentIcon, BoxIcon, CheckCircleIcon, RetireIcon, ToolIcon } from "@/components/ui/icons";
import { ProgressBar } from "@/components/ui/ProgressBar";
import type { kpiFromCounts } from "../../domain/overview";
import { STATUS_TONE, type StatusTone } from "../../domain/status-tone";
import { deltaText, TH, TH_STATUS } from "./overview-th";

const BASE = "/asset-workspace";

// Grid / Breakpoints standard: 5 per row from 1440, 3 + 2 at 1280 with the second row filling the width, one on a phone.
export const KPI_ROW = "flex flex-wrap gap-4 *:grow *:basis-full sm:*:basis-2/5 md:*:basis-[30%] min-[90rem]:*:basis-0";

type Icon = ComponentType<{ className?: string }>;

// Tile colours follow the one status map (ADR 0098 §3).
const TONE_CLASS: Record<StatusTone, { chip: string; bar: "emerald" | "indigo" | "amber" | "red" }> = {
  green: { chip: "bg-success-muted text-t1-green-700", bar: "emerald" },
  blue: { chip: "bg-info-muted text-info", bar: "indigo" },
  yellow: { chip: "bg-warning-muted text-t1-amber-700", bar: "amber" },
  red: { chip: "bg-error-muted text-t1-red-700", bar: "red" },
  zinc: { chip: "bg-muted text-muted-foreground", bar: "indigo" },
};

// ADR 0098 §4 icon map; Available uses the platform success glyph.
const TILE_ICON = {
  Available: CheckCircleIcon,
  Assigned: AssignmentIcon,
  "In Maintenance": ToolIcon,
  Retired: RetireIcon,
} as const;

function KpiCard({
  label,
  value,
  icon: Icon,
  chip,
  percent,
  delta,
  bar,
}: {
  label: string;
  value: number;
  icon: Icon;
  chip: string;
  percent?: number;
  delta: string | undefined;
  bar?: "emerald" | "indigo" | "amber" | "red";
}) {
  return (
    <Card className="flex h-full flex-col gap-1.5 px-3 py-2.5">
      <div className="flex items-start gap-2">
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-sm ${chip}`}>
          <Icon className="h-3.75 w-3.75" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-2xs leading-4.5 font-semibold text-muted-foreground">{label}</p>
          <p className="mt-px text-2xl leading-9 font-bold tabular-nums text-foreground">{value.toLocaleString()}</p>
        </div>
      </div>
      <div className="space-y-0.5 text-2xs leading-4.5 font-semibold text-muted-foreground">
        {percent !== undefined && <p className="tabular-nums">{percent}%</p>}
        {delta && <p>{delta}</p>}
      </div>
      {bar && percent !== undefined && (
        <ProgressBar
          value={percent}
          color={bar}
          className="mt-auto h-1"
          aria-label={label}
        />
      )}
    </Card>
  );
}

export function OverviewKpiRow({ total, totalDelta, tiles }: ReturnType<typeof kpiFromCounts>) {
  return (
    <div className={KPI_ROW}>
      <Link
        href={`${BASE}/assets`}
        className="block"
      >
        <KpiCard
          label={TH.totalAssets}
          value={total}
          icon={BoxIcon}
          chip="bg-accent text-primary"
          delta={deltaText(totalDelta)}
        />
      </Link>
      {tiles.map((tile) => {
        const tone = TONE_CLASS[STATUS_TONE[tile.status]];
        return (
          <Link
            key={tile.status}
            href={`${BASE}/assets?status=${encodeURIComponent(tile.status)}`}
            className="block"
          >
            <KpiCard
              label={TH_STATUS[tile.status]}
              value={tile.count}
              icon={TILE_ICON[tile.status]}
              chip={tone.chip}
              percent={tile.percent}
              delta={deltaText(tile.delta)}
              bar={tone.bar}
            />
          </Link>
        );
      })}
    </div>
  );
}

/** Empty workspace: the same five cards at zero, no icon, no bar (v3 frame D). */
export function OverviewZeroKpiRow() {
  const labels = [TH.totalAssets, ...(["Available", "Assigned", "In Maintenance", "Retired"] as const).map((s) => TH_STATUS[s])];
  return (
    <div className={KPI_ROW}>
      {labels.map((label) => (
        <Card
          key={label}
          className="space-y-1 px-3 py-2.5"
        >
          <p className="text-xs leading-5 font-medium text-muted-foreground">{label}</p>
          <p className="text-2xl leading-9 font-bold tabular-nums text-muted-foreground">0</p>
          <p className="text-2xs leading-4.5 text-muted-foreground">0%</p>
        </Card>
      ))}
    </div>
  );
}
