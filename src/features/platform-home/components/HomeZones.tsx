// One component per zone. Each takes the zone in whatever state it is in.
import Link from "next/link";
import {
  CircleAlert,
  CircleCheck,
  CircleQuestionMark,
  FileText,
  LayoutGrid,
  Sparkles,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import type {
  ActivityItem,
  AlertItem,
  BriefCardContent,
  BriefContent,
  HomeTone,
  KpiItem,
  NewsItem,
  SectionHeading,
  WorkloadContent,
  WorkspaceItem,
  Zone,
} from "../home-model";
import { Card, CARD, ICONS, LoadingCard, LoadingRows, SectionHeader, StateMessage, ThaiText } from "./HomeParts";
import { RetryButton } from "./RetryButton";

const ALERT_STYLE: Record<AlertItem["tone"], { icon: LucideIcon; className: string }> = {
  error: { icon: CircleAlert, className: "bg-error-muted text-error" },
  warning: { icon: TriangleAlert, className: "bg-warning-muted text-warning" },
  info: { icon: CircleQuestionMark, className: "bg-accent text-primary" },
};

const ICON_TONE: Record<HomeTone, string> = {
  primary: "text-primary",
  warning: "text-warning",
  success: "text-success",
  error: "text-error",
  foreground: "text-foreground",
};

const ICON_ACCENT: Record<HomeTone, string> = {
  primary: "[&>:first-child]:stroke-primary",
  warning: "[&>:first-child]:stroke-warning",
  success: "[&>:first-child]:stroke-success",
  error: "[&>:first-child]:stroke-error",
  foreground: "[&>:first-child]:stroke-foreground",
};

function AlertRow({ item }: { item: AlertItem }) {
  const { icon: Icon, className } = ALERT_STYLE[item.tone];
  const content = (
    <>
      <span className={`flex size-7 shrink-0 items-center justify-center rounded-full ${className}`}>
        <Icon aria-hidden size={14} strokeWidth={2} />
      </span>
      <span className="flex h-8 min-w-0 flex-1 flex-col gap-0.5">
        <span className="figma-row-title truncate text-foreground">{item.title}</span>
        <span className="figma-micro truncate text-muted-foreground">{item.note}</span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        {item.time && <span className="figma-micro text-muted-foreground">{item.time}</span>}
        <span className="figma-tag rounded-full border border-border bg-card px-2 py-0.5 text-foreground">{item.tag}</span>
      </span>
    </>
  );
  const row = "flex items-center gap-3 rounded-md border-b border-border py-3";

  return (
    <li>
      {item.href === null ? (
        <div className={row}>{content}</div>
      ) : (
        <Link href={item.href} className={`${row} hover:bg-muted/50`}>
          {content}
        </Link>
      )}
    </li>
  );
}

function Brief({ title, brief }: { title: string; brief: BriefContent }) {
  return (
    <div className="min-w-0">
      <div className="flex h-6 items-center gap-2">
        <Sparkles aria-hidden size={16} strokeWidth={2} className="shrink-0 text-foreground" />
        <h2 className="figma-card-title min-w-0 flex-1 truncate text-card-foreground">{title}</h2>
        {brief.ai && (
          <span className="figma-label figma-snap-box flex h-[22px] shrink-0 items-center rounded-md bg-info-muted px-[11px] text-info">AI</span>
        )}
      </div>
      <ul className="mt-3 flex flex-col gap-3">
        {brief.points.map((point) => (
          <li key={point} className="figma-body relative pl-4 text-foreground">
            <span aria-hidden className="absolute left-px top-[9px] size-1.5 rounded-full bg-primary" />
            <ThaiText text={point} />
          </li>
        ))}
      </ul>
      <p className="figma-caption mt-3 text-muted-foreground">
        <ThaiText text={brief.footer} />
      </p>
    </div>
  );
}

export function BriefSection({
  title,
  actions: heading,
  zone,
}: {
  title: string;
  actions: SectionHeading;
  zone: Zone<BriefCardContent>;
}) {
  if (zone.status === "loading") return <LoadingCard label="กำลังโหลดสรุปวันนี้…" />;
  if (zone.status !== "ready") {
    return (
      <Card>
        <StateMessage
          title={zone.title}
          detail={zone.detail}
          icon={zone.status === "empty" ? CircleCheck : undefined}
          retry={zone.status === "error"}
        />
      </Card>
    );
  }
  const { brief, actions, actionCount } = zone.data;

  return (
    <Card>
      <div className="flex flex-col gap-5 @min-[600px]/main:flex-row @min-[800px]/main:gap-6">
        <div className="shrink-0 @min-[600px]/main:w-[248px] @min-[800px]/main:w-[296px]">
          {brief.status === "ready" && <Brief title={title} brief={brief.data} />}
          {brief.status === "loading" && <LoadingRows />}
          {(brief.status === "empty" || brief.status === "error") && (
            <StateMessage title={brief.title} detail={brief.detail} retry={brief.status === "error"} />
          )}
        </div>
        <div aria-hidden className="h-px shrink-0 bg-hairline @min-[600px]/main:h-auto @min-[600px]/main:w-px" />
        <div className="min-w-0 flex-1">
          <SectionHeader heading={heading} count={actionCount} />
          <div className="mt-3">
            {actions.status === "ready" && (
              <ul className="flex flex-col gap-1">
                {actions.data.map((item) => (
                  <AlertRow key={item.id} item={item} />
                ))}
              </ul>
            )}
            {actions.status === "loading" && <LoadingRows />}
            {actions.status === "empty" && (
              <StateMessage title={actions.title} detail={actions.detail} icon={CircleCheck} />
            )}
            {actions.status === "error" && <StateMessage title={actions.title} detail={actions.detail} retry />}
          </div>
        </div>
      </div>
    </Card>
  );
}

// Cards share the full row, so a user who may see fewer of them gets wider ones.
const KPI_COLUMNS = [
  "",
  "@min-[800px]/main:grid-cols-1",
  "@min-[800px]/main:grid-cols-2",
  "@min-[800px]/main:grid-cols-3",
  "@min-[800px]/main:grid-cols-4",
];
const WORKSPACE_COLUMNS = ["", "", "@min-[600px]/main:grid-cols-2", "@min-[600px]/main:grid-cols-3"];

function KpiCard({ kpi }: { kpi: KpiItem }) {
  const Icon = ICONS[kpi.icon];
  return (
    <li className={`${CARD} relative p-4 shadow-panel`}>
      <p className="figma-body-sm figma-snap font-medium! truncate pr-10 text-muted-foreground">{kpi.label}</p>
      <p className="figma-kpi mt-2 truncate text-foreground">{kpi.value ?? "—"}</p>
      <p className="figma-body-sm figma-snap mt-3 truncate text-muted-foreground">
        {kpi.detail}
        {kpi.failed && (
          <>
            {" · "}
            <RetryButton inline />
          </>
        )}
      </p>
      <span className="absolute right-4 top-4 flex size-8 items-center justify-center rounded-lg bg-muted">
        <Icon
          aria-hidden
          size={16}
          strokeWidth={2}
          className={`${ICON_TONE[kpi.tone]} ${kpi.accent ? ICON_ACCENT[kpi.accent] : ""}`}
        />
      </span>
    </li>
  );
}

export function KpiSection({ zone }: { zone: Zone<KpiItem[]> }) {
  if (zone.status === "loading") return <LoadingCard label="กำลังโหลดตัวชี้วัด…" />;
  if (zone.status !== "ready") {
    return (
      <Card>
        <StateMessage title={zone.title} detail={zone.detail} retry={zone.status === "error"} />
      </Card>
    );
  }
  return (
    <ul className={`grid grid-cols-2 gap-3 ${KPI_COLUMNS[Math.min(zone.data.length, 4)]}`}>
      {zone.data.map((kpi) => (
        <KpiCard key={kpi.id} kpi={kpi} />
      ))}
    </ul>
  );
}

export function WorkspaceSection({ zone }: { zone: Zone<WorkspaceItem[]> }) {
  if (zone.status === "loading") return <LoadingCard label="กำลังโหลดห้องทำงาน…" />;
  if (zone.status !== "ready") {
    return (
      <Card>
        <StateMessage
          title={zone.title}
          detail={zone.detail}
          icon={zone.status === "empty" ? LayoutGrid : undefined}
          retry={zone.status === "error"}
        />
      </Card>
    );
  }
  return (
    <ul className={`grid grid-cols-1 gap-4 ${WORKSPACE_COLUMNS[Math.min(zone.data.length, 3)]}`}>
      {zone.data.map((workspace) => {
        const Icon = ICONS[workspace.icon];
        return (
          <li key={workspace.id} className={`${CARD} flex items-center gap-3 py-4 pl-5 pr-4`}>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-foreground">
              <Icon aria-hidden size={16} strokeWidth={2} />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <h3 className="figma-card-title wrap-anywhere text-foreground">{workspace.name}</h3>
              <p className="figma-body-sm figma-snap text-muted-foreground">
                <ThaiText text={workspace.detail} />
              </p>
            </div>
            <Link
              href={workspace.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`เปิด ${workspace.name}`}
              className="figma-label figma-snap-box flex h-8 shrink-0 items-center rounded-md border border-border bg-card px-3 text-foreground hover:bg-muted"
            >
              เปิด
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function ActivitySection({ heading, zone }: { heading: SectionHeading; zone: Zone<ActivityItem[]> }) {
  return (
    <Card>
      <SectionHeader heading={heading} />
      <div className="mt-3">
        {zone.status === "loading" && <LoadingRows />}
        {zone.status === "empty" && <StateMessage title={zone.title} detail={zone.detail} icon={ICONS.activity} />}
        {zone.status === "error" && <StateMessage title={zone.title} detail={zone.detail} retry />}
        {zone.status === "ready" && (
          <ul className="flex flex-col gap-3">
            {zone.data.map((item) => {
              const Icon = ICONS[item.icon];
              return (
                <li key={item.id} className="flex items-center gap-3 px-1 py-1.5">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-accent text-primary">
                    <Icon aria-hidden size={16} strokeWidth={1.75} />
                  </span>
                  <span className="flex h-8 min-w-0 flex-1 flex-col gap-0.5">
                    <span className="figma-label figma-snap truncate text-foreground">{item.title}</span>
                    {item.detail && (
                      <span className="figma-caption truncate text-muted-foreground">{item.detail}</span>
                    )}
                  </span>
                  <span className="figma-caption shrink-0 text-muted-foreground">{item.time}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
  );
}

export function WorkloadSection({ heading, zone }: { heading: SectionHeading; zone: Zone<WorkloadContent> }) {
  return (
    <Card>
      <SectionHeader heading={heading} />
      <div className="mt-3">
        {zone.status === "loading" && <LoadingRows />}
        {zone.status === "empty" && <StateMessage title={zone.title} detail={zone.detail} icon={ICONS.users} />}
        {zone.status === "error" && <StateMessage title={zone.title} detail={zone.detail} retry />}
        {zone.status === "ready" && (
          <>
            <ul className="flex flex-col gap-3">
              {zone.data.rows.map((row) => (
                <li key={row.id} className="flex h-5 items-center gap-3">
                  <span className="figma-caption w-[120px] truncate text-foreground">{row.name}</span>
                  <span aria-hidden className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <span
                      className={`block h-full rounded-full ${row.tone === "warning" ? "bg-warning" : "bg-primary"}`}
                      style={{ width: `${row.percent}%` }}
                    />
                  </span>
                  <span className="figma-link w-7 text-right text-foreground">{row.count}</span>
                </li>
              ))}
            </ul>
            <p className="figma-caption mt-3 text-muted-foreground">{zone.data.footer}</p>
          </>
        )}
      </div>
    </Card>
  );
}

export function NewsSection({ heading, zone }: { heading: SectionHeading; zone: Zone<NewsItem[]> }) {
  return (
    <Card className="px-5 pb-3 pt-5">
      <SectionHeader heading={heading} />
      <div className="mt-1">
        {zone.status === "loading" && <LoadingRows />}
        {zone.status === "empty" && <StateMessage title={zone.title} detail={zone.detail} icon={FileText} />}
        {zone.status === "error" && <StateMessage title={zone.title} detail={zone.detail} retry />}
        {zone.status === "ready" && (
          <ul className="flex flex-col gap-1">
            {zone.data.map((item) => (
              <li key={item.id} className="flex flex-col gap-1 border-b border-hairline pb-[11px] pt-3">
                <span className="flex items-center gap-2">
                  <span className="figma-label figma-snap-box flex h-[22px] items-center rounded-md border border-border bg-secondary px-2.5 text-secondary-foreground">
                    {item.category}
                  </span>
                  <span className="figma-caption text-muted-foreground">{item.date}</span>
                </span>
                <span className="figma-news-title text-foreground">{item.title}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
