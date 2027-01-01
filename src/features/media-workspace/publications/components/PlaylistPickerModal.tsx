"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Skeleton } from "@/components/ui/Skeleton";
import { ExternalLinkIcon, GridIcon, ListIcon, SearchIcon } from "@/components/ui/icons";
import { usePreviewUrls } from "@/hooks/usePreviewUrls";
import { useAppLocale } from "@/lib/use-app-locale";
import { fetchContentFolders, fetchPlaylist, fetchPlaylists } from "@/lib/api/media-api";
import type { ContentFolder, PlaylistDetail, PlaylistListItem } from "@/types/domain";
import { defaultPlaylistPickerFilters, filterPlaylistPickerItems, type PlaylistPickerFilters } from "../playlist-picker-filter";
import { pickerCopy } from "../picker-copy";
import { pickerFolderCounts, pickerFolderMatcher, type PickerFolder } from "../picker-folder";
import { PickerFolderSection } from "./PickerFolderSection";
import { PickerFilterChoice, PickerFilterPanel, PickerFilterSection } from "./PickerPanels";
import { coverId, PlaylistDetailPanel, PlaylistGridCard, PlaylistRow } from "./PlaylistPickerCards";

const PER_PAGE = 9;

export function PlaylistPickerModal({ selectedId, onClose, onSelect }: { selectedId: string | null; onClose: () => void; onSelect: (id: string) => void }) {
  const locale = useAppLocale();
  const copy = pickerCopy(locale);
  const text = copy.playlist;
  const [playlists, setPlaylists] = useState<PlaylistListItem[] | null>(null);
  const [hasError, setHasError] = useState(false);
  const [filters, setFilters] = useState(defaultPlaylistPickerFilters);
  const [folders, setFolders] = useState<ContentFolder[]>([]);
  const [folder, setFolder] = useState<PickerFolder>("all");
  const [stagedId, setStagedId] = useState(selectedId);
  const [detailResult, setDetailResult] = useState<{ id: string; detail: PlaylistDetail } | null>(null);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<"newest" | "oldest" | "name">("newest");
  const [view, setView] = useState<"grid" | "list">("list");
  const [contentExpanded, setContentExpanded] = useState(false);

  useEffect(() => {
    let alive = true;
    // #404: drafts are listed too — the Draft filter matched nothing, and the editor's Publish already sends drafts here.
    fetchPlaylists(true).then((rows) => { if (alive) setPlaylists(rows); }).catch(() => { if (alive) setHasError(true); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let alive = true;
    // Folders only narrow the list; without them the picker still works.
    fetchContentFolders("playlist").then((rows) => { if (alive) setFolders(rows); }).catch(() => undefined);
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!stagedId) return;
    let alive = true;
    fetchPlaylist(stagedId).then((detail) => { if (alive) setDetailResult({ id: stagedId, detail }); }).catch(() => undefined);
    return () => { alive = false; };
  }, [stagedId]);

  const filtered = useMemo(
    () => filterPlaylistPickerItems(playlists ?? [], filters).filter((row) => pickerFolderMatcher(folder, folders)(row.folder_id)),
    [playlists, filters, folder, folders],
  );
  const folderCounts = useMemo(() => pickerFolderCounts((playlists ?? []).map((row) => row.folder_id), folders), [playlists, folders]);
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
  const selected = playlists?.find((row) => row.id === stagedId);
  const detail = detailResult?.id === stagedId ? detailResult.detail : null;
  const covers = useMemo(
    () => [...new Set([...visible, ...(selected ? [selected] : [])].map(coverId).filter((id): id is string => !!id))],
    [visible, selected],
  );
  const previews = usePreviewUrls(covers);
  const creators = useMemo(
    () => [...new Map((playlists ?? []).flatMap((row) => (row.created_by ? [[row.created_by.id, row.created_by]] : []))).values()],
    [playlists],
  );
  const tags = useMemo(
    () => [...new Map((playlists ?? []).flatMap((row) => (row.tags ?? []).map((tag) => [tag.id, tag]))).values()],
    [playlists],
  );
  const update = (next: Partial<PlaylistPickerFilters>) => { setFilters((current) => ({ ...current, ...next })); setPage(1); };
  const selectPlaylist = (id: string) => { setStagedId(id); setContentExpanded(false); };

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
        <Link href="/media-workspace/playlists" target="_blank" className="inline-flex items-center gap-1 px-2 py-2 text-sm font-medium text-primary">
          {text.library} <ExternalLinkIcon />
        </Link>
      </div>
      <div className="grid h-[min(42rem,calc(100vh-15rem))] min-h-[30rem] grid-cols-[11rem_minmax(0,1fr)_16rem] overflow-hidden border-b border-border">
        <PickerFilterPanel onClear={() => { setFilters(defaultPlaylistPickerFilters); setFolder("all"); setPage(1); }}>
          <PickerFolderSection folders={folders} counts={folderCounts} value={folder} onChange={(next) => { setFolder(next); setPage(1); }} />
          <PickerFilterSection label={copy.status} divided>
            <div role="radiogroup" aria-label={copy.status}>
              <PickerFilterChoice checked={filters.status === "all"} label={text.allStatus} onClick={() => update({ status: "all" })} />
              <PickerFilterChoice
                checked={filters.status === "active"}
                label="Active"
                marker={<span className="h-2 w-2 rounded-full bg-success" />}
                onClick={() => update({ status: "active" })}
              />
              <PickerFilterChoice
                checked={filters.status === "draft"}
                label="Draft"
                marker={<span className="h-2 w-2 rounded-full bg-border" />}
                onClick={() => update({ status: "draft" })}
              />
            </div>
          </PickerFilterSection>
          <PickerFilterSection label={text.duration} divided>
            <div className="flex items-center gap-1">
              <input
                aria-label={text.minDuration}
                inputMode="numeric"
                value={filters.minDuration}
                onChange={(event) => update({ minDuration: event.target.value })}
                placeholder={text.min}
                className="min-w-0 rounded-lg border border-border px-2 py-2 text-xs"
              />
              <span className="text-2xs text-muted-foreground">{text.to}</span>
              <input
                aria-label={text.maxDuration}
                inputMode="numeric"
                value={filters.maxDuration}
                onChange={(event) => update({ maxDuration: event.target.value })}
                placeholder={text.max}
                className="min-w-0 rounded-lg border border-border px-2 py-2 text-xs"
              />
            </div>
          </PickerFilterSection>
          <PickerFilterSection label={copy.createdBy} divided>
            <select aria-label={copy.createdBy} value={filters.creatorId} onChange={(event) => update({ creatorId: event.target.value })} className="w-full rounded-lg border border-border px-2 py-2 text-xs">
              <option value="">{text.allCreators}</option>
              {creators.map((creator) => <option key={creator.id} value={creator.id}>{creator.display_name}</option>)}
            </select>
          </PickerFilterSection>
          <PickerFilterSection label="Tags" divided>
            <select aria-label="Tag" value={filters.tagId} onChange={(event) => update({ tagId: event.target.value })} className="w-full rounded-lg border border-border px-2 py-2 text-xs">
              <option value="">{text.allTags}</option>
              {tags.map((tag) => <option key={tag.id} value={tag.id}>{tag.name}</option>)}
            </select>
          </PickerFilterSection>
        </PickerFilterPanel>
        <section className="flex min-w-0 flex-col overflow-hidden p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">{playlists === null && !hasError ? text.loading : hasError ? text.loadFailed : text.found(sorted.length)}</p>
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
            {playlists === null && !hasError ? (
              <div className="space-y-2">{Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-[4.5rem] rounded-xl" />)}</div>
            ) : view === "grid" ? (
              <div className="grid grid-cols-3 gap-3">
                {visible.map((playlist) => (
                  <PlaylistGridCard key={playlist.id} playlist={playlist} selected={stagedId === playlist.id} previews={previews} onSelect={() => selectPlaylist(playlist.id)} />
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {visible.map((playlist) => (
                  <PlaylistRow key={playlist.id} playlist={playlist} selected={stagedId === playlist.id} previews={previews} onSelect={() => selectPlaylist(playlist.id)} />
                ))}
              </div>
            )}
            {playlists !== null && !hasError && !visible.length && <p className="py-12 text-center text-sm text-muted-foreground">{text.noMatch}</p>}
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
            <PlaylistDetailPanel playlist={selected} detail={detail} previews={previews} expanded={contentExpanded} onToggle={() => setContentExpanded((value) => !value)} />
          ) : (
            <p className="p-5 text-sm text-muted-foreground">{text.pick}</p>
          )}
        </aside>
      </div>
    </Modal>
  );
}
