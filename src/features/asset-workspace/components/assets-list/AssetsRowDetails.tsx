import { ASSET_STATUSES, type AssetStatus } from "../../domain/asset-status";
import { ASSET_CONDITIONS, type AssetCondition } from "../../domain/asset-condition";
import { Badge } from "@/components/ui/Badge";
import { STATUS_TONE } from "../../domain/status-tone";
import { ConditionBadge, StatusBadge } from "../StatusBadges";

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Bangkok" });
const timeFormat = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Bangkok" });

/** `withTime`: date with the time on a second line, as the PO Last Updated column. */
export function AssetsUpdatedAt({ value, withTime = false }: { value: string | null; withTime?: boolean }) {
  if (!value || !Number.isFinite(Date.parse(value))) return <span>—</span>;
  const date = new Date(value);
  return (
    <time dateTime={value} title={`${dateFormat.format(date)} ${timeFormat.format(date)} Asia/Bangkok`}>
      {dateFormat.format(date)}
      {withTime && (
        <span className="block text-2xs">
          {timeFormat.format(date)}
        </span>
      )}
    </time>
  );
}

/** `text`: the status names of a page that is not in English. `large`: the design's card label, with a dot. */
export function AssetsStatusValue({ value, text, large = false }: { value: string; text?: Record<AssetStatus, string>; large?: boolean }) {
  if (text && ASSET_STATUSES.includes(value as AssetStatus)) {
    return (
      <Badge
        color={STATUS_TONE[value as AssetStatus]}
        variant="pill"
        className={`font-semibold whitespace-nowrap ${large ? "h-6 gap-1.5 px-2.5 text-xs" : "h-5.5"}`}
      >
        {large && <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />}
        {text[value as AssetStatus]}
      </Badge>
    );
  }
  return ASSET_STATUSES.includes(value as AssetStatus)
    ? <StatusBadge status={value as AssetStatus} />
    : <span className="break-words text-muted-foreground">{value || "—"}</span>;
}

export function AssetsConditionValue({ value }: { value: string | null }) {
  return ASSET_CONDITIONS.includes(value as AssetCondition)
    ? <ConditionBadge condition={value as AssetCondition} />
    : <span className="break-words text-muted-foreground">{value || "—"}</span>;
}
