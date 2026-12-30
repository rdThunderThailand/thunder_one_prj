import { useEffect, useRef } from "react";
import { BoxIcon, SearchIcon } from "@/components/ui/icons";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/lovable/button";
import { useCategoryAssetsData } from "../../hooks/use-category-assets-data";
import type { useCategoryAssetsUrl } from "../../hooks/use-category-assets-url";
import type { CategoryAssetsSeeds } from "../../services/category-first-data";
import { AssetsSectionError } from "../assets-list/AssetsSectionError";
import { TH_RETRY, thError } from "../assets-list/assets-th";
import { ASSET_PAGE_SIZES } from "../../services/assets-list-query";
import { CategoriesPagination } from "./CategoriesPagination";
import { CategoryAssetsFilters } from "./CategoryAssetsFilters";
import { CategoryAssetsTable } from "./CategoryAssetsTable";
import { CategoryAssetsPaginationLoading, CategoryAssetsRowsLoading } from "./CategoryAssetsLoading";
import { CategoryBlockedState, CategoryErrorState, CategoryState, stateButton } from "./CategoryState";
import { TH, TH_ASSETS_TAB } from "./category-th";

export function CategoryAssetsTab({ context, url, seeds }: {
  context: string;
  url: ReturnType<typeof useCategoryAssetsUrl>;
  seeds?: CategoryAssetsSeeds;
}) {
  const query = url.parsed.success ? url.parsed.data : null;
  const resource = useCategoryAssetsData(context, query, url.search, seeds);
  const { list, filters } = resource;
  const scroll = useRef<HTMLDivElement>(null);
  useEffect(() => { scroll.current?.scrollTo({ top: 0 }); }, [resource.key]);
  useEffect(() => {
    if (!list.pending && !list.error && list.data && list.dataKey === resource.key && list.data.page > Math.max(1, list.data.totalPages)) {
      url.set({ page: String(Math.max(1, list.data.totalPages)) }, true);
    }
  }, [list.pending, list.error, list.data, list.dataKey, resource.key, url]);
  const filtered = Boolean(query?.q || query?.status || query?.location_id || query?.condition);
  const denied = list.denied ?? filters.denied;
  // A failed refresh keeps the rows it could not replace.
  const data = list.data && list.dataKey === resource.key ? list.data : null;
  const loading = !data && list.pending;
  const rows = data?.rows.length;
  // The pressed button disappears, so the results take the focus.
  function clearFilters() {
    url.clear();
    scroll.current?.focus({ preventScroll: true });
  }
  function retry() {
    list.retry();
    scroll.current?.focus({ preventScroll: true });
  }
  const clear = (
    <Button
      variant="outline"
      className={stateButton}
      onClick={clearFilters}
    >
      {TH.clear}
    </Button>
  );
  let content;
  if (!query || list.error?.status === 400) {
    content = (
      <CategoryState
        icon={SearchIcon}
        title={TH.invalidTitle}
        body={thError(400)}
        action={clear}
      />
    );
  } else if (denied) content = <CategoryBlockedState status={denied.status === 401 ? 401 : 403} />;
  else if (loading) content = <CategoryAssetsRowsLoading />;
  else if (!data) {
    content = (
      <CategoryErrorState
        title={TH_ASSETS_TAB.loadFailed}
        onRetry={retry}
      />
    );
  } else if (!rows) {
    content = (
      <CategoryState
        icon={filtered ? SearchIcon : BoxIcon}
        title={filtered ? TH_ASSETS_TAB.noMatch : TH_ASSETS_TAB.empty}
        action={filtered ? clear : undefined}
      />
    );
  } else content = <CategoryAssetsTable rows={data.rows} />;

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3 group-data-[bounded=true]/categories-workspace:min-h-0">
      {!denied && (
        <CategoryAssetsFilters
          query={query}
          options={filters.data}
          total={data?.total ?? null}
          disabled={!filters.data}
          onChange={url.set}
          onClear={filtered && rows !== 0 ? clearFilters : undefined}
        />
      )}
      {filters.error && !filters.data && !denied && (
        <AssetsSectionError
          title={TH_ASSETS_TAB.filtersFailed}
          message={TH_ASSETS_TAB.filtersFailedHint}
          pending={filters.pending}
          retry={filters.retry}
          text={TH_RETRY}
        />
      )}
      <Card
        role="region"
        aria-label={TH_ASSETS_TAB.results}
        aria-busy={list.pending}
        className={`@container/assets-results flex min-w-0 flex-col overflow-hidden group-data-[bounded=true]/categories-workspace:min-h-0 ${rows || loading ? "" : "grow"}`}
      >
        <div
          ref={scroll}
          tabIndex={0}
          role="region"
          aria-label={TH_ASSETS_TAB.results}
          className="flex min-w-0 flex-col overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring group-data-[bounded=true]/categories-workspace:min-h-0 group-data-[bounded=true]/categories-workspace:flex-1 group-data-[bounded=true]/categories-workspace:overflow-auto"
        >
          {content}
        </div>
        {loading && !denied && query && <CategoryAssetsPaginationLoading />}
        {!denied && data && query && rows !== 0 && (
          <div className="@container/categories-results shrink-0">
            <CategoriesPagination
              page={data.page}
              pageSize={data.pageSize}
              total={data.total}
              totalPages={Math.max(1, data.totalPages)}
              rows={data.rows.length}
              sizes={ASSET_PAGE_SIZES}
              onPage={(page) => url.set({ page: String(page) })}
              onPageSize={(size) => url.set({ pageSize: String(size) })}
            />
          </div>
        )}
      </Card>
    </div>
  );
}
