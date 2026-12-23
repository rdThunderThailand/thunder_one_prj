// Loading state (v3 frame C): header stays, then 5 KPI skeletons, 3 chart skeletons and 3 list skeletons.
// The sixth KPI skeleton returns with the Connected Devices card (Phase 2).
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { OverviewFrame } from "./OverviewFrame";
import { OverviewHeader } from "./OverviewHeader";
import { KPI_ROW } from "./OverviewKpiRow";

const rows = (n: number) => Array.from({ length: n }, (_, i) => i);

export function OverviewSkeleton() {
  return (
    <OverviewFrame>
      <span
        role="status"
        className="sr-only"
      >
        กำลังโหลด
      </span>
      <OverviewHeader />
      <div className={KPI_ROW}>
        {rows(5).map((i) => (
          <Card
            key={i}
            className="space-y-2 p-3"
          >
            <Skeleton className="h-3 w-21" />
            <Skeleton className="h-6.5 w-14" />
            <Skeleton className="h-2 w-full" />
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {rows(3).map((i) => (
          <Card
            key={i}
            className="space-y-3 p-4"
          >
            <Skeleton className="h-4 w-32" />
            {rows(5).map((j) => (
              <Skeleton
                key={j}
                className="h-3.5 w-full"
              />
            ))}
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3 min-[90rem]:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)_minmax(0,1fr)]">
        {rows(3).map((i) => (
          <Card
            key={i}
            className="space-y-3 p-4"
          >
            <Skeleton className="h-4 w-36" />
            {rows(5).map((j) => (
              <Skeleton
                key={j}
                className="h-8 w-full"
              />
            ))}
          </Card>
        ))}
      </div>
    </OverviewFrame>
  );
}
