import { useState } from "react";
import { Button } from "@/components/ui/lovable/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/lovable/popover";
import { ChevronDownIcon } from "@/components/ui/icons";
import { isCalendarDate } from "../../domain/registration-warranty-dates";
import type { ListUrlState } from "../list-page/useListUrlState";
import { RegistrationDateField } from "../register-asset/RegistrationDateField";
import { TH_HISTORY, thRange } from "./history-th";

const incomplete = (value: string) => value !== "" && !isCalendarDate(value);

/** Applies both dates at once, so the list is read once and the URL only gets complete, ordered dates. */
export function AssetsHistoryDateRange({ url, className }: { url: ListUrlState; className: string }) {
  const from = url.get("date_from") ?? "";
  const to = url.get("date_to") ?? "";
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ from, to });
  const reversed = isCalendarDate(draft.from) && isCalendarDate(draft.to) && draft.from > draft.to;
  const blocked = reversed || incomplete(draft.from) || incomplete(draft.to);

  function apply(next: { from: string; to: string }) {
    setOpen(false);
    if (next.from !== from || next.to !== to) url.set({ date_from: next.from || undefined, date_to: next.to || undefined });
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setDraft({ from, to });
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          disabled={url.isPending}
          className={`h-9 min-w-0 justify-between gap-1 rounded-md border-border px-3 text-sm font-normal shadow-none ${className}`}
        >
          <span className="min-w-0 truncate">{TH_HISTORY.dateRange}: {thRange(from, to)}</span>
          <ChevronDownIcon aria-hidden="true" className="size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        collisionPadding={12}
        aria-label={TH_HISTORY.dateRange}
        className="w-[min(30rem,calc(100vw-2rem))] space-y-3 rounded-control p-4 motion-reduce:animate-none"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <RegistrationDateField
            name="history-from"
            label={TH_HISTORY.from}
            value={draft.from}
            onChange={(value) => setDraft((previous) => ({ ...previous, from: value }))}
            hint={TH_HISTORY.dateHint}
            error={incomplete(draft.from) ? TH_HISTORY.dateIncomplete : undefined}
          />
          <RegistrationDateField
            name="history-to"
            label={TH_HISTORY.to}
            value={draft.to}
            onChange={(value) => setDraft((previous) => ({ ...previous, to: value }))}
            hint={TH_HISTORY.dateHint}
            error={incomplete(draft.to) ? TH_HISTORY.dateIncomplete : reversed ? TH_HISTORY.dateReversed : undefined}
          />
        </div>
        <div className="flex items-center justify-between border-t border-border pt-3">
          <Button
            variant="ghost"
            size="sm"
            disabled={!from && !to && !draft.from && !draft.to}
            onClick={() => apply({ from: "", to: "" })}
          >
            {TH_HISTORY.clearDates}
          </Button>
          <Button variant="primary" size="sm" disabled={blocked} onClick={() => apply(draft)}>
            {TH_HISTORY.apply}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
