import { useEffect, useEffectEvent, useState, type FocusEventHandler } from "react";
import { Button } from "@/components/ui/lovable/button";
import { Input } from "@/components/ui/lovable/input";
import { RefreshIcon, SearchIcon } from "@/components/ui/icons";
import { CUSTODIAN_HISTORY_KEYS } from "../../domain/assignment-history";
import { AssetsFilterSelect } from "../assets-list/AssetsFilterSelect";
import type { ListUrlState } from "../list-page/useListUrlState";
import { AssetsHistoryDateRange } from "./AssetsHistoryDateRange";
import { TH_EVENT, TH_HISTORY, type thCustodianFilter } from "./history-th";

// Two filters share a row on a phone. From 640px a filter starts at its smallest width and grows, so the bar wraps late.
const PHONE = "max-sm:w-auto max-sm:flex-[1_0_8rem]";

export function AssetsHistoryFilters({ url, custodian, custodianReady, onFocus }: {
  url: ListUrlState;
  custodian: ReturnType<typeof thCustodianFilter>;
  /** The names have loaded; without them there is nothing to choose from. */
  custodianReady: boolean;
  onFocus: FocusEventHandler<HTMLElement>;
}) {
  const current = url.get("q") ?? "";
  const [input, setInput] = useState({ source: current, draft: current, submitted: undefined as string | undefined });
  // Keep newer typing when our search completes; restore the URL value on Back/Forward.
  if (input.source !== current) {
    setInput({
      source: current,
      draft: input.submitted === current ? input.draft : current,
      submitted: undefined,
    });
  }
  const search = input.draft.trim();
  function applySearch() {
    if (search === current || url.isPending) return;
    setInput((previous) => ({ ...previous, submitted: search }));
    url.set({ q: search || undefined });
  }
  const applyTyped = useEffectEvent(applySearch);
  useEffect(() => {
    if (search === current || url.isPending) return;
    const timer = setTimeout(() => applyTyped(), 350);
    return () => clearTimeout(timer);
  }, [search, current, url.isPending]);

  return (
    <section
      aria-label={TH_HISTORY.filters}
      onFocus={onFocus}
      className="flex min-w-0 flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-3 max-sm:[&_button]:h-10"
    >
      <form
        role="search"
        className="relative max-sm:w-full sm:min-w-0 sm:max-w-70 sm:grow sm:basis-47"
        onSubmit={(event) => {
          event.preventDefault();
          applySearch();
        }}
      >
        <label htmlFor="assets-history-search" className="sr-only">{TH_HISTORY.searchLabel}</label>
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted-foreground">
          <SearchIcon className="size-4" />
        </span>
        <Input
          id="assets-history-search"
          name="q"
          type="search"
          maxLength={200}
          value={input.draft}
          onChange={(event) => setInput((previous) => ({ ...previous, draft: event.target.value }))}
          placeholder={TH_HISTORY.searchPlaceholder}
          className="h-9 rounded-md pr-3 pl-9"
        />
      </form>
      <AssetsHistoryDateRange url={url} className={PHONE} />
      <AssetsFilterSelect
        label={TH_HISTORY.eventType}
        allLabel={`${TH_HISTORY.eventType}: ${TH_HISTORY.all}`}
        currentLabel={url.get("event_type") ?? ""}
        value={url.get("event_type") ?? ""}
        options={Object.entries(TH_EVENT).map(([value, label]) => ({ value, label }))}
        pending={url.isPending}
        onChange={(value) => url.set({ event_type: value })}
        bar={`sm:min-w-0 sm:max-w-48 sm:grow sm:basis-42 ${PHONE}`}
      />
      <AssetsFilterSelect
        {...custodian}
        label={TH_HISTORY.custodian}
        allLabel={`${TH_HISTORY.custodian}: ${TH_HISTORY.all}`}
        pending={url.isPending || !custodianReady}
        onChange={(value) => {
          const [type, id] = value?.split(":") ?? [];
          url.set({ custody_type: type, custody_id: id });
        }}
        bar={`sm:min-w-0 sm:max-w-56 sm:grow sm:basis-44 ${PHONE}`}
      />
      {CUSTODIAN_HISTORY_KEYS.some((key) => url.get(key)) && (
        <Button
          variant="ghost"
          size="sm"
          className="text-primary"
          disabled={url.isPending}
          onClick={() => url.set(Object.fromEntries(CUSTODIAN_HISTORY_KEYS.map((key) => [key, undefined])))}
        >
          <RefreshIcon aria-hidden="true" className="size-4" />
          {TH_HISTORY.clear}
        </Button>
      )}
    </section>
  );
}
