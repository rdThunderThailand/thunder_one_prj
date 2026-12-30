import { useEffect, useEffectEvent, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/lovable/button";
import { Input } from "@/components/ui/lovable/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/lovable/popover";
import { FilterIcon, RefreshIcon, SearchIcon } from "@/components/ui/icons";
import type { AssetFilterOptions, AssetReadResult } from "../../services/assets-list-types";
import type { AssetsListUrlState } from "../../hooks/use-assets-list-url";
import { ASSET_SEARCH_MAX_LENGTH } from "../../services/assets-list-query";
import { AssetsFilterSelect, FILTERS_EN, type AssetsFiltersText } from "./AssetsFilterSelect";

// Two filters share a row on a phone.
const PHONE = "max-sm:w-auto max-sm:flex-[1_0_8rem]";

export function AssetsFilters({ result, url, selectedCategory, showClear = true, text = FILTERS_EN, bar }: {
  result: AssetReadResult<AssetFilterOptions> | null;
  url: AssetsListUrlState;
  selectedCategory?: { id: string; name: string };
  /** The Assets page shows Clear only while a filter is applied. */
  showClear?: boolean;
  text?: AssetsFiltersText;
  /** Assets page: one row that wraps. Beside the folder panel (1024px) the filter its open tab covers (`hidden`) moves into the Filters button. */
  bar?: { hidden: "category" | "location"; queue: ReactNode; trailing: ReactNode };
}) {
  const currentSearch = url.get("q") ?? "";
  const [input, setInput] = useState({ source: currentSearch, draft: currentSearch, submitted: undefined as string | undefined });
  // Keep newer typing when our search completes; restore the URL value on Back/Forward.
  if (input.source !== currentSearch) {
    setInput({
      source: currentSearch,
      draft: input.submitted === currentSearch ? input.draft : currentSearch,
      submitted: undefined,
    });
  }
  const search = input.draft;
  function applySearch(value: string) {
    setInput((previous) => ({ ...previous, submitted: value }));
    url.set({ q: value || undefined });
  }
  const submitSearch = useEffectEvent(applySearch);
  useEffect(() => {
    if (search.trim() === currentSearch || url.isPending) return;
    const timer = setTimeout(() => submitSearch(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search, currentSearch, url.isPending]);

  const options = result?.ok ? result.data : null;
  const pending = url.isPending || !options;
  const named = (value: string) => text.values[value] ?? value;
  const custody = url.get("custody_id") ? `${url.get("custody_type")}:${url.get("custody_id")}` : url.get("custody_type") ?? "";
  const references = (items: { id: string; name: string | null }[]) => items.map((item) => ({
    value: item.id, label: item.name || text.unnamed(item.id),
  }));
  const categories = references(options?.categories ?? []);
  if (selectedCategory && !categories.some((category) => category.value === selectedCategory.id)) {
    categories.push({ value: selectedCategory.id, label: selectedCategory.name });
  }
  const categoryOptions = categories.map((category) => ({
    ...category,
    label: category.value === url.get("category_id") && url.get("include_child_categories") === "true"
      ? text.withChildren(category.label) : category.label,
  }));

  const custodyOptions = (options?.custodyTargets ?? []).map((target) => ({ value: `${target.type}:${target.id}`, label: `${target.name || target.id} (${target.type === "person" ? text.person : text.orgUnit})` }));
  const categoryId = url.get("category_id");
  const locationId = url.get("location_id");
  const status = url.get("status");
  const condition = url.get("condition");
  const waiting = (["return_requested", "return_recalled"] as const).find((key) => url.get(key));
  const moreCount = [condition, waiting].filter(Boolean).length;

  const categorySelect = (width?: string) => (
    <AssetsFilterSelect
      label={text.category}
      allLabel={text.allCategories}
      currentLabel={text.current}
      value={categoryId ?? ""}
      options={categoryOptions}
      pending={pending}
      onChange={(value) => url.set({ category_id: value, include_child_categories: undefined })}
      bar={width}
    />
  );
  const locationSelect = (width?: string) => (
    <AssetsFilterSelect
      label={text.location}
      allLabel={text.allLocations}
      currentLabel={text.current}
      value={locationId ?? ""}
      options={references(options?.locations ?? [])}
      pending={pending}
      onChange={(value) => url.set({ location_id: value })}
      bar={width}
    />
  );
  const statusSelect = (width?: string) => (
    <AssetsFilterSelect
      label={text.status}
      allLabel={text.allStatuses}
      currentLabel={text.current}
      value={status ?? ""}
      options={(options?.statuses ?? []).map((value) => ({ value, label: named(value) }))}
      pending={pending}
      onChange={(value) => url.set({ status: value })}
      bar={width}
    />
  );
  const custodianSelect = (width?: string) => (
    <AssetsFilterSelect
      label={text.custodian}
      allLabel={width ? `${text.custodian}: ${text.allCustodians}` : text.allCustodians}
      currentLabel={text.current}
      value={custody}
      options={custodyOptions}
      pending={pending}
      onChange={(value) => {
        const [type, id] = value?.split(":") ?? [];
        url.set({ custody_type: type, custody_id: id });
      }}
      bar={width}
    />
  );
  const searchForm = (
    <form
      role="search"
      className={bar ? "relative max-w-47 grow basis-42 max-sm:max-w-none max-sm:basis-full min-[1440px]:max-w-55" : "relative min-w-0 @min-2xl/asset-filters:col-span-2 @min-5xl/asset-filters:col-span-1"}
      onSubmit={(event) => { event.preventDefault(); applySearch(search.trim()); }}
    >
      <label htmlFor="assets-search" className="sr-only">{text.searchLabel}</label>
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted-foreground">
        <SearchIcon className="size-4" />
      </span>
      <Input
        id="assets-search"
        name="q"
        type="search"
        maxLength={ASSET_SEARCH_MAX_LENGTH}
        value={search}
        onChange={(event) => setInput((previous) => ({ ...previous, source: currentSearch, draft: event.target.value }))}
        placeholder={text.searchPlaceholder}
        className={bar ? "h-9 rounded-md pr-3 pl-9" : "h-10 pl-9 md:text-xs"}
      />
    </form>
  );
  const clearButton = showClear && (
    <Button variant="ghost" size="sm" className={bar ? "text-primary" : "h-10 text-primary"} onClick={url.clear}>
      <RefreshIcon aria-hidden="true" className="size-4" />
      {text.clear}
    </Button>
  );
  const folderFilter = bar && (bar.hidden === "category" ? categoryId : locationId);
  const moreFilters = (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className={bar ? "rounded-md" : "h-10"} disabled={pending && !bar}>
          <FilterIcon aria-hidden="true" className="size-4" />
          {text.more}
          {moreCount > 0 && <span className={folderFilter ? "lg:hidden" : undefined}>({moreCount})</span>}
          {folderFilter && <span className="max-lg:hidden">({moreCount + 1})</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" collisionPadding={12} className="w-72 max-w-[calc(100vw-2rem)] space-y-2 rounded-control p-3">
        {bar && <div className="max-lg:hidden">{bar.hidden === "category" ? categorySelect() : locationSelect()}</div>}
        <AssetsFilterSelect
          label={text.condition}
          allLabel={text.allConditions}
          currentLabel={text.current}
          value={condition ?? ""}
          options={(options?.conditions ?? []).map((value) => ({ value, label: named(value) }))}
          pending={pending}
          onChange={(value) => url.set({ condition: value })}
        />
        {bar && (
          <AssetsFilterSelect
            label={text.returning}
            allLabel={text.allReturning}
            currentLabel={text.waiting}
            value={waiting ?? ""}
            options={[{ value: "return_recalled", label: text.waitingHolder }, { value: "return_requested", label: text.waiting }]}
            pending={pending}
            onChange={(value) => url.set({ return_requested: undefined, return_recalled: undefined, ...(value && { [value]: "true" }) })}
          />
        )}
        {bar && clearButton}
      </PopoverContent>
    </Popover>
  );

  if (bar) {
    return (
      <section aria-label={text.section} className="flex min-w-0 flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-3 max-sm:[&_button]:h-10">
        {searchForm}
        {statusSelect(`w-30 ${PHONE}`)}
        {custodianSelect(`w-38 min-[1440px]:w-42 ${PHONE}`)}
        {categorySelect(`w-29 ${PHONE} ${bar.hidden === "category" ? "lg:hidden" : ""}`)}
        {locationSelect(`w-26 ${PHONE} ${bar.hidden === "location" ? "lg:hidden" : ""}`)}
        {moreFilters}
        {bar.queue}
        <div className="ml-auto flex min-w-0 items-center gap-2">{bar.trailing}</div>
      </section>
    );
  }

  return (
    <section aria-label={text.section} className="@container/asset-filters min-w-0 space-y-3">
      <div className="grid items-start gap-2 @min-2xl/asset-filters:grid-cols-[minmax(0,1fr)_auto] @min-5xl/asset-filters:grid-cols-[minmax(11rem,1.3fr)_minmax(0,4fr)_auto]">
        {searchForm}
        <div className="grid min-w-0 grid-cols-1 gap-2 @min-xs/asset-filters:grid-cols-2 @min-2xl/asset-filters:grid-cols-4">
          {categorySelect()}
          {locationSelect()}
          {statusSelect()}
          {custodianSelect()}
        </div>
        <div className="flex flex-wrap items-center gap-2 @min-2xl/asset-filters:justify-end">
          {moreFilters}
          {clearButton}
        </div>
      </div>
    </section>
  );
}
