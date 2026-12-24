"use client";

// Category / Location card with the v4 header filter (own card only, decision 2026-12-23): pick one group and the
// card shows that group against the rest of the Total; "all" shows the usual breakdown.
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/lovable/select";
import type { BreakdownInput } from "../../domain/overview";
import { Widget } from "../Widget";
import { BreakdownBody } from "./BreakdownBody";
import { TH, TH_BREAKDOWN } from "./overview-th";

// Radix Select does not accept an empty item value.
const ALL = "all";

export function FilterableBreakdown({
  title,
  items,
  total,
  hrefBase,
  chart,
  restLabel,
  allLabel,
}: {
  title: string;
  items: BreakdownInput[] | null;
  total: number;
  /** Drill-down link prefix; the group id is appended. A function cannot cross the server/client boundary. */
  hrefBase: string;
  chart: "donut" | "bars";
  restLabel: string;
  /** "หมวดหมู่ทั้งหมด" / "สถานที่ทั้งหมด" */
  allLabel: string;
}) {
  const [selected, setSelected] = useState(ALL);
  const choices = (items ?? []).filter((i) => i.count > 0);
  const picked = choices.find((i) => i.id === selected);

  return (
    <Widget
      density="chart"
      title={title}
      action={
        choices.length > 0 && (
          <Select
            value={picked ? selected : ALL}
            onValueChange={setSelected}
          >
            <SelectTrigger
              aria-label={allLabel}
              // Negative margin: the control is taller than the title, but the header keeps the other cards' height.
              className="-my-1 h-7 w-auto min-w-0 max-w-[50%] gap-1 rounded-md border-border bg-card py-1 pl-3 pr-2.5 text-xs font-normal leading-5 shadow-none *:last:hidden"
            >
              <SelectValue />
              {/* v4 chevron; the shared trigger's own one is last and hidden above. */}
              <ChevronDown className="size-4 text-muted-foreground" />
            </SelectTrigger>
            <SelectContent
              align="end"
              className="max-h-72"
            >
              <SelectItem
                value={ALL}
                className="text-xs"
              >
                {allLabel}
              </SelectItem>
              {choices.map((i) => (
                <SelectItem
                  key={i.id}
                  value={i.id}
                  className="text-xs"
                >
                  {i.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )
      }
    >
      <BreakdownBody
        items={picked ? [picked] : items}
        total={total}
        href={(id) => `${hrefBase}${id}`}
        chart={chart}
        restLabel={picked ? TH.others : restLabel}
        labels={TH_BREAKDOWN}
        compact
      />
    </Widget>
  );
}
