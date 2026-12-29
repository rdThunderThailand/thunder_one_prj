import { useRef, useEffect, type ReactNode, type UIEvent, type WheelEvent } from "react";
import type { AssetsListResource } from "../../hooks/use-assets-list-data";
import type { AssetsListUrlState } from "../../hooks/use-assets-list-url";
import type { AssetsSelection } from "../../hooks/use-assets-selection";
import type { AssetListRow } from "../../services/assets-list-types";
import { ASSET_PAGE_SIZES, followsScreen, type AssetView } from "../../services/assets-list-query";
import { AssetsCardGrid, AssetsCardGridLoading } from "./AssetsCardGrid";
import { AssetsFolderTable, AssetsFolderTableLoading } from "./AssetsFolderTable";
import { AssetsNoRows } from "./AssetsListStates";
import { AssetsPagination } from "./AssetsPagination";
import { AssetsSelectionToolbar } from "./AssetsListToolbar";
import type { ReceiveAssets } from "./AssetsRowMenu";
import { AssetsPaginationLoading } from "./AssetsListPageLoading";
import { AssetsSectionError } from "./AssetsSectionError";
import { TH, TH_PAGINATION, TH_RETRY, thError } from "./assets-th";

const LIST_SIZES = [15, ...ASSET_PAGE_SIZES];
const FILL = "min-[60rem]:group-data-[bounded=true]/assets-workspace:min-h-0 min-[60rem]:group-data-[bounded=true]/assets-workspace:flex-1";
// The table scrolls sideways in its own box when the screen is narrower than its columns (PO rule).
const BOX = "overflow-x-auto border border-border bg-card shadow-panel transition-[box-shadow,border-color] duration-200 hover:border-foreground/20 hover:shadow-float focus-within:border-foreground/20 focus-within:shadow-float";
const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function AssetsListContent({ view, panel, heading, resource, requestedKey, url, filtered, onExportSelected, exportPending, selection, onAssign, onReceive, onLabels, onRowsScroll }: {
  view: AssetView;
  panel: ReactNode; heading: ReactNode;
  resource: AssetsListResource; requestedKey: string; url: AssetsListUrlState; filtered: boolean;
  onExportSelected: (ids: string[], trigger: HTMLButtonElement | null) => void;
  exportPending: boolean;
  selection: AssetsSelection;
  onAssign: (rows: AssetListRow[], trigger: HTMLButtonElement) => void;
  onReceive: ReceiveAssets;
  onLabels: (trigger: HTMLButtonElement | null) => boolean;
  onRowsScroll?: (rows: HTMLDivElement, wheelUp?: boolean) => void;
}) {
  const { data, pending, error, retry, dataKey } = resource;
  const scroll = useRef<HTMLDivElement>(null);
  const frozen = pending || Boolean(error);
  const selected = frozen ? new Set<string>() : selection.selected;
  const cards = view === "cards";

  /** Later pages carry the size on screen, so none is skipped and reload and shared links show the same assets. */
  function openPage(page: number) {
    if (page > 1) url.set({ page: String(page), ...(data && { pageSize: String(data.pageSize) }) });
    // The list keeps its size on page 1: it may be one the user picked.
    else url.set({ page: undefined, ...(cards && { pageSize: undefined }) });
  }
  const pagination = data ? { data, pending: frozen, text: TH_PAGINATION, onPage: openPage,
    onPageSize: (size: number) => url.set({ pageSize: String(size) }) } : null;
  useEffect(() => { if (!pending && !error) scroll.current?.scrollTo({ top: 0 }); }, [dataKey, pending, error]);

  const toolbar = (
    <AssetsSelectionToolbar
      rows={data?.rows.filter((row) => selected.has(row.id)) ?? []}
      clear={selection.clear}
      onAssign={onAssign}
      onReceive={onReceive}
      onLabels={onLabels}
      onExport={(trigger) => onExportSelected([...selected], trigger)}
      exportDisabled={frozen || exportPending || dataKey !== requestedKey}
    />
  );
  const notices = (
    <>
      {pending && !data && <p role="status" className="sr-only">{TH.loading}</p>}
      {((pending && data) || error) && (
        <div data-assets-controls className="shrink-0 space-y-2 pb-3">
          {pending && data && <p role="status" className="sr-only">{TH.updating}</p>}
          {error && <AssetsSectionError title={data ? TH.updateFailed : TH.loadFailed} message={thError(error.status)} pending={pending} retry={retry} text={TH_RETRY} />}
        </div>
      )}
    </>
  );
  const rowProps = { rows: data?.rows ?? [], selected, pending: frozen, onSelect: selection.select, onSelectAll: selection.selectAll, onReceive };
  const firstPage = Boolean(data && followsScreen(data, url.search));
  let results: ReactNode;
  if (!data && pending) results = cards ? <AssetsCardGridLoading /> : <AssetsFolderTableLoading />;
  else if (!data?.rows.length) results = <AssetsNoRows resource={resource} filtered={filtered} onFirstPage={() => openPage(1)} />;
  else if (cards) results = <AssetsCardGrid {...rowProps} firstPage={firstPage} />;
  else results = <AssetsFolderTable {...rowProps} firstPage={firstPage} />;
  const scroller = {
    ref: scroll, "data-assets-scroll": true, tabIndex: 0, "aria-label": TH.results,
    onScroll: (event: UIEvent<HTMLDivElement>) => onRowsScroll?.(event.currentTarget),
    onWheel: (event: WheelEvent<HTMLDivElement>) => { if (event.deltaY < 0) onRowsScroll?.(event.currentTarget, true); },
  };

  return (
    <>
      {selected.size > 0 && <div className="rounded-md border border-border bg-card py-0.75 pr-2.5 pl-3">{toolbar}</div>}
      <div data-assets-table className={`flex min-w-0 lg:gap-4 ${FILL}`}>
        {panel}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {heading}
          <div role="region" aria-label={TH.results} aria-busy={pending} className="@container/assets-results flex min-h-0 min-w-0 flex-1 flex-col">
            {notices}
            <div
              {...scroller}
              className={`relative min-w-0 rounded-lg min-[60rem]:group-data-[bounded=true]/assets-workspace:min-h-0 min-[60rem]:group-data-[bounded=true]/assets-workspace:overflow-y-auto min-[60rem]:group-data-[bounded=true]/assets-workspace:overscroll-contain ${FOCUS} ${cards && data?.rows.length !== 0 ? "-mx-2 -mt-2 -mb-3 px-2 pt-2 pb-4" : BOX}`}
            >
              {results}
            </div>
            <div data-assets-controls className="mt-auto shrink-0 pt-3">
              {pagination ? <AssetsPagination {...pagination} wide sizes={cards ? [] : LIST_SIZES} /> : <AssetsPaginationLoading />}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
