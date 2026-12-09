import {
  SYNC_PHASE_FAILED,
  syncPhaseLines,
  syncPhaseMismatches,
  type SyncPhaseRows,
} from "../sync-phase";

/**
 * ADR 0135 Part 2 on the publish confirmations: one line per Program that would play out of phase on a
 * split synchronized Group. Advisory only; a failed check says so and never blocks Publish.
 */
export function SyncPhaseNotice({
  state,
  zoneSeconds,
}: {
  state: SyncPhaseRows;
  /** This Program's Zone lengths; null while unknown. */
  zoneSeconds: readonly number[] | null;
}) {
  if (state.status === "failed") return <p className="text-sm text-muted-foreground">{SYNC_PHASE_FAILED}</p>;
  if (state.status !== "done") return null;

  const lines = syncPhaseLines(syncPhaseMismatches(state.self, zoneSeconds, state.rows));
  if (lines.length === 0) return null;
  return (
    <ul className="flex flex-col gap-1.5 rounded-lg bg-warning-muted px-3 py-2 text-sm text-warning">
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}
