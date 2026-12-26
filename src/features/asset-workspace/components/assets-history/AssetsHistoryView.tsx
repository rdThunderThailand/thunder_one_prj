"use client";

import { useTransition, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/lovable/button";
import { assignmentHistoryQueryString, type AssignmentHistoryQuery } from "../../domain/assignment-history";
import type { AssignmentRead } from "../../services/asset-assignments-api";
import type { AssignmentHistoryPage } from "../../services/asset-assignments-contract";
import type { AssetFilterOptions } from "../../services/assets-list-types";
import { AssetsListFrame } from "../assets-list/AssetsListFrame";
import { AssetsPagination } from "../assets-list/AssetsPagination";
import { AssetsSectionError } from "../assets-list/AssetsSectionError";
import { TH, TH_PAGINATION, TH_RETRY, thError } from "../assets-list/assets-th";
import { useListUrlState } from "../list-page/useListUrlState";
import { ErrorState } from "../states/ErrorState";
import { AccessDeniedState, EmptyState } from "../states/states";
import { AssetsHistoryFilters } from "./AssetsHistoryFilters";
import { AssetsHistoryHeading } from "./AssetsHistoryHeading";
import { AssetsHistoryResults } from "./AssetsHistoryResults";
import { AssetsHistoryTable } from "./AssetsHistoryTable";
import { historyErrorStatus, TH_HISTORY, thCustodianFilter } from "./history-th";
import { useKeptFocus } from "./use-kept-focus";

const PAGE_SIZES = [10, 25, 50, 100];
const PAGINATION = { ...TH_PAGINATION, nav: TH_HISTORY.pagination };

export function AssetsHistoryView({ result, options, query, filtered, readAt }: {
  result: AssignmentRead<AssignmentHistoryPage>;
  /** The names for the custodian filter. */
  options: AssignmentRead<AssetFilterOptions>;
  query: AssignmentHistoryQuery;
  filtered: boolean;
  readAt: string;
}) {
  const url = useListUrlState();
  const router = useRouter();
  const pathname = usePathname();
  const [retrying, startRetry] = useTransition();
  const busy = url.isPending || retrying;
  // One memory for both areas, so only the control used last gets focus back.
  const keepFocus = useKeptFocus(busy);
  const page = result.ok ? result.data : null;
  const status = result.ok ? 200 : historyErrorStatus(result.code);

  if (status === 401 || status === 403) {
    return (
      <AssetsListFrame>
        <AssetsHistoryHeading />
        {status === 403 ? <AccessDeniedState title={TH.denied} body={thError(403)} /> : (
          <EmptyState
            title={TH_HISTORY.signInTitle}
            body={thError(401)}
            action={(
              <Button asChild variant="outline" size="sm">
                <Link href="/login">{TH.signIn}</Link>
              </Button>
            )}
          />
        )}
      </AssetsListFrame>
    );
  }

  const clear = (
    <Button asChild variant="outline" size="sm">
      <Link href={pathname}>{TH_HISTORY.clear}</Link>
    </Button>
  );
  const retry = () => startRetry(() => router.refresh());
  let content: ReactNode;
  if (page?.data.length) {
    content = <AssetsHistoryTable rows={page.data} pending={busy} />;
  } else if (status === 400) {
    content = <EmptyState title={TH_HISTORY.invalidTitle} body={thError(400)} action={clear} />;
  } else if (!page) {
    content = (
      <ErrorState
        title={TH_HISTORY.failedTitle}
        body={thError(status)}
        retryLabel={retrying ? TH.retrying : TH.retry}
        onRetry={retry}
      />
    );
  } else if (page.total > 0) {
    content = (
      <EmptyState
        title={TH_HISTORY.emptyPageTitle}
        body={TH.emptyPageBody}
        action={(
          <Button variant="outline" size="sm" disabled={busy} onClick={() => url.set({ page: undefined })}>
            {TH.firstPage}
          </Button>
        )}
      />
    );
  } else if (filtered) {
    content = <EmptyState title={TH_HISTORY.noMatchTitle} body={TH_HISTORY.noMatchBody} action={clear} />;
  } else {
    content = <EmptyState title={TH_HISTORY.emptyTitle} body={TH_HISTORY.emptyBody} />;
  }

  return (
    <AssetsListFrame updatedAt={page ? readAt : undefined}>
      <AssetsHistoryHeading />
      <AssetsHistoryFilters
        url={url}
        custodian={thCustodianFilter(
          url.get("custody_type"),
          url.get("custody_id"),
          options.ok ? options.data.custodyTargets : [],
          page?.data ?? [],
        )}
        custodianReady={options.ok}
        onFocus={keepFocus}
      />
      {!options.ok && (
        <AssetsSectionError
          title={TH.filtersFailed}
          message={thError(historyErrorStatus(options.code))}
          pending={busy}
          retry={retry}
          text={TH_RETRY}
        />
      )}
      <p role="status" className="sr-only">{busy ? TH_HISTORY.updating : ""}</p>
      <AssetsHistoryResults
        busy={busy}
        onFocus={keepFocus}
        scrollKey={assignmentHistoryQueryString(query)}
        footer={page && page.data.length > 0 && (
          <AssetsPagination
            // The paging line only counts the rows.
            data={{ ...page, rows: new Array(page.data.length) }}
            pending={busy}
            text={PAGINATION}
            wide
            sizes={PAGE_SIZES}
            onPage={(next) => url.set({ page: next > 1 ? String(next) : undefined })}
            onPageSize={(size) => url.set({ pageSize: String(size) })}
          />
        )}
      >
        {content}
      </AssetsHistoryResults>
    </AssetsListFrame>
  );
}
