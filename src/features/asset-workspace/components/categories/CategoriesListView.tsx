"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/lovable/button";
import { PlusIcon } from "@/components/ui/icons";
import type { AssetCategory, CategoryListQuery, CategorySortKey } from "../../domain/asset-category";
import { categoryListView, revealCategory } from "../../domain/category-list";
import { categoryDetailHref } from "../../domain/category-detail";
import { useCategoryListData } from "../../hooks/use-category-list-data";
import { useCategoryListUrl } from "../../hooks/use-category-list-url";
import type { SectionSeed } from "../../services/assets-list-seed";
import { CategoriesFilters } from "./CategoriesFilters";
import { CategoriesPagination } from "./CategoriesPagination";
import { CategoriesTable } from "./CategoriesTable";
import { CategoriesFrame } from "./CategoriesFrame";
import { CategoriesControlsLoading, CategoriesPaginationLoading, CategoriesTableLoading } from "./CategoriesListLoading";
import { CategoriesListState, type CategoriesListStateKind } from "./CategoriesListState";
import { stateButton } from "./CategoryState";
import { TH } from "./category-th";
import { AddCategoryDialog } from "./AddCategoryDialog";

const defaults: CategoryListQuery = { q: "", sort: "default", direction: "asc", page: 1, pageSize: 10, expanded: [] };

export function CategoriesListView({ context, seed }: { context: string; seed?: SectionSeed<AssetCategory[]> }) {
  const url = useCategoryListUrl();
  const router = useRouter();
  const resource = useCategoryListData(context, seed);
  const query = url.parsed.success ? url.parsed.data : defaults;
  const view = useMemo(() => categoryListView(resource.data ?? [], query), [resource.data, query]);
  const scroll = useRef<HTMLDivElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const [adding, setAdding] = useState(false);
  const created = useRef<{ id: string; at: number } | null>(null);
  const linkedAdd = new URLSearchParams(url.search).get("add") === "1";

  // Not when a branch opens or closes: the row the user pressed must stay in view.
  useEffect(() => {
    scroll.current?.scrollTo({ top: 0 });
  }, [query.q, query.status, query.parent, query.sort, query.direction, query.page, query.pageSize]);

  useEffect(() => {
    if (resource.data && url.parsed.success && query.page !== view.page) {
      url.set({ page: String(view.page) }, true);
    }
  }, [resource.data, query.page, view.page, url]);

  useEffect(() => {
    // If the refresh after a save fails, a later one must not move the user to the new row.
    if (created.current && Date.now() - created.current.at > 30_000) created.current = null;
    const id = created.current?.id;
    if (!id || !resource.data?.some((category) => category.id === id)) return;
    const target = url.parsed.success && revealCategory(resource.data, query, id);
    if (target) {
      const expanded = target.expanded.join(",");
      if (target.page !== query.page || expanded !== query.expanded.join(",")) {
        url.set({ expanded: expanded || undefined, page: String(target.page) }, true);
        return;
      }
      scroll.current?.querySelector(`[data-category-id="${CSS.escape(id)}"]`)
        ?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
    created.current = null;
  }, [query, resource.data, url]);

  // The pressed button disappears, so the results take the focus.
  function clearFilters() {
    url.clear();
    scroll.current?.focus({ preventScroll: true });
  }

  function retry() {
    resource.retry();
    scroll.current?.focus({ preventScroll: true });
  }

  function sort(key: CategorySortKey) {
    url.set({ sort: key, direction: query.sort === key && query.direction === "asc" ? "desc" : "asc" });
  }

  function toggle(id: string) {
    const expanded = new Set(query.expanded);
    if (expanded.has(id)) expanded.delete(id);
    else expanded.add(id);
    // Expansion is URL state too, so a reload can reproduce the same paged tree.
    url.set({ expanded: [...expanded].join(",") || undefined, page: String(view.page) });
  }

  function closeAdd() {
    setAdding(false);
    const search = new URLSearchParams(window.location.search);
    if (search.has("add")) url.set({ add: undefined, page: search.get("page") ?? undefined }, true);
  }

  // Only one add button is on the page at a time.
  function addAction(className: string) {
    return (
      <Button
        ref={addButton}
        type="button"
        size="sm"
        variant="primary"
        className={className}
        aria-haspopup="dialog"
        onClick={() => setAdding(true)}
      >
        <PlusIcon aria-hidden="true" className="size-4" />
        {TH.add}
      </Button>
    );
  }

  let state: CategoriesListStateKind | null = null;
  if (resource.error?.status === 401) state = "signedOut";
  else if (resource.error?.status === 403) state = "denied";
  else if (!url.parsed.success) state = "invalid";
  else if (resource.pending) state = null;
  else if (resource.error) state = "error";
  else if (!view.rows.length) state = view.filtered ? "noMatch" : "empty";
  const loading = resource.pending && !state;
  // As designed, the other states fill the page and hide the controls.
  const controls = !loading && (!state || state === "invalid" || state === "noMatch");

  return (
    <CategoriesFrame updatedAt={resource.updatedAt}>
      {/* The shell header already shows the title. */}
      <h1 className="sr-only">{TH.title}</h1>
      {loading && <CategoriesControlsLoading />}
      {controls && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="min-w-0 flex-1 text-xs text-muted-foreground">{TH.subtitle}</p>
          {addAction("h-9 max-sm:h-10")}
        </div>
      )}
      {controls && (
        <CategoriesFilters
          query={query}
          parents={view.parentOptions}
          totals={state === "noMatch" ? TH.noMatchCount : resource.data && TH.totals(view.mainCount, view.assetTotal)}
          disabled={resource.pending || Boolean(resource.error)}
          onChange={url.set}
          onClear={view.filtered && !state ? clearFilters : undefined}
        />
      )}
      <Card
        data-category-results
        role="region"
        aria-label={TH.list}
        aria-busy={resource.pending}
        className="@container/categories-results flex min-w-0 flex-col overflow-hidden focus-within:border-foreground/20 focus-within:shadow-float motion-reduce:transition-none group-data-[bounded=true]/categories-workspace:min-h-0 group-data-[bounded=true]/categories-workspace:flex-1 group-data-[bounded=true]/categories-workspace:shrink"
      >
        <div
          ref={scroll}
          role="region"
          aria-label={TH.results}
          tabIndex={0}
          className="relative flex min-w-0 flex-col overflow-x-auto overscroll-contain focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring group-data-[bounded=true]/categories-workspace:min-h-0 group-data-[bounded=true]/categories-workspace:flex-1 group-data-[bounded=true]/categories-workspace:overflow-auto"
        >
          {loading && <CategoriesTableLoading />}
          {(state === "noMatch" || (!state && !loading)) && (
            <CategoriesTable
              rows={view.rows}
              query={query}
              parentSort={view.parentSort}
              onSort={sort}
              onToggle={toggle}
            />
          )}
          {state && (
            <CategoriesListState
              kind={state}
              addButton={addAction(stateButton)}
              onRetry={retry}
              onClear={clearFilters}
            />
          )}
        </div>
        {loading && <CategoriesPaginationLoading />}
        {!state && !loading && (
          <CategoriesPagination
            page={view.page}
            pageSize={view.pageSize}
            total={view.total}
            totalPages={view.totalPages}
            rows={view.rows.length}
            unit="แถว"
            note={view.filtered ? undefined : TH.openRows(view.mainCount, view.openChildren)}
            onPage={(page) => url.set({ page: String(page) })}
            onPageSize={(size) => url.set({ pageSize: String(size) })}
          />
        )}
      </Card>
      {(adding || linkedAdd) && (
        <AddCategoryDialog
          context={context}
          list={resource}
          onClose={closeAdd}
          refreshList={() => router.refresh()}
          onCreated={(category) => {
            closeAdd();
            created.current = { id: category.id, at: Date.now() };
            toast.success("เพิ่มหมวดหมู่เรียบร้อยแล้ว", {
              description: category.name,
              action: { label: "ดูหมวดหมู่", onClick: () => router.push(categoryDetailHref(category.id)) },
            });
            router.refresh();
          }}
          onRestoreFocus={() => addButton.current?.focus({ preventScroll: true })}
          onCheckList={(name) => {
            closeAdd();
            url.set({ q: name.trim(), status: undefined, parent: undefined }, true);
            router.refresh();
          }}
        />
      )}
    </CategoriesFrame>
  );
}
