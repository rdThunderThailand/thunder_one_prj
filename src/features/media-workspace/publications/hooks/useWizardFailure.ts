"use client";

import { useCallback, useState } from "react";
import { keepApiError, type KeptError, type PublishCause } from "@/lib/api/api-error";
import { shellTr, type Tr, type Words } from "@/lib/shell-tr";

type Shown = { say: (tr: Tr) => string; cause: PublishCause | null };

/** What the wizard failed at. Kept raw and worded on render, so an open message follows the language switch. */
export function useWizardFailure(tr: Tr) {
  // `cause` rides with the message so the page can offer the fix (ADR 0114).
  const [shown, setShown] = useState<Shown | null>(null);
  // Named distinctly from the Schedule conflicts: this is the draft revision optimistic-lock
  // conflict (docs/adr/0003), a different domain entirely.
  const [conflict, setConflict] = useState<KeptError | null>(null);

  const clearError = useCallback(() => setShown(null), []);
  const clearRevisionConflict = useCallback(() => setConflict(null), []);
  const showRevisionConflict = useCallback((err: unknown) => setConflict(keepApiError(err, "")), []);
  const showMessage = useCallback((say: Shown["say"], cause: PublishCause | null = null) => setShown({ say, cause }), []);
  /**
   * Every failed save keeps its cause, so the fix shows beside it (ADR 0122 rule 17 amends ADR 0114 §5).
   * Null for a revision conflict: its banner already says it.
   */
  const showFailure = useCallback((err: unknown, fallback: Words) => {
    const kept = keepApiError(err, fallback);
    const failure = kept.say(shellTr);
    if (failure.kind === "conflict") return null;
    setShown({ say: (tr) => kept.say(tr).message, cause: failure.cause ?? null });
    return failure;
  }, []);

  return {
    error: shown?.say(tr) ?? null,
    errorCause: shown?.cause ?? null,
    revisionConflict: conflict?.say(tr).message ?? null,
    clearError,
    clearRevisionConflict,
    showRevisionConflict,
    showMessage,
    showFailure,
  };
}
