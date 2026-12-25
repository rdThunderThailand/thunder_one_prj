import {
  AssignmentIcon, BoxIcon, CheckCircleIcon, DisposeIcon, RetireIcon, ToolIcon,
} from "@/components/ui/icons";
import type { ReactNode } from "react";
import { StatTile } from "@/components/ui/StatTile";
import { ASSET_STATUSES } from "../../domain/asset-status";
import { STATUS_TONE, type StatusTone } from "../../domain/status-tone";
import type { AssetReadResult, AssetSummaryData } from "../../services/assets-list-types";
import { ErrorState } from "../states/ErrorState";
import { TH_STATUS } from "../overview/overview-th";
import { TH } from "./assets-th";

const summaryIcons = {
  Available: CheckCircleIcon, Assigned: AssignmentIcon, "In Maintenance": ToolIcon,
  Retired: RetireIcon, Disposed: DisposeIcon,
};
// StatTile colour per status tone, as the Overview KPI row (ADR 0098 §3).
const tileColor = {
  green: "emerald", blue: "blue", yellow: "amber", red: "red", zinc: "zinc",
} as const satisfies Record<StatusTone, string>;
const number = new Intl.NumberFormat("en-GB");
// Shorter tiles leave room for table rows on a laptop; labels stay on one line.
// Between 1280 and 1439px six tiles share about 1000px, so they are a little tighter.
const TILE = "items-center py-3 [&_p]:whitespace-nowrap xl:max-[1439px]:gap-2 xl:max-[1439px]:px-3 xl:max-[1439px]:[&_p]:text-xs";
// Match Overview's one-decimal percentages without adding a trailing zero.
const percentage = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });

/** FE 07: a tile filters the list by its status; the active tile or Total clears it. */
function TileButton({ pressed, onClick, children }: {
  pressed: boolean; onClick: () => void; children: ReactNode;
}) {
  return (
    <button type="button" aria-pressed={pressed} onClick={onClick} className="rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&>*]:h-full">
      {children}
    </button>
  );
}

export function AssetsSummary({ result, status, onStatus }: {
  result: AssetReadResult<AssetSummaryData>; status?: string; onStatus: (status: string | undefined) => void;
}) {
  const current = status;
  if (!result.ok) {
    return <ErrorState title={TH.totalsFailed} body={result.message} />;
  }

  return (
    <section aria-label={TH.totals} className="space-y-2">
      <div className="grid grid-cols-2 gap-3 @3xl:grid-cols-3 @5xl:grid-cols-6 xl:grid-cols-6!">
        <TileButton pressed={!status} onClick={() => onStatus(undefined)}>
          <StatTile
            label={TH.allAssets}
            value={number.format(result.data.total)}
            icon={<BoxIcon />}
            className={TILE}
          />
        </TileButton>
        {ASSET_STATUSES.map((status) => {
          const bucket = result.data.byStatus.find((entry) => entry.status === status);
          const Icon = summaryIcons[status];
          const active = status === current;
          return (
            <TileButton key={status} pressed={active} onClick={() => onStatus(active ? undefined : status)}>
              <StatTile
                label={TH_STATUS[status]}
                value={number.format(bucket?.count ?? 0)}
                hint={`${percentage.format(bucket?.percent ?? 0)}%`}
                color={tileColor[STATUS_TONE[status]]}
                icon={<Icon />}
                className={TILE}
              />
            </TileButton>
          );
        })}
      </div>
      {result.data.unmapped > 0 && (
        <p role="status" className="rounded-control bg-warning-muted p-3 text-xs text-foreground">
          {TH.unmapped(result.data.unmapped)}
        </p>
      )}
    </section>
  );
}
