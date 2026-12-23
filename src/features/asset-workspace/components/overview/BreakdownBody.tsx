import Link from "next/link";
import { breakdown, type BreakdownInput, type BreakdownRow } from "../../domain/overview";
import { ErrorState } from "../states/ErrorState";
import { EmptyState } from "../states/states";
import { TotalDonut } from "../TotalDonut";

// Colours from Figma Overview v3: one per donut slice; bars use blue for the top three and light blue for the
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
  /** Overrides the English defaults (Overview is Thai). */
  labels?: { others: string; assets: string; emptyTitle: string; emptyBody: string; errorTitle: string; retry: string };
  /** Overview v3 card: 10px rows, and the location bars show the count only. */
  compact?: boolean;
}) {
  if (!items) return <ErrorState title={labels?.errorTitle} retryLabel={labels?.retry} />;
  const rows = breakdown(items, total, restLabel, labels?.others);
  if (rows.length === 0) {
    return <EmptyState title={labels?.emptyTitle ?? "No assets yet"} body={labels?.emptyBody ?? "Counts appear once assets are registered."} />;
  }

  const colorOf = (row: BreakdownRow, i: number) => {
    if (!row.id) return BUCKET_COLOR;
    if (chart === "donut") return DONUT_RAMP[i];
    return i < 3 ? "text-category-1" : "text-category-5";
  };
  const max = Math.max(...rows.map((r) => r.count));

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      {chart === "donut" && (
        <TotalDonut
          segments={rows.map((row, i) => ({ label: row.label, value: row.count, color: "currentColor", colorClass: colorOf(row, i) }))}
          total={total}
          unit={labels?.assets ?? "Assets"}
        />
      )}
      <ul className={chart === "donut" ? "min-w-48 flex-1" : "min-w-0 flex-1 divide-y divide-border"}>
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
              className={`flex items-center gap-2 ${chart === "donut" ? "py-1" : "py-1.5"} ${compact ? "text-2xs leading-4.5" : chart === "donut" ? "text-xs" : "text-sm"}`}
            >
              {chart === "donut" && <span className={`h-2.5 w-2.5 shrink-0 rounded-full bg-current ${colorOf(row, i)}`} />}
              {/* Donut legend wraps long names; under 12rem beside the chart it moves below the chart instead. */}
              <span className={chart === "bars" ? "w-40 min-w-0 max-w-[40%] truncate" : "min-w-0 flex-1 break-words leading-tight"}>{label}</span>
              {chart === "bars" && (
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <span
                    className={`block h-full rounded-full bg-current ${colorOf(row, i)}`}
                    style={{ width: `${(row.count / max) * 100}%` }}
                  />
                </span>
              )}
              <span className={`shrink-0 text-right tabular-nums text-foreground ${chart === "donut" ? "w-9" : "w-12"}`}>{row.count.toLocaleString()}</span>
              {(chart === "donut" || !compact) && (
                <span className={`shrink-0 text-right tabular-nums text-muted-foreground ${chart === "donut" ? "w-11" : "w-12"}`}>{row.percent}%</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
