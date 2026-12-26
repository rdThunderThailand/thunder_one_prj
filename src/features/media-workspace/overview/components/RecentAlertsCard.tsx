import Link from "next/link";
import {
  ArrowRightIcon as ArrowRight,
  CheckCircleIcon as CheckCircle2,
  MonitorIcon as Monitor,
  WarningTriangleIcon as TriangleAlert,
  XCircleIcon as XCircle,
} from "@/components/ui/icons";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { mediaStatus } from "@/features/media-workspace/media-status";
import { channelTypeLabel, findChannelAttention, formatChannelLastSeen, type ChannelListItem } from "@/features/media-workspace/channels";

const ALERT_STYLE = {
  no_player: { Icon: Monitor, className: "bg-muted text-muted-foreground" },
  offline: { Icon: XCircle, className: "bg-error-muted text-error" },
  warning: { Icon: TriangleAlert, className: "bg-warning-muted text-warning" },
};

export function RecentAlertsCard({ channels, loadFailed }: { channels: ChannelListItem[] | null; loadFailed: boolean }) {
  const attention = channels ? findChannelAttention(channels).slice(0, 4) : [];

  return (
    <Card className="flex h-[240px] flex-col overflow-hidden rounded-xl border-border p-4 shadow-panel transition-[box-shadow,border-color] duration-200 hover:border-foreground/20 hover:shadow-float">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-ui font-extrabold uppercase tracking-[0.08em] text-foreground">Needs Attention</h2>
        <Link href="/media-workspace/channels?q=attention" className="flex items-center gap-1 text-2xs font-semibold text-primary hover:underline">
          View all alerts
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
      {loadFailed ? <p className="py-8 text-center text-xs text-error">Could not load channel health</p> : channels === null ? <div className="space-y-2">{Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-9 w-full" />)}</div> : attention.length === 0 ? <div className="flex flex-1 flex-col items-center justify-center gap-2 py-8 text-center"><CheckCircle2 className="h-6 w-6 text-success" /><p className="text-xs font-medium text-foreground">All devices are healthy</p></div> : (
        <ul className="flex min-h-0 flex-1 flex-col divide-y divide-border overflow-hidden">
          {attention.map(({ channel, device }) => {
            const { Icon, className } = ALERT_STYLE[device === null ? "no_player" : device.health === "offline" ? "offline" : "warning"];
            const lastSeen = device && formatChannelLastSeen(device.last_heartbeat_at).replace(/^Last seen /, "");
            return (
              <li key={channel.id}>
                <Link
                  href={`/media-workspace/channels/${channel.id}/edit`}
                  aria-label={`Open ${channel.name}`}
                  className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-md py-2 transition-colors hover:bg-muted/60"
                >
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${className}`}>
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-ui font-semibold leading-4 text-foreground">{device ? `${channel.name} · ${device.name}` : channel.name}</span>
                    <span className="mt-0.5 block truncate text-2xs leading-3 text-muted-foreground">{device ? `Player ${mediaStatus(device.health).label}` : mediaStatus("no_player").label}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    {lastSeen && <span className="text-2xs text-muted-foreground">{lastSeen}</span>}
                    <span className="rounded-full border border-border px-2 py-0.5 text-3xs font-semibold text-muted-foreground">{channelTypeLabel(channel)}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
