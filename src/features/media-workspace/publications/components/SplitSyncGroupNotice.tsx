import type { ChannelListItem } from "../../channels/types";
import type { ZoneDuration } from "../content-info";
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
 */
export function SplitSyncGroupNotice({
  channels,
  selection,
  zones,
}: {
  channels: readonly ChannelListItem[];
  selection: TargetSelection;
  zones?: readonly ZoneDuration[] | null;
}) {
  const splits = splitSyncGroups(channels, selection);
  const unequal = unequalZoneSyncWarning(channels, selection, zones);
  if (splits.length === 0 && !unequal) return null;

  return (
    <div
      role="status"
      className="flex flex-col gap-2"
    >
      {splits.map((split) => (
        <p
          key={split.groupId}
          className="text-sm text-muted-foreground"
        >
          {splitSyncGroupText(split)}
        </p>
      ))}
      {unequal && (
        <p className="rounded-lg bg-warning-muted px-4 py-3 text-sm text-warning">
          {unequalZoneText(unequal)}
        </p>
      )}
    </div>
  );
}
