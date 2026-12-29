"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { FilterIcon, RefreshIcon, SearchIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/lovable/button";
import { Input } from "@/components/ui/lovable/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/lovable/popover";
import { AssetsFilterSelect } from "../../components/assets-list/AssetsFilterSelect";
import { AssetsSortControl } from "../../components/assets-list/AssetsListToolbar";
import { TH_CONDITION, TH_FILTERS } from "../../components/assets-list/assets-th";
import type { ListUrlState } from "../../components/list-page/useListUrlState";
import { TH_STATUS } from "../../components/overview/overview-th";
import { ASSET_CONDITIONS } from "../../domain/asset-condition";
import { ASSET_SEARCH_MAX_LENGTH } from "../../services/assets-list-query";
import { MY_ASSET_STATUSES, myAssetStatus, type FilterChoice } from "./my-assets-query";

export type MyAssetChoices = { categories: FilterChoice[]; locations: FilterChoice[] };

/** Search, status and location in one bar; category and condition behind the filter button. */
export function MyAssetsFilters({ url, choices, loading }: { url: ListUrlState; choices: MyAssetChoices | null; loading: boolean }) {
  const category = url.get("category_id");
  const condition = url.get("condition");
  const more = [category, condition].filter(Boolean).length;
  const active = more > 0 || ["q", "status", "tab", "location_id"].some((key) => url.get(key));
  return (
    <section aria-label={TH_FILTERS.section} className="flex min-w-0 flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-3 max-sm:[&_button]:h-10">
      <SearchBox url={url} />
      <AssetsFilterSelect
        label={TH_FILTERS.status}
        allLabel={TH_FILTERS.allStatuses}
        currentLabel={TH_FILTERS.current}
        value={myAssetStatus(url.get) ?? ""}
        options={MY_ASSET_STATUSES.map((value) => ({ value, label: TH_STATUS[value] }))}
        pending={loading}
        onChange={(value) => url.set({ status: value, tab: undefined })}
        bar="w-30 max-sm:w-auto max-sm:flex-[1_0_8rem]"
      />
      <AssetsFilterSelect
        label={TH_FILTERS.location}
        allLabel={TH_FILTERS.allLocations}
        currentLabel={TH_FILTERS.current}
        value={url.get("location_id") ?? ""}
        options={choices?.locations ?? []}
        pending={loading}
        onChange={(value) => url.set({ location_id: value })}
        bar="w-30 max-sm:w-auto max-sm:flex-[1_0_8rem]"
      />
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className="rounded-md">
            <FilterIcon aria-hidden="true" className="size-4" />
            {TH_FILTERS.more}
            {more > 0 && <span>({more})</span>}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" collisionPadding={12} className="w-72 max-w-[calc(100vw-2rem)] space-y-2 rounded-control p-3">
          <AssetsFilterSelect
            label={TH_FILTERS.category}
            allLabel={TH_FILTERS.allCategories}
            currentLabel={TH_FILTERS.current}
            value={category ?? ""}
            options={choices?.categories ?? []}
            pending={loading}
            onChange={(value) => url.set({ category_id: value })}
          />
          <AssetsFilterSelect
            label={TH_FILTERS.condition}
            allLabel={TH_FILTERS.allConditions}
            currentLabel={TH_FILTERS.current}
            value={condition ?? ""}
            options={ASSET_CONDITIONS.map((value) => ({ value, label: TH_CONDITION[value] }))}
            pending={loading}
            onChange={(value) => url.set({ condition: value })}
          />
          {active && (
            <Button
              variant="ghost"
              size="sm"
              className="text-primary"
              onClick={() => url.set({ q: undefined, status: undefined, tab: undefined, location_id: undefined, category_id: undefined, condition: undefined })}
            >
              <RefreshIcon aria-hidden="true" className="size-4" />
              {TH_FILTERS.clear}
            </Button>
          )}
        </PopoverContent>
      </Popover>
      <div className="ml-auto flex min-w-0 items-center gap-2">
        <AssetsSortControl
          value={url.get("sort") === "status_since" ? "status_since" : "created_at"}
          pending={loading}
          onChange={(sort) => url.set({ sort: sort === "created_at" ? undefined : sort })}
        />
      </div>
    </section>
  );
}

/** Searches 350 ms after the last key, or on Enter. */
function SearchBox({ url }: { url: ListUrlState }) {
  const current = url.get("q") ?? "";
  const [input, setInput] = useState({ source: current, draft: current, submitted: undefined as string | undefined });
  // Keep newer typing when our search completes; Back and Forward restore the value of the URL.
  if (input.source !== current) {
    setInput({ source: current, draft: input.submitted === current ? input.draft : current, submitted: undefined });
  }
  function search(value: string) {
    setInput((previous) => ({ ...previous, submitted: value }));
    url.set({ q: value || undefined });
  }
  const submit = useEffectEvent(search);
  useEffect(() => {
    if (input.draft.trim() === current || url.isPending) return;
    const timer = setTimeout(() => submit(input.draft.trim()), 350);
    return () => clearTimeout(timer);
  }, [input.draft, current, url.isPending]);
  return (
    <form
      role="search"
      className="relative max-w-55 grow basis-42 max-sm:max-w-none max-sm:basis-full"
      onSubmit={(event) => { event.preventDefault(); search(input.draft.trim()); }}
    >
      <label htmlFor="my-assets-search" className="sr-only">{TH_FILTERS.searchLabel}</label>
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted-foreground">
        <SearchIcon className="size-4" />
      </span>
      <Input
        id="my-assets-search"
        type="search"
        maxLength={ASSET_SEARCH_MAX_LENGTH}
        value={input.draft}
        onChange={(event) => setInput((previous) => ({ ...previous, draft: event.target.value }))}
        placeholder={TH_FILTERS.searchPlaceholder}
        className="h-9 rounded-md pr-3 pl-9"
      />
    </form>
  );
}
