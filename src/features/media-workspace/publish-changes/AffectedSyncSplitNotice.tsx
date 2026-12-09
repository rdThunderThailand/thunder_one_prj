"use client";

import { useEffect, useState } from "react";
import { fetchChannels } from "../channels/services/channels-api";
import { fetchPublication } from "../publications/services/publications-api";
import { splitSyncGroups } from "../publications/split-sync-groups";
import { syncSplitNeutralLine } from "../publications/sync-phase";
import { selectionFromTargets } from "../publications/target-picker";
import type { AffectedProgram } from "./publish-changes-api";

/**
 * ADR 0135 Part 2, editor path: a Playlist / Layout edit changes loop length for every Program that uses it.
 * Names the ones that sit on a split synchronized Group. Neutral on purpose; any failure shows nothing.
 */
export function AffectedSyncSplitNotice({ programs }: { programs: AffectedProgram[] }) {
  const [lines, setLines] = useState<string[]>([]);
  // The editor reloads the list as the dialog opens; re-check when its Programs change.
  const programIds = programs.map((program) => program.id).join(",");

  useEffect(() => {
    let alive = true;
    Promise.all([fetchChannels(), Promise.all(programIds.split(",").filter(Boolean).map((id) => fetchPublication(id)))])
      .then(([channels, details]) => {
        if (!alive) return;
        setLines(
          details.flatMap((detail) => {
            const splits = splitSyncGroups(channels, selectionFromTargets(detail.publication_targets ?? []));
            return splits.length > 0 ? [syncSplitNeutralLine(detail.name, splits.map((split) => split.groupName))] : [];
          }),
        );
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [programIds]);

  if (lines.length === 0) return null;
  return (
    <ul className="space-y-1 text-sm text-muted-foreground">
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}
