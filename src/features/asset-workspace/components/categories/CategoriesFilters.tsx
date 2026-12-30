import { useEffect, useEffectEvent, useState } from "react";
import { Card } from "@/components/ui/Card";
import { SearchIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/lovable/button";
import { Input } from "@/components/ui/lovable/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/lovable/select";
import { CATEGORY_STATUSES, type AssetCategory, type CategoryListQuery } from "../../domain/asset-category";
import { CATEGORY_SEARCH_MAX_LENGTH } from "../../services/category-list-query";
import { TH, TH_CATEGORY_STATUS } from "./category-th";

const trigger = "min-w-0 text-xs max-sm:h-10 [&>span]:min-w-0 [&>span]:truncate";

export function CategoriesFilters({ query, parents, totals, disabled, onChange, onClear }: {
  query: CategoryListQuery;
  parents: AssetCategory[];
  totals: string | null;
  disabled: boolean;
  onChange: (updates: Record<string, string | undefined>) => void;
  /** Only while a filter is on. */
  onClear?: () => void;
}) {
  const [input, setInput] = useState({ source: query.q, draft: query.q, submitted: undefined as string | undefined });
  if (input.source !== query.q) {
    setInput({ source: query.q, draft: input.submitted === query.q ? input.draft : query.q, submitted: undefined });
  }

  function applySearch(value: string) {
    setInput((previous) => ({ ...previous, submitted: value }));
    onChange({ q: value || undefined });
  }
  const submitSearch = useEffectEvent(applySearch);
  useEffect(() => {
    if (disabled || input.draft.trim() === query.q) return;
    const timer = window.setTimeout(() => submitSearch(input.draft.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [disabled, input.draft, query.q]);

  const level = !query.parent ? TH.all
    : query.parent === "top-level" ? TH.topLevel
      : parents.find((parent) => parent.id === query.parent)?.name ?? TH.selectedParent;

  return (
    <Card className="@container/category-filters min-w-0 p-3">
      <section
        aria-label={TH.filters}
        className="grid min-w-0 grid-cols-2 items-center gap-2.5 @min-3xl/category-filters:flex"
      >
        <form
          role="search"
          className="relative col-span-2 min-w-0 flex-1 @min-3xl/category-filters:max-w-80"
          onSubmit={(event) => { event.preventDefault(); applySearch(input.draft.trim()); }}
        >
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-3 my-auto size-4 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label={TH.search}
            value={input.draft}
            disabled={disabled}
            maxLength={CATEGORY_SEARCH_MAX_LENGTH}
            placeholder={TH.searchPlaceholder}
            className="h-9 pl-9 max-sm:h-10 md:text-xs"
            onChange={(event) => setInput((previous) => ({ ...previous, draft: event.target.value }))}
          />
        </form>
        <div className="min-w-0 @min-3xl/category-filters:w-42">
          <Select
            value={query.status ?? "all"}
            disabled={disabled}
            onValueChange={(value) => onChange({ status: value === "all" ? undefined : value })}
          >
            <SelectTrigger className={trigger}>
              <SelectValue>
                {`${TH.status}: ${query.status ? TH_CATEGORY_STATUS[query.status] : TH.all}`}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{TH.all}</SelectItem>
              {CATEGORY_STATUSES.map((status) => (
                <SelectItem
                  key={status}
                  value={status}
                >
                  {TH_CATEGORY_STATUS[status]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-0 @min-3xl/category-filters:w-42">
          <Select
            value={query.parent ?? "all"}
            disabled={disabled}
            onValueChange={(value) => onChange({ parent: value === "all" ? undefined : value })}
          >
            <SelectTrigger className={trigger}>
              <SelectValue>
                {`${TH.level}: ${level}`}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{TH.all}</SelectItem>
              <SelectItem value="top-level">{TH.topLevel}</SelectItem>
              {query.parent && query.parent !== "top-level" && !parents.some((parent) => parent.id === query.parent) && (
                <SelectItem value={query.parent}>{TH.selectedParent}</SelectItem>
              )}
              {parents.map((parent) => (
                <SelectItem
                  key={parent.id}
                  value={parent.id}
                >
                  {parent.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {onClear && !disabled && (
          <Button
            variant="ghost"
            size="sm"
            className="justify-self-start text-xs max-sm:h-10"
            onClick={onClear}
          >
            {TH.clear}
          </Button>
        )}
        {totals && (
          <p className="col-span-2 rounded-md border border-border bg-background px-3 py-2 text-xs tabular-nums text-muted-foreground @min-3xl/category-filters:ml-auto @min-3xl/category-filters:shrink-0">
            {totals}
          </p>
        )}
      </section>
    </Card>
  );
}
