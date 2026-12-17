import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../delivery-copy";
import { SYNC_PHASE_CHECKING, SYNC_PHASE_FAILED, syncPhaseView, type SyncPhaseRows } from "../sync-phase";

/**
 * ADR 0135 Part 2 on the publish confirmations: one line per Program that would play out of phase on a
 * split synchronized Group. Advisory only; a failed check says so and never blocks Publish.
 */
export function SyncPhaseNotice({
  state,
  zoneSeconds,
}: {
  state: SyncPhaseRows;
  /** This Program's Zone lengths; `undefined` while loading, null when unknown. */
  zoneSeconds: readonly number[] | null | undefined;
}) {
  const tr = trFor(useAppLocale());
  const view = syncPhaseView(state, zoneSeconds, undefined, tr);
  if (view === "failed") return <p className="text-sm text-muted-foreground">{tr(SYNC_PHASE_FAILED, "Could not check whether sync Group screens play in step. You can still publish.")}</p>;
  if (view === "checking") return <p className="text-sm text-muted-foreground">{tr(SYNC_PHASE_CHECKING, "Checking whether sync Group screens play in step…")}</p>;
  if (view.length === 0) return null;
  const lines = view;
  return (
    <ul className="flex flex-col gap-1.5 rounded-lg bg-warning-muted px-3 py-2 text-sm text-warning">
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}
