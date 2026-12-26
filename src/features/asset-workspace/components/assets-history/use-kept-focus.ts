import { useEffect, useRef, type FocusEvent } from "react";

/** Controls are disabled while the list reloads, which drops keyboard focus to the page. Puts it back when the reload ends. */
export function useKeptFocus(pending: boolean) {
  const last = useRef<{ target: HTMLElement; area: HTMLElement } | null>(null);
  useEffect(() => {
    if (pending || !last.current || document.activeElement !== document.body) return;
    const { target, area } = last.current;
    // Clear removes its own button, and Next is disabled on the last page: a neighbour that still works takes over.
    const next = target.isConnected && !target.matches(":disabled") ? target
      : (target.closest("nav") ?? area).querySelector<HTMLElement>("input, button:enabled");
    next?.focus({ preventScroll: true });
  }, [pending]);
  return (event: FocusEvent<HTMLElement>) => {
    // Popups are outside the area; focus belongs to the control that opened them.
    if (event.currentTarget.contains(event.target)) last.current = { target: event.target, area: event.currentTarget };
  };
}
