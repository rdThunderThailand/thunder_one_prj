import { useEffect, useEffectEvent, useState } from "react";
import { Card } from "@/components/ui/Card";
import { SearchIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/lovable/button";
import { Input } from "@/components/ui/lovable/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/lovable/select";
import type { AssetListQuery } from "../../services/assets-list-query";
import type { AssetFilterOptions } from "../../services/assets-list-types";
import { TH as TH_ASSETS, TH_CONDITION } from "../assets-list/assets-th";
import { TH_STATUS } from "../overview/overview-th";
import { TH, TH_ASSETS_TAB } from "./category-th";

export function CategoryAssetsFilters({ query, options, total, disabled, onChange, onClear }: {
  query: AssetListQuery | null;
  options: AssetFilterOptions | null;
  /** Assets found; `null` until they are read. */
  total: number | null;
  disabled: boolean;
  onChange: (updates: Record<string, string | undefined>) => void;
  /** Only while a filter is on. */
  onClear?: () => void;
}) {
  const q = query?.q ?? "";
  const [input, setInput] = useState({ source: q, draft: q, submitted: undefined as string | undefined });
  // Our own search arriving in the URL keeps what was typed, such as a space at the end.
  if (input.source !== q) {
    setInput({ source: q, draft: input.submitted === q ? input.draft : q, submitted: undefined });
  }

  function applySearch(value: string) {
    setInput((previous) => ({ ...previous, submitted: value }));
    onChange({ q: value || undefined });
  }
  const submitSearch = useEffectEvent(applySearch);
  useEffect(() => {
    if (input.draft.trim() === q) return;
    const timer = window.setTimeout(() => submitSearch(input.draft.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [input.draft, q]);
  const filters = [
    { key: "status", label: TH_ASSETS.status, value: query?.status,
      items: options?.statuses.map((value) => ({ id: value as string, name: TH_STATUS[value] })) ?? [] },
    { key: "location_id", label: TH_ASSETS.location, value: query?.location_id,
      items: options?.locations.map(({ id, name }) => ({ id, name: name || TH_ASSETS_TAB.unnamedLocation })) ?? [] },
    { key: "condition", label: TH_ASSETS.condition, value: query?.condition,
      items: options?.conditions.map((value) => ({ id: value as string, name: TH_CONDITION[value] })) ?? [] },
  ];

  return (
    <Card
      data-category-controls
      className="@container/asset-filters min-w-0 shrink-0 p-3"
    >
      <section
        aria-label={TH_ASSETS_TAB.filters}
        className="grid min-w-0 grid-cols-2 items-center gap-2 @min-3xl/asset-filters:flex"
      >
        <form
          role="search"
          className="relative col-span-2 min-w-0 flex-1 @min-3xl/asset-filters:max-w-65"
          onSubmit={(event) => { event.preventDefault(); applySearch(input.draft.trim()); }}
        >
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-3 my-auto size-4 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label={TH_ASSETS_TAB.search}
            maxLength={100}
            placeholder={TH_ASSETS_TAB.searchPlaceholder}
            value={input.draft}
            className="h-9 pl-9 max-sm:h-10 md:text-xs"
            onChange={(event) => setInput((previous) => ({ ...previous, draft: event.target.value }))}
          />
        </form>
        {filters.map((filter) => {
          const missing = filter.value && !filter.items.some((item) => item.id === filter.value);
          const shown = !filter.value ? TH.all : filter.items.find((item) => item.id === filter.value)?.name ?? TH_ASSETS_TAB.selected;
          return (
            <div
              key={filter.key}
              className="min-w-0 @min-3xl/asset-filters:w-38"
            >
              <Select
                value={filter.value ?? "all"}
                disabled={disabled}
                onValueChange={(value) => onChange({ [filter.key]: value === "all" ? undefined : value })}
              >
                <SelectTrigger className="min-w-0 text-xs max-sm:h-10 [&>span]:min-w-0 [&>span]:truncate">
                  <SelectValue>{`${filter.label}: ${shown}`}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{TH.all}</SelectItem>
                  {missing && <SelectItem value={filter.value!}>{TH_ASSETS_TAB.selected}</SelectItem>}
                  {filter.items.map((item) => (
                    <SelectItem
                      key={item.id}
                      value={item.id}
                      className="wrap-anywhere"
                    >
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          );
        })}
        {onClear && (
          <Button
            variant="ghost"
            size="sm"
            className="justify-self-start text-xs max-sm:h-10"
            onClick={onClear}
          >
            {TH.clear}
          </Button>
        )}
        {total !== null && (
          <p className="col-span-2 rounded-md border border-border bg-background px-3 py-2 text-xs tabular-nums text-muted-foreground @min-3xl/asset-filters:ml-auto @min-3xl/asset-filters:shrink-0">
            {TH_ASSETS_TAB.readOnly(total)}
          </p>
        )}
      </section>
    </Card>
  );
}
