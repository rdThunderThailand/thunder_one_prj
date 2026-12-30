import { useRef } from "react";
import { usePathname } from "next/navigation";
import { nextHistoryOp, type SequencerState } from "@/hooks/use-list-url-state";

/** Writes the search part of the URL. Typing in a search box leaves one Back step; `replace` leaves none. */
export function useCategoryUrlWrite() {
  const pathname = usePathname();
  const sequencer = useRef<SequencerState>({ mounted: true, inSearchRun: false });

  return function write(search: URLSearchParams, replace = false) {
    const current = window.location.search.slice(1);
    const next = search.toString();
    if (current === next) return;
    const history = nextHistoryOp(current, next, sequencer.current);
    sequencer.current = replace ? { mounted: true, inSearchRun: false } : history.state;
    const target = next ? `${pathname}?${next}` : pathname;
    window.history[replace || history.op === "replace" ? "replaceState" : "pushState"](null, "", target);
  };
}
