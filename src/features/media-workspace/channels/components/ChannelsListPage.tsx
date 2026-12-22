"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useListUrlState } from "@/hooks/use-list-url-state";
import { PageHeader } from "@/components/layout/PageHeader";
import { buttonClasses } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { NoAccess } from "@/components/ui/NoAccess";
import { Pagination } from "@/components/ui/Pagination";
import { PlusIcon } from "@/components/ui/icons";
import { keepApiError, type KeptError } from "@/lib/api/api-error";
import type { Words } from "@/lib/shell-tr";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../../publications/delivery-copy";
import { filterChannels, summarizeChannels } from "../channel-logic";
import { indexNowNextByChannel, withLiveHealth } from "../now-playing";
import { fetchChannels } from "../services/channels-api";
import { fetchChannelGroupsCount } from "../services/channel-groups-api";
import { paginate, sortChannels } from "../list-filtering";
import { DEFAULT_STATE, readListState, writeListState } from "../list-url-state";
import type { ChannelDetail, ChannelListItem } from "../types";
import { useNowNextRows } from "../use-now-next-rows";
import { ChannelDetailPanel } from "./ChannelDetailPanel";
import { ChannelFiltersBar } from "./ChannelFiltersBar";
import { ChannelSummaryTiles } from "./ChannelSummaryTiles";
import { ChannelTable } from "./ChannelTable";
import { ListEmpty, LoadError, TableSkeleton } from "./ChannelsListStates";
import { CreateChannelModal } from "./create-wizard/CreateChannelModal";

const LOAD_FAILED: Words = [
  "โหลดรายการ Channel ไม่สำเร็จ กรุณาลองใหม่",
  "Could not load the Channels. Please try again.",
];

function ChannelsHeader({ onCreate }: { onCreate: () => void }) {
  const tr = trFor(useAppLocale());
  return (
    <PageHeader
        titleInTopbar
      title={tr("Channel ทั้งหมด", "All Channels")}
      subtitle={tr("ดูและจัดการ Channel ทั้งหมดในที่เดียว", "Manage and monitor all your channels, grouped by type, location, and purpose.")}
      actions={
        <button type="button" onClick={onCreate} className={buttonClasses("primary")}>
          <PlusIcon />
          {tr("สร้าง Channel", "Create Channel")}
        </button>
      }
    />
  );
}

export function ChannelsListPage() {
  const [listed, setChannels] = useState<ChannelListItem[] | null>(null);
  const locale = useAppLocale();
  const [failure, setFailure] = useState<KeptError | null>(null);
  const error = failure?.say(trFor(locale)) ?? null;
  const [retrying, setRetrying] = useState(false);
  const searchParams = useSearchParams();
  // Now & Next links here with ?channel=<id> to open that Channel's panel. The list-state hook then rewrites
  // the URL without it, so a reload loses the panel (ADR 0084 §7); an id outside the list selects nothing.
  const [selectedId, setSelectedId] = useState<string | null>(() => searchParams.get("channel"));
  // #115: the dashboard's "Add Channel" quick action links here with ?create=1 so it opens
  // the same creation flow as this page's own "Create Channel" button, instead of a dead route.
  // Read from useSearchParams(), not window: a window branch renders false on the server and true
  // on the client, so ?create=1 hydrated with an extra <dialog>.
  const [isCreateOpen, setIsCreateOpen] = useState(() => searchParams.get("create") === "1");
  const detailTriggerRef = useRef<HTMLButtonElement | null>(null);

  // Independent of `channels`/`error` above: Now Playing and the Channel Groups tile degrade on
  // their own (a "–" cell, a skeleton tile) without blocking the Channels list itself.
  const nowNext = useNowNextRows();
  const rows = nowNext.data?.rows;
  const occurrences = useMemo(() => indexNowNextByChannel(rows ?? []), [rows]);
  const channels = useMemo(() => listed && withLiveHealth(listed, rows ?? []), [listed, rows]);
  const [groupCount, setGroupCount] = useState<number | null>(null);

  // Initial state from useSearchParams(), not window.location: on a client-side
  // navigation (a <Link> to ".../channels?q=kiosk", or the Topbar search) this
  // renders before the browser URL updates, so window.location still held the
  // previous page's query and the incoming ?q= was dropped and then wiped from
  // the URL. Same source the Playlists/Layouts/Compositions lists use.
  const [state, setState] = useState(() => readListState(new URLSearchParams(searchParams.toString())));

  const restore = useCallback(() => {
    setState(readListState(new URLSearchParams(window.location.search)));
  }, []);
  // An empty query string is exactly the "everything is at its default" signal, so it
  // doubles as the test for whether "Clear all" would do anything. Resetting the whole
  // ListState at once is the entire handler here — this page already holds it as one object.
  const qs = writeListState(state);
  useListUrlState(qs, restore);
  const handleClearAll = () => setState(DEFAULT_STATE);

  const load = useCallback(() => {
    return fetchChannels().then((data) => {
      setChannels(data);
      setFailure(null);
    });
  }, []);

  useEffect(() => {
    let alive = true;
    load().catch((caught) => {
      if (!alive) return;
      setFailure(keepApiError(caught, LOAD_FAILED));
    });
    // The Groups tile is a read-only extra — a failure here shows as a skeleton rather than the
    // page-level LoadError, so it must not throw into `load()`.
    fetchChannelGroupsCount()
      .then((count) => alive && setGroupCount(count))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [load]);

  const retry = () => {
    setRetrying(true);
    load()
      .catch((caught) => setFailure(keepApiError(caught, LOAD_FAILED)))
      .finally(() => setRetrying(false));
  };

  const summary = useMemo(() => (channels === null ? null : summarizeChannels(channels)), [channels]);

  const { filtered, page } = useMemo(() => {
    if (channels === null) return { filtered: [], page: { rows: [], page: 1, totalPages: 1 } };
    const filtered = filterChannels(channels, state.filters);
    const sorted = sortChannels(filtered, state.sort);
    const page = paginate(sorted, state.page, state.perPage);
    return { filtered, page };
  }, [channels, state]);

  const selected = filtered.find((channel) => channel.id === selectedId) ?? null;
  const hasFilters =
    state.filters.search.trim() !== "" ||
    state.filters.type !== "all" ||
    state.filters.status !== "all" ||
    state.filters.lifecycle !== "all";

  const handleChanged = (updated: ChannelListItem) => {
    setChannels((current) => current?.map((c) => (c.id === updated.id ? updated : c)) ?? current);
  };

  const handleDeleted = (id: string) => {
    setChannels((current) => current?.filter((c) => c.id !== id) ?? current);
  };

  const handleCreated = (created: ChannelDetail) => {
    setChannels((current) => (current ? [created, ...current] : current));
  };

  if (error?.kind === "forbidden") {
    return (
      <div data-testid="channels-list">
        <NoAccess message={error.message} />
      </div>
    );
  }

  return (
    <div
      data-testid="channels-list"
      className={
        selected
          ? "grid h-full grid-cols-1 grid-rows-[auto_auto_minmax(0,1fr)] gap-5 xl:grid-cols-[minmax(0,1fr)_360px]"
          : "flex h-full flex-col gap-5"
      }
    >
      <div className={selected ? "xl:col-span-2" : undefined}>
        <ChannelsHeader onCreate={() => setIsCreateOpen(true)} />
      </div>
      {!(channels === null && error !== null) && (
        <ChannelSummaryTiles summary={summary} groupCount={groupCount} className={selected ? "xl:col-start-1" : undefined} />
      )}

      {channels === null && error === null ? (
        <TableSkeleton />
      ) : channels === null && error !== null ? (
        <LoadError error={error} retrying={retrying} onRetry={retry} />
      ) : (
        <div
          className={
            selected
              ? "min-h-0 min-w-0 xl:col-start-1 xl:row-start-3"
              : "flex min-h-0 min-w-0 flex-1"
          }
        >
          <Card className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
            <ChannelFiltersBar
              value={state.filters}
              sort={state.sort}
              onClearAll={qs === "" ? undefined : handleClearAll}
              onChange={(filters) => setState({ ...state, filters, page: 1 })}
              onSortChange={(sort) => setState({ ...state, sort, page: 1 })}
            />

            {filtered.length === 0 ? (
              <ListEmpty
                isEmpty={channels!.length === 0}
                hasFilters={hasFilters}
                onClearFilters={handleClearAll}
              />
            ) : (
              <>
                <ChannelTable
                  channels={page.rows}
                  nowNext={occurrences}
                  sort={state.sort}
                  onSortChange={(key) =>
                    setState({
                      ...state,
                      sort: { key, dir: state.sort.key === key && state.sort.dir === "desc" ? "asc" : "desc" },
                      page: 1,
                    })
                  }
                  selectedId={selectedId}
                  onSelect={(channel, trigger) => {
                    if (trigger && selectedId === channel.id) {
                      setSelectedId(null);
                      return;
                    }
                    detailTriggerRef.current =
                      trigger ??
                      (document.getElementById(`channel-detail-trigger-${channel.id}`) as HTMLButtonElement | null);
                    setSelectedId(channel.id);
                  }}
                  onChanged={handleChanged}
                  onDeleted={handleDeleted}
                />
                <div className="shrink-0 border-t border-border px-4 py-3">
                  <Pagination
                    page={page.page}
                    totalPages={page.totalPages}
                    perPage={state.perPage}
                    totalItems={filtered.length}
                    rangeStart={(page.page - 1) * state.perPage + 1}
                    rangeEnd={Math.min(page.page * state.perPage, filtered.length)}
                    itemLabel={trFor(locale)("Channel", "channels")}
                    locale={locale}
                    onPageChange={(p) => setState({ ...state, page: p })}
                    onPerPageChange={(per) => setState({ ...state, perPage: per, page: 1 })}
                  />
                </div>
              </>
            )}
          </Card>

        </div>
      )}

      {selected && (
        <div className="min-h-0 xl:col-start-2 xl:row-start-2 xl:row-span-2">
          <ChannelDetailPanel
            channel={selected}
            nowNext={nowNext}
            onClose={() => {
              const trigger = detailTriggerRef.current;
              setSelectedId(null);
              requestAnimationFrame(() => trigger?.focus());
            }}
            onChanged={handleChanged}
          />
        </div>
      )}

      {isCreateOpen && (
        <CreateChannelModal
          onClose={() => setIsCreateOpen(false)}
          onCreated={handleCreated}
          onViewChannel={(channelId) => setSelectedId(channelId)}
        />
      )}
    </div>
  );
}
