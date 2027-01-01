import Link from "next/link";
import { Inbox } from "lucide-react";
import { breakdown, type BreakdownInput, type BreakdownRow } from "../../domain/overview";
import { ErrorState } from "../states/ErrorState";
import { EmptyState } from "../states/states";
import { TotalDonut } from "../TotalDonut";
import { OverviewError } from "./OverviewError";

// Colours from Figma Overview (same in v3 and v4): one per donut slice; bars use blue for the top three and light blue for the
// next three. Grey for the Others and Unassigned buckets. Text classes painted through `currentColor`: the theme is `@theme inline`,
// so `var(--color-*)` is not emitted for the SVG fills.
const DONUT_RAMP = [
  "text-category-1",
  "text-category-2",
  "text-category-3",
  "text-category-4",
  "text-category-5",
  "text-category-6",
];
const BUCKET_COLOR = "text-t1-gray-500";

export function BreakdownBody({
  items,
  total,
  href,
  chart,
  restLabel,
  labels,
  compact = false,
}: {
  items: BreakdownInput[] | null;
  total: number;
  /** Drill-down link for a row; rows without one show plain text. */
  href?: (id: string) => string;
  chart: "donut" | "bars";
  /** Label for Total minus everything counted; default "Unassigned". */
  restLabel?: string;
  /** Overrides the English defaults, and with them the states use the Overview icons (Overview is Thai). */
  labels?: { others: string; assets: string; emptyTitle: string; emptyBody: string };
  /** Overview v4 card: 10px rows 22px apart, thicker bars, and the location bars show the count only. */
  compact?: boolean;
}) {
  if (!items) return labels ? <OverviewError /> : <ErrorState />;
  const rows = breakdown(items, total, restLabel, labels?.others);
  if (rows.length === 0) {
    return <EmptyState icon={labels && Inbox} title={labels?.emptyTitle ?? "No assets yet"} body={labels?.emptyBody ?? "Counts appear once assets are registered."} />;
  }

  const colorOf = (row: BreakdownRow, i: number) => {
    if (!row.id) return BUCKET_COLOR;
    if (chart === "donut") return DONUT_RAMP[i];
    return i < 3 ? "text-category-1" : "text-category-5";
  };
  const max = Math.max(...rows.map((r) => r.count));

  return (
    <div className={`flex flex-wrap items-center gap-y-3 ${compact ? "gap-x-3" : "gap-x-5"}`}>
      {chart === "donut" && (
        <TotalDonut
          segments={rows.map((row, i) => ({ label: row.label, value: row.count, color: "currentColor", colorClass: colorOf(row, i) }))}
          total={total}
          unit={labels?.assets ?? "Assets"}
        />
      )}
      <ul className={chart === "donut" ? `${compact ? "min-w-36" : "min-w-48"} flex-1` : compact ? "min-w-0 flex-1" : "min-w-0 flex-1 divide-y divide-border"}>
        {rows.map((row, i) => {
          const label = row.id && href ? (
            <Link
              href={href(row.id)}
              className="hover:underline"
            >
              {row.label}
            </Link>
          ) : (
            <span className={row.id ? undefined : "text-muted-foreground"}>{row.label}</span>
          );
          return (
            <li
              key={row.id ?? row.label}
              className={`flex items-center ${compact && chart === "donut" ? "gap-1.5" : "gap-2"} ${compact ? "py-0.5" : chart === "donut" ? "py-1" : "py-1.5"} ${compact ? "text-2xs leading-4.5" : chart === "donut" ? "text-xs" : "text-sm"}`}
            >
              {chart === "donut" && <span className={`h-2.5 w-2.5 shrink-0 rounded-full bg-current ${colorOf(row, i)}`} />}
              {/* Donut legend wraps long names (compact: one line, full name on hover); without room beside the chart it moves below. */}
              <span
                title={compact ? row.label : undefined}
                className={chart === "bars" ? "w-40 min-w-0 max-w-[40%] truncate" : compact ? "min-w-0 flex-1 truncate" : "min-w-0 flex-1 break-words leading-tight"}
              >
                {label}
              </span>
              {chart === "bars" && (
                <span className={`${compact ? "h-2" : "h-1.5"} flex-1 overflow-hidden rounded-full bg-muted`}>
                  <span
                    className={`block h-full rounded-full bg-current ${colorOf(row, i)}`}
                    style={{ width: `${(row.count / max) * 100}%` }}
                  />
                </span>
              )}
              <span className={`shrink-0 text-right tabular-nums text-foreground ${compact ? "font-semibold" : ""} ${chart === "donut" ? (compact ? "w-7" : "w-9") : compact ? "min-w-6" : "w-12"}`}>{row.count.toLocaleString()}</span>
              {(chart === "donut" || !compact) && (
                <span className={`shrink-0 text-right tabular-nums text-muted-foreground ${compact ? "w-8.5" : chart === "donut" ? "w-11" : "w-12"}`}>{row.percent}%</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
