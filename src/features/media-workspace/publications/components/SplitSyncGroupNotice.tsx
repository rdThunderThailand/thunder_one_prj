import { useAppLocale } from "@/lib/use-app-locale";
import type { ChannelListItem } from "../../channels/types";
import type { ZoneDuration } from "../content-info";
import { trFor } from "../delivery-copy";
import {
  splitSyncGroups,
  splitSyncGroupText,
  unequalZoneSyncWarning,
  unequalZoneText,
} from "../split-sync-groups";
import type { TargetSelection } from "../target-picker";

/**
 * ADR 0135 Decision 3: one neutral line per synchronized Group this Program reaches only in part, and
 * a warning when a Layout's Zones differ in length on a synchronized Group. Advisory only; it never
 * blocks Publish. Pass the full Channel list: an inactive member still counts as missing.
 * ADR 0136: `onPickWholeGroup` adds a "เลือกครบกลุ่ม" button after a split line, for the Groups in
 * `pickableGroupIds`; `showSplits={false}` keeps only the Zone warning (the Groups tab words its own).
 */
export function SplitSyncGroupNotice({
  channels,
  selection,
  zones,
  showSplits = true,
  onPickWholeGroup,
  pickableGroupIds,
}: {
  channels: readonly ChannelListItem[];
  selection: TargetSelection;
  zones?: readonly ZoneDuration[] | null;
  showSplits?: boolean;
  onPickWholeGroup?: (groupId: string) => void;
  pickableGroupIds?: ReadonlySet<string>;
}) {
  const tr = trFor(useAppLocale());
  const splits = showSplits ? splitSyncGroups(channels, selection) : [];
  const unequal = unequalZoneSyncWarning(channels, selection, zones);
  if (splits.length === 0 && !unequal) return null;

  return (
    <div
      role="status"
      className="flex flex-col gap-2"
    >
      {splits.map((split) => (
        <div
          key={split.groupId}
          className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground"
        >
          <p>{splitSyncGroupText(split, tr)}</p>
          {onPickWholeGroup && pickableGroupIds?.has(split.groupId) && (
            <button
              type="button"
              title={tr(
                `เพิ่ม ${split.missing.join(", ")} แล้วนับเป็นทั้งกลุ่ม · จอจะเริ่มเล่นพร้อมกัน`,
                `Adds ${split.missing.join(", ")} and counts as the whole group · screens start together`,
              )}
              onClick={() => onPickWholeGroup(split.groupId)}
              className="rounded font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              {tr("เลือกครบกลุ่ม", "Pick the whole group")}
            </button>
          )}
        </div>
      ))}
      {unequal && (
        <p className="rounded-lg bg-warning-muted px-4 py-3 text-sm text-warning">
          {unequalZoneText(unequal, tr)}
        </p>
      )}
    </div>
  );
}
