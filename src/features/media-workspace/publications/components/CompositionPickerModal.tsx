"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Skeleton } from "@/components/ui/Skeleton";
import { ExternalLinkIcon, GridIcon, ListIcon, MonitorIcon, SearchIcon } from "@/components/ui/icons";
import { usePreviewUrls } from "@/hooks/usePreviewUrls";
import { useAppLocale } from "@/lib/use-app-locale";
import { fetchContentFolders } from "@/lib/api/media-api";
import type { ContentFolder } from "@/types/domain";
import { fetchComposition, fetchCompositionLibrary } from "@/features/media-workspace/compositions/services/compositions-api";
import type { CompositionDetail, CompositionLibraryItem } from "@/features/media-workspace/compositions/types";
import {
  defaultCompositionPickerFilters,
  filterCompositionPickerItems,
  type CompositionPickerFilters,
} from "../composition-picker-filter";
import { pickerCopy } from "../picker-copy";
import { pickerFolderCounts, pickerFolderMatcher, type PickerFolder } from "../picker-folder";
import { PickerFolderSection } from "./PickerFolderSection";
import { aspectRatioLabel, LayoutDetail, LayoutGridCard, LayoutRow } from "./CompositionPickerCards";
import { PickerFilterChoice, PickerFilterPanel, PickerFilterSection } from "./PickerPanels";

const PER_PAGE = 9;

const zoneAssetIds = (item: CompositionLibraryItem) =>
  (item.previewZones ?? []).map((zone) => zone.firstAssetId).filter((id): id is string => !!id);

export function CompositionPickerModal({ selectedId, onClose, onSelect }: { selectedId: string | null; onClose: () => void; onSelect: (id: string) => void }) {
  const locale = useAppLocale();
  const copy = pickerCopy(locale);
  const text = copy.layout;
  const [items, setItems] = useState<CompositionLibraryItem[] | null>(null);
  const [hasError, setHasError] = useState(false);
  const [filters, setFilters] = useState(defaultCompositionPickerFilters);
  const [folders, setFolders] = useState<ContentFolder[]>([]);
  const [folder, setFolder] = useState<PickerFolder>("all");
  const [stagedId, setStagedId] = useState(selectedId);
  const [detailResult, setDetailResult] = useState<{ id: string; detail: CompositionDetail } | null>(null);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<"newest" | "oldest" | "name">("newest");
  const [view, setView] = useState<"grid" | "list">("list");
  const [zonesExpanded, setZonesExpanded] = useState(false);

  useEffect(() => {
    let alive = true;
    // ADR 0114: only Active Layouts are offered, so Core filters; a bound Layout that is not
    // Active is dropped from the selection instead of staying selectable.
    // ponytail: the endpoint's maximum page covers today's picker; page through it above 50 Active Layouts.
    fetchCompositionLibrary({ pageSize: 50, status: "active" })
      .then((response) => {
        if (!alive) return;
        setItems(response.data);
        setStagedId((current) => (current && response.data.some((row) => row.id === current) ? current : null));
      })
      .catch(() => { if (alive) setHasError(true); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let alive = true;
    // Folders only narrow the list; without them the picker still works.
    fetchContentFolders("composition").then((rows) => { if (alive) setFolders(rows); }).catch(() => undefined);
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!stagedId) return;
    let alive = true;
    fetchComposition(stagedId).then((detail) => { if (alive) setDetailResult({ id: stagedId, detail }); }).catch(() => undefined);
    return () => { alive = false; };
  }, [stagedId]);

  const filtered = useMemo(
    () => filterCompositionPickerItems(items ?? [], filters).filter((row) => pickerFolderMatcher(folder, folders)(row.folderId)),
    [items, filters, folder, folders],
  );
  const folderCounts = useMemo(() => pickerFolderCounts((items ?? []).map((row) => row.folderId), folders), [items, folders]);
  const sorted = useMemo(
    () =>
      [...filtered].sort((a, b) => {
        if (sort === "name") return a.name.localeCompare(b.name);
        const comparison = (b.updated_at ?? b.created_at ?? "").localeCompare(a.updated_at ?? a.created_at ?? "");
        return sort === "oldest" ? -comparison : comparison;
      }),
    [filtered, sort],
  );
  const totalPages = Math.max(1, Math.ceil(sorted.length / PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const visible = sorted.slice((currentPage - 1) * PER_PAGE, currentPage * PER_PAGE);
  const selected = items?.find((item) => item.id === stagedId);
  const detail = detailResult?.id === stagedId ? detailResult.detail : null;
  const covers = useMemo(() => [...new Set([...visible, ...(selected ? [selected] : [])].flatMap(zoneAssetIds))], [visible, selected]);
  const previews = usePreviewUrls(covers);
  const aspectRatios = useMemo(
    () => [...new Set((items ?? []).map((item) => item.referenceResolution).filter((value): value is string => !!value))].sort(),
    [items],
  );
  const update = (next: Partial<CompositionPickerFilters>) => { setFilters((current) => ({ ...current, ...next })); setPage(1); };
  const selectItem = (id: string) => { setStagedId(id); setZonesExpanded(false); };

  const footer = (
    <div className="flex min-w-0 flex-1 items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3">
        <span className="shrink-0 text-xs font-medium text-muted-foreground">{copy.selectedCount(stagedId ? 1 : 0)}</span>
        {selected && (
          <span className="inline-flex max-w-64 items-center gap-2 rounded-lg border border-primary/30 bg-accent px-2 py-1 text-xs text-muted-foreground">
            <span className="truncate">{selected.name}</span>
            <button type="button" onClick={() => setStagedId(null)} aria-label={copy.remove(selected.name)} className="text-muted-foreground hover:text-foreground">×</button>
          </span>
        )}
      </div>
      <div className="flex shrink-0 gap-2">
        <button type="button" onClick={onClose} className="rounded-lg border border-border px-5 py-2 text-sm font-medium text-muted-foreground hover:bg-muted">{copy.cancel}</button>
        <button type="button" disabled={!stagedId} onClick={() => stagedId && onSelect(stagedId)} className="rounded-lg bg-primary px-6 py-2 text-sm font-medium text-primary-foreground hover:bg-primary disabled:opacity-50">{copy.select}</button>
      </div>
    </div>
  );

  return (
    <Modal open onClose={onClose} title={text.title} size="preview" showCloseButton footer={footer}>
      <p className="-mt-2 text-xs text-muted-foreground">{text.hint}</p>
      <div className="mt-1 flex items-center gap-2 border-y border-border py-3">
        <label className="relative min-w-64 flex-1">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={filters.query}
            onChange={(event) => update({ query: event.target.value })}
            placeholder={text.search}
            className="w-full rounded-lg border border-border py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring/30"
          />
        </label>
        <Link href="/media-workspace/layouts" target="_blank" className="inline-flex items-center gap-1 px-2 py-2 text-sm font-medium text-primary">
          {text.library} <ExternalLinkIcon />
        </Link>
      </div>
      <div className="grid h-[min(42rem,calc(100vh-15rem))] min-h-[30rem] grid-cols-[11rem_minmax(0,1fr)_16rem] overflow-hidden border-b border-border">
        <PickerFilterPanel onClear={() => { setFilters(defaultCompositionPickerFilters); setFolder("all"); setPage(1); }}>
          <PickerFolderSection folders={folders} counts={folderCounts} value={folder} onChange={(next) => { setFolder(next); setPage(1); }} />
          <PickerFilterSection label={text.orientation} divided>
            <div role="radiogroup" aria-label={text.orientation}>
              <PickerFilterChoice checked={filters.orientation === "all"} label={text.allOrientations} onClick={() => update({ orientation: "all" })} />
              <PickerFilterChoice
                checked={filters.orientation === "landscape"}
                label={text.landscape}
                marker={<MonitorIcon className="h-3.5 w-3.5 text-muted-foreground" />}
                onClick={() => update({ orientation: "landscape" })}
              />
              <PickerFilterChoice
                checked={filters.orientation === "portrait"}
                label={text.portrait}
                marker={<MonitorIcon className="h-3.5 w-3.5 rotate-90 text-muted-foreground" />}
                onClick={() => update({ orientation: "portrait" })}
              />
            </div>
          </PickerFilterSection>
          <PickerFilterSection label={text.aspectRatio} divided>
            <div role="radiogroup" aria-label={text.aspectRatio}>
              <PickerFilterChoice checked={filters.aspectRatio === "all"} label={text.allRatios} onClick={() => update({ aspectRatio: "all" })} />
              {aspectRatios.map((resolution) => (
                <PickerFilterChoice
                  key={resolution}
                  checked={filters.aspectRatio === resolution}
                  label={aspectRatioLabel(resolution)}
                  onClick={() => update({ aspectRatio: resolution })}
                />
              ))}
            </div>
          </PickerFilterSection>
        </PickerFilterPanel>
        <section className="flex min-w-0 flex-col overflow-hidden p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">{items === null && !hasError ? text.loading : hasError ? text.loadFailed : text.found(sorted.length)}</p>
            <div className="flex items-center gap-2">
              <select
                aria-label={copy.sort}
                value={sort}
                onChange={(event) => setSort(event.target.value as typeof sort)}
                className="rounded-lg border border-border px-2 py-1.5 text-xs"
              >
                <option value="newest">{copy.sortNewest}</option>
                <option value="oldest">{copy.sortOldest}</option>
                <option value="name">{copy.sortName}</option>
              </select>
              <div className="flex rounded-lg border border-border p-0.5">
                <button type="button" onClick={() => setView("grid")} aria-label={copy.gridView} className={`rounded p-1.5 ${view === "grid" ? "bg-accent text-primary" : "text-muted-foreground"}`}><GridIcon /></button>
                <button type="button" onClick={() => setView("list")} aria-label={copy.listView} className={`rounded p-1.5 ${view === "list" ? "bg-accent text-primary" : "text-muted-foreground"}`}><ListIcon /></button>
              </div>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            {items === null && !hasError ? (
              <div className="space-y-2">{Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-[4.5rem] rounded-xl" />)}</div>
            ) : view === "grid" ? (
              <div className="grid grid-cols-3 gap-3">
                {visible.map((item) => (
                  <LayoutGridCard key={item.id} item={item} selected={stagedId === item.id} previews={previews} onSelect={() => selectItem(item.id)} />
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {visible.map((item) => (
                  <LayoutRow key={item.id} item={item} selected={stagedId === item.id} previews={previews} onSelect={() => selectItem(item.id)} />
                ))}
              </div>
            )}
            {items !== null && !hasError && !visible.length && <p className="py-12 text-center text-sm text-muted-foreground">{text.noMatch}</p>}
          </div>
          <div className="shrink-0 border-t border-border bg-card">
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              perPage={PER_PAGE}
              perPageOptions={[PER_PAGE]}
              totalItems={sorted.length}
              rangeStart={sorted.length ? (currentPage - 1) * PER_PAGE + 1 : 0}
              rangeEnd={Math.min(currentPage * PER_PAGE, sorted.length)}
              itemLabel={text.paging}
              locale={locale}
              onPageChange={setPage}
              onPerPageChange={() => undefined}
            />
          </div>
        </section>
        <aside className="overflow-y-auto border-l border-border">
          {selected ? (
            <LayoutDetail item={selected} detail={detail} previews={previews} expanded={zonesExpanded} onToggle={() => setZonesExpanded((value) => !value)} />
          ) : (
            <p className="p-5 text-sm text-muted-foreground">{text.pick}</p>
          )}
        </aside>
      </div>
    </Modal>
  );
}
