import type { FocusEventHandler, ReactNode } from "react";
import { TH_HISTORY } from "./history-th";

/** The table card and the paging line under it. While the page fits the screen, only the card's rows scroll. */
export function AssetsHistoryResults({ busy, scrollKey, footer, onFocus, children }: {
  busy: boolean;
  /** A new value starts the rows at the top again. */
  scrollKey?: string;
  footer?: ReactNode;
  onFocus?: FocusEventHandler<HTMLElement>;
  children: ReactNode;
}) {
  return (
    <div
      data-assets-table
      onFocus={onFocus}
      className="@container/assets-results flex min-w-0 flex-col min-[60rem]:group-data-[bounded=true]/assets-workspace:min-h-0 min-[60rem]:group-data-[bounded=true]/assets-workspace:flex-1"
    >
      <div
        key={scrollKey}
        role="region"
        aria-label={TH_HISTORY.title}
        aria-busy={busy}
        tabIndex={0}
        className="relative min-w-0 overflow-x-auto rounded-lg border border-border bg-card shadow-panel transition-[box-shadow,border-color] duration-200 hover:border-foreground/20 hover:shadow-float focus-within:border-foreground/20 focus-within:shadow-float focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring min-[60rem]:group-data-[bounded=true]/assets-workspace:min-h-0 min-[60rem]:group-data-[bounded=true]/assets-workspace:overflow-y-auto min-[60rem]:group-data-[bounded=true]/assets-workspace:overscroll-contain"
      >
        {children}
      </div>
      {footer && <div data-assets-controls className="mt-auto shrink-0 pt-3">{footer}</div>}
    </div>
  );
}
