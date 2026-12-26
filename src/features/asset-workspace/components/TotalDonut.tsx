import type { ComponentProps } from "react";
import { DonutChart } from "@/components/ui/DonutChart";

/** 120px donut with the total and its unit in the middle. */
export function TotalDonut({
  total,
  unit,
  ...chart
}: { total: number; unit: string } & Pick<ComponentProps<typeof DonutChart>, "segments" | "seamless">) {
  return (
    <div className="relative shrink-0">
      <DonutChart
        {...chart}
        size={120}
        strokeWidth={22}
        // Above the centre label, so the hover tooltip is not covered by it.
        className="relative z-10"
      />
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold tabular-nums text-foreground">{total.toLocaleString()}</span>
        <span className="text-xs text-muted-foreground">{unit}</span>
      </div>
    </div>
  );
}
