"use client";

// My Assets list (EMP-02, UC-002, AC-004; design Flow 2.1, 28 Dec 2026). The server page reads from the URL. The holder
// ticks assets and asks to return them; the Asset Admin's receipt is what changes an asset.
import Link from "next/link";
import { QrCodeIcon, ReturnIcon, TransferIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/lovable/button";
import { Checkbox } from "@/components/ui/lovable/checkbox";
import { AssetsListWorkspace } from "../../components/assets-list/AssetsListWorkspace";
import { AssetsPagination } from "../../components/assets-list/AssetsPagination";
import { TH, TH_PAGINATION } from "../../components/assets-list/assets-th";
import { useListUrlState } from "../../components/list-page/useListUrlState";
import { ErrorState } from "../../components/states/ErrorState";
import { EmptyState } from "../../components/states/states";
import { DisabledHint } from "../../components/asset-profile/ProfileControls";
import { transferBlockText } from "../../components/transfer-dialogs/transfer-dialogs-th";
import { canRequestReturn } from "../../domain/asset-return-request";
import { transferRequestBlock, type TransferRequestDetail } from "../../domain/asset-transfer-request";
import { useAssetsSelection } from "../../hooks/use-assets-selection";
import type { AssetListData } from "../../services/assets-list-types";
import { MyAssetsFilters, type MyAssetChoices } from "./MyAssetsFilters";
import { MyAssetsTable, MyAssetsTableLoading } from "./MyAssetsTable";
import { useMyReturnDialogs } from "./MyReturnDialogs";
import { MyTransferRequests } from "./MyTransferRequests";
import { MY_ASSET_PAGE_SIZES } from "./my-assets-query";
import { TH_MINE } from "./my-assets-th";
import { TH_MY_TRANSFER } from "./my-transfers-th";

const TOOL = "h-7.5 gap-1.25 rounded-sm px-2.5 text-2xs leading-4.5 font-normal max-sm:h-10";

export function MyAssetsView({ context = "", data, requests = [], choices, filtered, listSearch, loading = false }: {
  /** `tenantId:userId`; the loading page has none. */
  context?: string;
  /** `null` = the read failed, or the page is still loading. */
  data: AssetListData | null;
  /** The caller's open transfer requests; `null` = the read failed. */
  requests?: TransferRequestDetail[] | null;
  choices: MyAssetChoices | null;
  /** A search or filter is set: the empty state is "no match", not "no assets". */
  filtered: boolean;
  /** The list's query, carried to the asset view so Back returns here. */
  listSearch: string;
  loading?: boolean;
}) {
  const url = useListUrlState();
  const rows = data?.rows ?? [];
  const selection = useAssetsSelection(listSearch, rows.filter(canRequestReturn));
  const { request, cancel, answer, transfer, cancelTransfer, refreshing, reload, dialogs } = useMyReturnDialogs({
    context, onRequested: selection.clear, fallbackFocus: "[data-my-assets-scroll]", linked: loading ? undefined : url.get("recall"),
  });
  const pending = url.isPending || refreshing;
  const selected = pending ? new Set<string>() : selection.selected;
  const picked = rows.filter((row) => selected.has(row.id));
  const block = transferRequestBlock(picked);
  const href = (id: string) => `/asset-workspace/my-assets/${encodeURIComponent(id)}${listSearch ? `?from=${encodeURIComponent(listSearch)}` : ""}`;

  return (
    <div data-asset-workspace className="min-h-full has-data-[bounded=true]:h-full">
      <AssetsListWorkspace>
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* The shell header already shows the title. */}
          <h1 className="sr-only">{TH_MINE.title}</h1>
          <p className="text-2xs leading-4.5 text-muted-foreground">{TH_MINE.subtitle}</p>
          <Button asChild variant="outline" size="sm" className="max-sm:h-10">
            <Link href="/asset-workspace/scan-asset">
              <QrCodeIcon aria-hidden="true" className="size-4" />
              {TH.scan}
            </Link>
          </Button>
        </div>
        <MyAssetsFilters url={url} choices={choices} loading={loading} />
        {selected.size > 0 && (
          <div role="toolbar" aria-label={TH.selectedActions} className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-card py-0.75 pr-2.5 pl-3">
            <label className="mr-2 flex cursor-pointer items-center gap-2 max-sm:min-h-10">
              <Checkbox checked aria-label={TH.clearSelection} onCheckedChange={selection.clear} className="rounded-xs" />
              <span role="status" className="text-2xs leading-4.5 font-semibold text-primary">{TH.selected(selected.size)}</span>
            </label>
            <Button
              variant="outline"
              size="sm"
              className={TOOL}
              onClick={(event) => request(picked, event.currentTarget)}
            >
              <ReturnIcon aria-hidden="true" className="size-3.5 text-primary" />
              {TH_MINE.requestReturn}
            </Button>
            {block ? (
              <DisabledHint reason={transferBlockText(block)}>
                <Button variant="outline" size="sm" className={TOOL} disabled>
                  <TransferIcon aria-hidden="true" className="size-3.5 text-primary" />
                  {TH_MY_TRANSFER.action}
                </Button>
              </DisabledHint>
            ) : (
              <Button variant="outline" size="sm" className={TOOL} onClick={(event) => transfer(picked, event.currentTarget)}>
                <TransferIcon aria-hidden="true" className="size-3.5 text-primary" />
                {TH_MY_TRANSFER.action}
              </Button>
            )}
          </div>
        )}
        <div data-assets-table className="flex min-w-0 flex-col min-[60rem]:group-data-[bounded=true]/assets-workspace:min-h-0 min-[60rem]:group-data-[bounded=true]/assets-workspace:flex-1">
          <h2 data-assets-controls className="shrink-0 pb-2.5 text-xs leading-5 font-semibold">{data ? TH_MINE.heading(data.total) : TH_MINE.title}</h2>
          <div
            data-my-assets-scroll
            tabIndex={0}
            role="region"
            aria-label={TH.results}
            aria-busy={loading || pending}
            className="relative min-w-0 overflow-x-auto rounded-lg border border-border bg-card shadow-panel focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring min-[60rem]:group-data-[bounded=true]/assets-workspace:min-h-0 min-[60rem]:group-data-[bounded=true]/assets-workspace:overflow-y-auto min-[60rem]:group-data-[bounded=true]/assets-workspace:overscroll-contain"
          >
            {loading ? (
              <>
                <p role="status" className="sr-only">{TH_MINE.loading}</p>
                <MyAssetsTableLoading />
              </>
            ) : !data ? (
              <div className="p-6">
                <ErrorState title={TH_MINE.failedTitle} body={TH_MINE.failedBody} retryLabel={TH.retry} />
              </div>
            ) : !rows.length ? (
              <NoAssets total={data.total} filtered={filtered} onFirstPage={() => url.set({ page: undefined })} />
            ) : (
              <MyAssetsTable
                rows={rows}
                href={href}
                selected={selected}
                pending={pending}
                onSelect={selection.select}
                onSelectAll={selection.selectAll}
                onRequest={request}
                onCancel={cancel}
                onAnswer={answer}
                onTransfer={transfer}
                onCancelTransfer={cancelTransfer}
                requests={requests}
              />
            )}
          </div>
          {requests?.length !== 0 && (
            <div data-assets-controls className="shrink-0 pt-3">
              <MyTransferRequests requests={requests} pending={pending} onCancel={cancelTransfer} onRetry={reload} />
            </div>
          )}
          {data && data.total > 0 && (
            <div data-assets-controls className="@container/assets-results mt-auto shrink-0 pt-3">
              <AssetsPagination
                data={data}
                pending={pending}
                text={TH_PAGINATION}
                wide
                sizes={MY_ASSET_PAGE_SIZES}
                onPage={(page) => url.set({ page: page > 1 ? String(page) : undefined })}
                onPageSize={(size) => url.set({ pageSize: String(size) })}
              />
            </div>
          )}
        </div>
      </AssetsListWorkspace>
      {dialogs}
    </div>
  );
}

function NoAssets({ total, filtered, onFirstPage }: { total: number; filtered: boolean; onFirstPage: () => void }) {
  return (
    <div className="p-6">
      {total > 0 ? (
        <EmptyState
          title={TH.emptyPageTitle}
          body={TH.emptyPageBody}
          action={<Button size="sm" variant="outline" onClick={onFirstPage}>{TH.firstPage}</Button>}
        />
      ) : (
        <EmptyState
          title={filtered ? TH_MINE.noMatchTitle : TH_MINE.emptyTitle}
          body={filtered ? TH_MINE.noMatchBody : TH_MINE.emptyBody}
        />
      )}
    </div>
  );
}
