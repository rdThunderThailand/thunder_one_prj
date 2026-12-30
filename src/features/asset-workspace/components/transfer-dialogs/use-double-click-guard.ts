import { useCallback, useRef } from "react";

/** The usual time limit of a double click. */
const DOUBLE_CLICK_MS = 500;

/**
 * Another step has another height, so the second click of a double click lands on a button nobody has read yet,
 * or beside the dialog, which would close it and lose what was filled in.
 */
export function useDoubleClickGuard() {
  const changedAt = useRef(-Infinity);
  const stepChanged = useCallback(() => { changedAt.current = performance.now(); }, []);
  return {
    stepChanged,
    tooSoon: () => performance.now() - changedAt.current < DOUBLE_CLICK_MS,
  };
}
