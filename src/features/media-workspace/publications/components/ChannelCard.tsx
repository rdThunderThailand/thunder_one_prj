import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../delivery-copy";
import type { ChannelCategoryId, ChannelItem, ChannelStatus } from "../mock-data";
import { GroupModeTag, PickBox } from "./GroupPickParts";

const categoryLabel: Record<ChannelCategoryId, string> = {
  dooh: "DOOH",
  "in-store": "In-Store TV",
  online: "Online",
  social: "Social Media",
  others: "Other",
};

const statusDot: Record<ChannelStatus, string> = {
  online: "bg-success",
  warning: "bg-warning",
  offline: "bg-error",
};

const statusLabel: Record<ChannelStatus, string> = {
  online: "Online",
  warning: "Warning",
  offline: "Offline",
};

export function ChannelCard({
  channel,
  selected,
  viaGroupName,
  onToggle,
}: {
  channel: ChannelItem;
  selected: boolean;
  /** Set when a whole-Group pick reaches this Channel: the row shows tr("ผ่านกลุ่ม", "Via Group") (ADR 0136). */
  viaGroupName?: string;
  onToggle: () => void;
}) {
  const tr = trFor(useAppLocale());
  const viaTitle = tr(`เลือกมาจากทั้งกลุ่ม ${viaGroupName} · เอาติ๊กออก = แยกจอนี้ออกจากกลุ่ม`, `Picked with the whole Group ${viaGroupName} · untick to take this screen out of it`);
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 ${
        selected ? "border-primary/30 bg-accent ring-1 ring-primary" : "border-border hover:bg-muted"
      }`}
    >
      <PickBox
        checked={selected}
        title={viaGroupName ? viaTitle : selected ? tr("เอาจอนี้ออก", "Remove this screen") : tr("เลือกจอนี้", "Pick this screen")}
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-foreground">{channel.name}</p>
        <div className="flex min-w-0 items-center gap-1.5">
          {channel.groups?.map((group) => (
            <GroupModeTag
              key={group.id}
              mode={group.playback_mode}
              label={group.playback_mode === "synchronized" ? `${group.name} · Sync` : group.name}
            />
          ))}
          <p className="truncate text-xs text-muted-foreground">{channel.subLabel}</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 text-xs">
        {viaGroupName && (
          <span
            title={viaTitle}
            className="text-ui font-medium text-primary"
          >
            {tr("ผ่านกลุ่ม", "Via Group")}
          </span>
        )}
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <span className={`h-1.5 w-1.5 rounded-full ${statusDot[channel.status]}`} />
          <span className="sr-only">{statusLabel[channel.status]}</span>
        </span>
        {channel.resolution && <span className="text-muted-foreground">{channel.resolution}</span>}
      </div>
    </button>
  );
}

export { categoryLabel };
