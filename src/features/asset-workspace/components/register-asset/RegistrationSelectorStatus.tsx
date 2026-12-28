import { Button } from "@/components/ui/lovable/button";
import { LoadingState } from "../states/states";
import type { RegistrationSelector } from "../../hooks/use-registration-selector";
import { SpinnerIcon } from "@/components/ui/icons";

/** Words of a page that is not in English. Without it the status stays in English. */
export interface SelectorStatusText {
  loading: string; cancel: string; error: string; retry: string; noMatch: string; noChildren: string; empty: string; more: string;
}

export function RegistrationSelectorStatus({ selector, people = false, organizational = false, text }: {
  selector: RegistrationSelector; people?: boolean; organizational?: boolean; text?: SelectorStatusText;
}) {
  const noun = organizational ? "organizational units" : "references";
  return (
    <div className="space-y-3 text-xs leading-relaxed">
      {selector.busy && (
        <div className="space-y-3 rounded-control bg-muted p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p role="status" className="flex min-w-0 items-center gap-2 text-muted-foreground">
              <SpinnerIcon aria-hidden="true" className="size-4 shrink-0 animate-spin motion-reduce:animate-none" />
              {text?.loading ?? (people ? "Still searching eligible people…" : `Loading ${noun}…`)}
            </p>
            <Button variant="outline" size="sm" className="max-sm:h-10" onClick={selector.cancel}>
              {text?.cancel ?? "Cancel search"}
            </Button>
          </div>
          {!selector.items.length && (
            <div aria-hidden="true">
              <LoadingState rows={2} />
            </div>
          )}
        </div>
      )}
      {selector.error && (
        <div className="space-y-3 rounded-control bg-error-muted p-3 text-foreground">
          <p role="alert">{text?.error ?? selector.error}</p>
          <Button variant="outline" size="sm" className="max-sm:h-10" onClick={selector.more}>
            {text?.retry ?? "Retry search"}
          </Button>
        </div>
      )}
      {selector.finalEmpty && (
        <p role="status" className="rounded-control bg-muted p-3 text-muted-foreground">
          {selector.search.trim()
            ? text?.noMatch ?? `No matching ${noun}. Try another search.`
            : selector.trail.length
              ? text?.noChildren ?? `No child ${noun}. This parent can still be selected.`
              : text?.empty ?? `No eligible ${noun} are available.`}
        </p>
      )}
      {!selector.busy && !selector.error && selector.page?.hasMore && (
        <Button variant="outline" size="sm" className="max-sm:h-10" onClick={selector.more}>
          {text?.more ?? "Load more"}
        </Button>
      )}
    </div>
  );
}
