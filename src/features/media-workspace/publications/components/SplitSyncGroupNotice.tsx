import type { ChannelListItem } from "../../channels/types";
import { SPLIT_SYNC_OBLIGATIONS, splitSyncGroups, splitSyncGroupText } from "../split-sync-groups";
import type { TargetSelection } from "../target-picker";

/**
 * ADR 0074 §5 amendment 1: a Program may reach only part of a synchronized Group. Names each partly
 * reached Group and says what the operator must keep aligned. Advisory only; it never blocks Publish.
 * Pass the full Channel list: an inactive member still counts as missing.
 */
export function SplitSyncGroupNotice({
  channels,
  selection,
}: {
  channels: readonly ChannelListItem[];
  selection: TargetSelection;
}) {
  const splits = splitSyncGroups(channels, selection);
  if (splits.length === 0) return null;

  return (
    <div
      role="status"
      className="flex flex-col gap-2 rounded-lg bg-warning-muted px-4 py-3 text-sm text-warning"
    >
      {splits.map((split) => (
        <p key={split.groupId}>{splitSyncGroupText(split)}</p>
      ))}
      <p>{SPLIT_SYNC_OBLIGATIONS}</p>
    </div>
  );
}
