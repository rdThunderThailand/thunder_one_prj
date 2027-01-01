import { Suspense, type ReactNode } from "react";
import type { HomeView, Zone, ZoneSource } from "../home-model";
import { SectionHeader } from "./HomeParts";
import { ActivitySection, BriefSection, KpiSection, NewsSection, WorkloadSection, WorkspaceSection } from "./HomeZones";

type RenderZone<T> = (zone: Zone<T>) => ReactNode;

async function Resolved<T>({ source, render }: { source: Promise<Zone<T>>; render: RenderZone<T> }) {
  return render(await source);
}

/** Renders a zone now, or its skeleton until its promise settles, without holding up the others. */
function Streamed<T>({ source, render }: { source: ZoneSource<T>; render: RenderZone<T> }) {
  if (!(source instanceof Promise)) return render(source);
  return (
    <Suspense fallback={render({ status: "loading" })}>
      <Resolved source={source} render={render} />
    </Suspense>
  );
}

/** The one home template: every persona is a different `HomeView`, not a different page. */
export function PlatformHome({ view }: { view: HomeView }) {
  const { greeting, brief, kpis, workspaces, side, news } = view;

  return (
    <div className="@container">
      <div className="flex flex-col gap-6 @min-[880px]:flex-row @min-[880px]:items-start">
        <div className="@container/main min-w-0 flex-1">
          <div className="flex flex-col gap-5">
            <header className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <h1 className="figma-heading text-foreground">{greeting.title}</h1>
                <p className="figma-body-sm figma-snap mt-0.5 text-muted-foreground">{greeting.subtitle}</p>
              </div>
              <span className="figma-label figma-snap-box flex h-[22px] shrink-0 items-center rounded-md border border-border bg-secondary px-2.5 text-secondary-foreground">
                {greeting.badge}
              </span>
            </header>

            <Streamed
              source={brief.zone}
              render={(zone) => <BriefSection title={brief.title} actions={brief.actions} zone={zone} />}
            />

            <section className="flex flex-col gap-3">
              <SectionHeader heading={kpis.heading} />
              <Streamed source={kpis.zone} render={(zone) => <KpiSection zone={zone} />} />
            </section>

            <section className="flex flex-col gap-3">
              <SectionHeader heading={workspaces.heading} />
              <Streamed source={workspaces.zone} render={(zone) => <WorkspaceSection zone={zone} />} />
            </section>
          </div>
        </div>

        <aside className="flex w-full shrink-0 flex-col gap-4 @min-[880px]:w-[304px]">
          {side.kind === "activity" ? (
            <Streamed source={side.zone} render={(zone) => <ActivitySection heading={side.heading} zone={zone} />} />
          ) : (
            <Streamed source={side.zone} render={(zone) => <WorkloadSection heading={side.heading} zone={zone} />} />
          )}
          <Streamed source={news.zone} render={(zone) => <NewsSection heading={news.heading} zone={zone} />} />
        </aside>
      </div>
    </div>
  );
}
