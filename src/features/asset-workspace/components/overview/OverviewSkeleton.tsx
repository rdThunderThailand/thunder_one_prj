// Loading state (v4 frame B): the header stays; each card shows the shape of what loads in it, at about its loaded height.
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { LIST_ROW, OverviewFrame } from "./OverviewFrame";
import { OverviewHeader } from "./OverviewHeader";
import { KPI_ROW } from "./OverviewKpiRow";
import { TH } from "./overview-th";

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
        {rows(6).map((i) => (
          <Card
            key={i}
            data-kpi
            className="flex min-h-41 flex-col gap-3 p-4"
          >
            <div className="flex justify-between gap-2">
              <div className="space-y-3">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-7 w-14" />
              </div>
              <Skeleton className="h-8 w-8 rounded-lg" />
            </div>
            <Skeleton className="mt-2 h-2.5 w-4/5" />
            <Skeleton className="h-2.5 w-3/5" />
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Card className="min-h-61 px-3.5 py-3">
          <TitleLine filter />
          <div className="flex items-center gap-3">
            <Skeleton className="h-30 w-30 shrink-0 rounded-full" />
            <div className="flex-1 space-y-3">
              {rows(7).map((i) => (
                <Skeleton
                  key={i}
                  className={i % 2 ? "h-2.5 w-4/5" : "h-2.5 w-full"}
                />
              ))}
            </div>
          </div>
        </Card>
        <Card className="min-h-61 px-3.5 py-3">
          <TitleLine filter />
          <div className="space-y-3">
            {rows(7).map((i) => (
              <div
                key={i}
                className="flex gap-3"
              >
                <Skeleton className="h-2.5 w-24 shrink-0" />
                <div className="flex-1">
                  <Skeleton
                    className="h-2.5"
                    style={{ width: `${95 - i * 11}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
        <Card className="min-h-61 px-3.5 py-3">
          <TitleLine />
          <Skeleton className="h-41 w-full rounded-md" />
        </Card>
      </div>
      <div className={LIST_ROW}>
        <Card className="space-y-4 p-2">
          <TitleLine />
          {rows(6).map((i) => (
            <Skeleton
              key={i}
              className="h-7 w-full"
            />
          ))}
        </Card>
        {rows(2).map((i) => (
          <Card
            key={i}
            className="space-y-6 p-2"
          >
            <TitleLine />
            {rows(5).map((j) => (
              <div
                key={j}
                className="flex items-center gap-3"
              >
                <Skeleton className="h-7 w-7 shrink-0 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-2.5 w-11/12" />
                  <Skeleton className="h-2 w-3/5" />
                </div>
              </div>
            ))}
          </Card>
        ))}
      </div>
      <section className="space-y-2">
        <h2 className="text-sm font-bold text-foreground">{TH.quickActions}</h2>
        <Skeleton className="h-14.5 w-full rounded-lg" />
      </section>
    </OverviewFrame>
  );
}

function TitleLine({ filter = false }: { filter?: boolean }) {
  return (
    <div className="mb-2.5 flex h-7 items-center justify-between">
      <Skeleton className="h-3 w-32" />
      {filter && <Skeleton className="h-7 w-28 rounded-md" />}
    </div>
  );
}
