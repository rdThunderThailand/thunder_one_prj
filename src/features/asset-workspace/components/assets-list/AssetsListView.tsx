"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { assetListQueryString, assetView, fitSmallScreen, followsScreen, readAssetListSearch, withListDefaults, type AssetListDefaults } from "../../services/assets-list-query";
import type { AssetsListSeeds } from "../../services/assets-list-seed";
import type { AssetListRow } from "../../services/assets-list-types";
import { useAssetsListData } from "../../hooks/use-assets-list-data";
import { LIST_FILTER_KEYS, useAssetsListUrl } from "../../hooks/use-assets-list-url";
import type { ReturnAction } from "./AssetsRowMenu";
import { AssetsFilters } from "./AssetsFilters";
import { AssetsSummary } from "./AssetsSummary";
import { AssetsPageActions, AssetsSortControl } from "./AssetsListToolbar";
import { AssetsListContent } from "./AssetsListContent";
import { AssetsSummaryLoading } from "./AssetsListLoading";
import { AssetsListFrame } from "./AssetsListFrame";
import { AssetsSectionError } from "./AssetsSectionError";
import { AssetsImportBatchFilter } from "./AssetsImportBatchFilter";
import { AssetsFolderPanel } from "./AssetsFolderPanel";
import { AssetsFolderHeading } from "./AssetsFolderHeading";
import { AssetsViewSwitch } from "./AssetsViewSwitch";
import { TH, TH_FILTERS, TH_RETRY, thError } from "./assets-th";
import { WaitingReturns } from "../return-dialogs/WaitingReturns";
import { ScanAssetDialog } from "../scan-asset/ScanAssetDialog";
import { ALL_ASSIGNED, folderUpdates, openFolderId, openFolderTab } from "../../domain/asset-folders";
import { filteredAssetExport } from "../../domain/asset-export";
import { startAssetExport } from "../lifecycle/export-handoff";
import { useAssetLabels } from "../../hooks/use-asset-labels";
import { useAssetsSelection } from "../../hooks/use-assets-selection";
import { AssetLabelsDialog } from "../asset-labels/AssetLabelsDialog";
import { useCategoryFilterLabel } from "../../hooks/use-category-filter-label";

// Loaded when it opens, so the list does not carry the custodian pickers.
const AssignDialog = dynamic(() => import("../assign-dialog/AssignDialog").then((module) => module.AssignDialog), { ssr: false });
const ReceiveDialog = dynamic(() => import("../return-dialogs/ReceiveDialog").then((module) => module.ReceiveDialog), { ssr: false });
const RecallDialog = dynamic(() => import("../return-dialogs/RecallDialog").then((module) => module.RecallDialog), { ssr: false });
const CancelRecallDialog = dynamic(() => import("../return-dialogs/RecallDialog").then((module) => module.CancelRecallDialog), { ssr: false });
const RecallAnswerDialog = dynamic(() => import("../return-dialogs/RecallAnswerDialog").then((module) => module.RecallAnswerDialog), { ssr: false });
const DIALOGS = { assign: AssignDialog, receive: ReceiveDialog, recall: RecallDialog, "cancel-recall": CancelRecallDialog };

/** The server cannot know the screen, so its HTML has the cards or rows of the largest one; CSS hides the extra ones. */
function useMinWidth(px: number) {
  const media = `(min-width: ${px}px)`;
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(media);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(media).matches,
    () => true,
  );
}

export function AssetsListView({ context, listDefaults, seeds }: { context: string; listDefaults?: AssetListDefaults; seeds?: AssetsListSeeds }) {
  const url = useAssetsListUrl();
  const parsed = readAssetListSearch(url.search);
  const defaults = readAssetListSearch("");
  if (!defaults.success) throw new Error("Invalid default asset query");
  const query = withListDefaults(parsed.success ? parsed.data : defaults.data, url.search, listDefaults);
  const { summary, filters, list: loaded } = useAssetsListData(context, parsed.success ? query : null, url.search, seeds);
  const large = useMinWidth(1920);
  const view = assetView(url.search);
  const list = !large && loaded.data ? { ...loaded, data: fitSmallScreen(loaded.data, url.search) } : loaded;
  const missingCategoryOption = Boolean(parsed.success && filters.data && query.category_id
    && !filters.data.categories.some((category) => category.id === query.category_id));
  const selectedCategory = useCategoryFilterLabel(context, query.category_id, missingCategoryOption);
  const denied = list.denied;
  const [scanOpen, setScanOpen] = useState(false);
  const scanTriggerRef = useRef<HTMLButtonElement>(null);
  const hasFilters = LIST_FILTER_KEYS.some((key) => url.get(key));
  const [folded, setFolded] = useState(false);
  const summaryRef = useRef<HTMLDivElement>(null);
  const requestedKey = parsed.success ? assetListQueryString(query) : `invalid:${url.search}`;
  const exportReady = parsed.success && !list.pending && !list.error && Boolean(list.data) && list.dataKey === requestedKey;
  // Not `exportReady`: a failed refresh of the same list must not close the window and drop its PDF. Lost access must.
  const labels = useAssetLabels(context, `${requestedKey}:${denied ? "denied" : ""}`);
  const selection = useAssetsSelection(`${context}:${requestedKey}`, list.data?.rows ?? []);
  const actionsPending = labels.phase === "loading" || labels.phase === "generating";
  const [dialog, setDialog] = useState<{ action: "assign" | ReturnAction; rows: AssetListRow[]; trigger: HTMLButtonElement } | null>(null);
  const ActionDialog = DIALOGS[dialog?.action ?? "assign"];
  const router = useRouter();
  const [answer, setAnswer] = useState<{ batchId: string; trigger: HTMLElement } | null>(null);
  const recallId = answer?.batchId ?? url.get("recall");
  function closeRecall(refresh: boolean) {
    setAnswer(null);
    url.closeLink("recall");
    if (refresh) router.refresh();
  }
  const tab = openFolderTab(url.get);
  const folderId = openFolderId(tab, url.get);
  const folderOptions = { categories: filters.data?.categories, locations: filters.data?.locations, custodians: filters.data?.custodyTargets }[tab];
  const folderName = folderId === ALL_ASSIGNED ? TH.allAssigned
    : folderOptions?.find((option) => option.id === folderId)?.name ?? (tab === "categories" ? selectedCategory?.name : null) ?? TH.selectedFolder;
  const historyHref = tab === "custodians" && query.custody_type && query.custody_id
    ? `/asset-workspace/assets/assignment-history?${new URLSearchParams({ custody_type: query.custody_type, custody_id: query.custody_id })}`
    : undefined;
  const listSearch = new URLSearchParams(parsed.success ? assetListQueryString(query, { omitDefaultSort: true }) : "");
  // Coming back must not turn the size of this screen into a picked one.
  if (followsScreen(query, url.search)) listSearch.delete("pageSize");
  for (const key of ["view", "tab"]) if (url.get(key)) listSearch.set(key, url.get(key)!);
  const from = `/asset-workspace/assets${listSearch.size ? `?${listSearch}` : ""}`;

  /** FE 05: Export opens the export page; the selection or the list filters go with it (E1). */
  function openExport(ids?: string[]) {
    if (!exportReady || !list.data) return;
    if (ids) { startAssetExport(router.push, { from, ids }); return; }
    try {
      const request = filteredAssetExport(query, list.data.total).request;
      const filters = request.scope === "filtered" ? request.filters as Record<string, string> : {};
      startAssetExport(router.push, { from, filters: Object.keys(filters).length ? filters : undefined });
    } catch { toast.error(TH.exportFailed); }
  }

  /** FE 07: scrolling the rows folds the totals away so the table gets their room; back at the top they return. */
  function onRowsScroll(rows: HTMLDivElement, wheelUp = false) {
    // Scrolling up at the top reopens them, also when the rows are too short to scroll.
    if (rows.scrollTop === 0 && (wheelUp || rows.scrollHeight > rows.clientHeight)) setFolded(false);
    // Fold only if the rows still overflow once the totals hide, or the taller box snaps to the top and reopens them.
    else if (rows.scrollTop > 24 && rows.scrollHeight - rows.clientHeight > (summaryRef.current?.offsetHeight ?? 0) + 24) setFolded(true);
  }

  function openLabels(trigger: HTMLButtonElement | null) {
    if (!exportReady) return false;
    const candidates = (list.data?.rows ?? []).filter((row) => selection.selected.has(row.id))
      .map((row) => ({ id: row.id, name: row.name, assetTag: row.asset_code, status: row.status, serialNumber: row.serial_number }));
    return labels.open(candidates, trigger);
  }

  return (
    <AssetsListFrame updatedAt={seeds && new Date(seeds.summary.at).toISOString()}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* The shell header already shows the title. */}
        <h1 className="sr-only">{TH.title}</h1>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <p className="text-2xs leading-4.5 text-muted-foreground">{TH.subtitle}</p>
          {!denied && seeds && <WaitingReturns waiting={seeds.waiting} url={url} onAnswer={(batchId, trigger) => setAnswer({ batchId, trigger })} />}
        </div>
        {!denied && (
          <AssetsPageActions
            context={context}
            onScan={() => setScanOpen(true)}
            scanTriggerRef={scanTriggerRef}
            onExport={() => openExport()}
            exportDisabled={!exportReady}
            onLabels={openLabels}
            labelsDisabled={!exportReady || actionsPending}
          />
        )}
      </div>
      <div
        ref={summaryRef} inert={folded} aria-busy={summary.pending}
        className={`grid transition-[grid-template-rows,opacity,margin] duration-200 ease-out motion-reduce:transition-none ${folded ? "-mb-3 grid-rows-[0fr] opacity-0" : "grid-rows-[1fr]"}`}
      >
        <div className="min-h-0 space-y-2 overflow-hidden">
          {summary.error && (
            <AssetsSectionError title={TH.totalsFailed} message={thError(summary.error.status)} pending={summary.pending} retry={summary.retry} text={TH_RETRY} />
          )}
          {summary.data ? (
            <AssetsSummary
              result={{ ok: true, data: summary.data }}
              warranty={seeds?.warranty}
              status={url.get("status")}
              onStatus={(status) => url.set({ status })}
            />
          ) : summary.pending ? <AssetsSummaryLoading /> : null}
        </div>
      </div>
      <AssetsFilters
        result={filters.data ? { ok: true, data: filters.data } : filters.error}
        url={url}
        selectedCategory={selectedCategory}
        showClear={hasFilters || !parsed.success || list.error?.status === 400}
        text={TH_FILTERS}
        bar={{
          hidden: tab === "locations" ? "location" : "category",
          trailing: (
            <>
              <AssetsViewSwitch view={view} onChange={(next) => url.set({ view: next === "list" ? next : undefined, pageSize: undefined })} />
              <AssetsSortControl value={query.sort} pending={list.pending} onChange={(sort) => url.set({ sort })} />
            </>
          ),
        }}
      />
      {filters.error && (
        <AssetsSectionError title={TH.filtersFailed} message={thError(filters.error.status)} pending={filters.pending} retry={filters.retry} text={TH_RETRY} />
      )}
      {parsed.success && query.import_batch_id && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <AssetsImportBatchFilter context={context} batchId={query.import_batch_id} />
        </div>
      )}
      <AssetsListContent
        view={view}
        panel={<AssetsFolderPanel url={url} tab={tab} seeds={seeds?.folders} />}
        heading={folderId && (
          <AssetsFolderHeading
            name={tab === "categories" && query.include_child_categories === "true" ? TH_FILTERS.withChildren(folderName) : folderName}
            total={exportReady ? list.data?.total ?? null : null}
            historyHref={historyHref}
            onBack={() => url.set(folderUpdates(tab, null, url.get))}
          />
        )}
        resource={list} url={url} filtered={hasFilters}
        requestedKey={requestedKey}
        onExportSelected={(ids) => openExport(ids)}
        exportPending={actionsPending}
        selection={selection}
        onAssign={(rows, trigger) => setDialog({ action: "assign", rows, trigger })}
        onReturn={(action, rows, trigger) => setDialog({ action, rows, trigger })}
        onLabels={openLabels}
        onRowsScroll={onRowsScroll}
      />
      <AssetLabelsDialog flow={labels} />
      {dialog && (
        <ActionDialog
          context={context}
          rows={dialog.rows}
          onSaved={() => { setDialog(null); selection.clear(); router.refresh(); }}
          onClose={(refresh) => { setDialog(null); if (refresh) router.refresh(); }}
          restoreFocus={() => (dialog.trigger.isConnected ? dialog.trigger
            : document.querySelector<HTMLElement>("[data-assets-scroll]"))?.focus()}
        />
      )}
      {recallId && (
        <RecallAnswerDialog
          key={recallId}
          batchId={recallId}
          onSaved={() => closeRecall(true)}
          onClose={closeRecall}
          restoreFocus={() => (answer?.trigger.isConnected ? answer.trigger : document.querySelector<HTMLElement>("[data-assets-scroll]"))?.focus()}
        />
      )}
      {!denied && (scanOpen || url.get("scan") === "1") && (
        <ScanAssetDialog
          triggerRef={scanTriggerRef}
          onClose={() => {
            setScanOpen(false);
            if (url.get("scan")) url.closeLink("scan");
          }}
        />
      )}
    </AssetsListFrame>
  );
}
