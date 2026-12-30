"use client";

import { useMemo, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ExternalLinkIcon, GridIcon, ImageIcon, ListIcon, PlayIcon, SearchIcon, YouTubeLiveIcon } from "@/components/ui/icons";
import { assetCoverUrl } from "@/lib/youtube";
import { Badge } from "@/components/ui/Badge";
import { MediaThumb } from "@/components/ui/MediaThumb";
import { mediaThumbUrls } from "@/lib/media-thumb-urls";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { usePreviewUrls } from "@/hooks/usePreviewUrls";
import { downloadBytes, formatBytes } from "@/features/media-workspace/playlists/totals";
import { useAppLocale } from "@/lib/use-app-locale";
import type { MediaAsset, Tag } from "@/types/domain";
import { assetKind, defaultAssetPickerFilters, filterAssets, type AssetPickerFilters } from "../asset-filter";
import { trFor } from "../delivery-copy";
import { contentTypeText } from "../program-text";
import { ReadinessBadge } from "../../assets/components/ReadinessBadge";
import { isRefusal, playbackReadiness } from "../../assets/upload/playback-readiness";
import { useLiveAssets } from "../../assets/use-live-assets";
import { mediaStatus } from "../../media-status";
import { AssetCard } from "./AssetCard";

const PER_PAGE_OPTIONS = [9, 18, 36];
/** Status names stay English, like their badges. "All" is added in the operator's language. */
const STATUS_OPTIONS = [
  { value: "ready", label: "Ready" },
  { value: "draft", label: "Draft" },
  { value: "archived", label: "Archived" },
  { value: "expired", label: "Expired" },
];

function FilterChoice({ checked, disabled = false, icon, label, onClick }: { checked: boolean; disabled?: boolean; icon?: ReactNode; label: string; onClick: () => void }) {
  return <button type="button" role="checkbox" aria-checked={checked} disabled={disabled} onClick={onClick} className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left text-xs text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-40"><span className={`grid h-3.5 w-3.5 shrink-0 place-items-center rounded border text-2xs ${checked ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>{checked ? "✓" : ""}</span>{icon}{label}</button>;
}

function AssetDetail({ asset, previewUrl, thumbnailUrl }: { asset?: MediaAsset; previewUrl?: string; thumbnailUrl?: string }) {
  const tr = trFor(useAppLocale());
  if (!asset) return <p className="p-5 text-sm text-muted-foreground">{tr("เลือกไฟล์เพื่อดูรายละเอียด", "Pick a file to see its details")}</p>;
  const filename = asset.file?.original_filename ?? asset.title ?? asset.id;
  const imageUrl = assetCoverUrl(asset, thumbnailUrl ?? (assetKind(asset) === "image" ? previewUrl : undefined));
  const bytes = downloadBytes(asset);
  const fields = [
    [tr("ประเภท", tr("ประเภท", "Type")), contentTypeText(assetKind(asset), tr)],
    [tr("ความละเอียด", tr("ความละเอียด", "Resolution")), asset.width && asset.height ? `${asset.width} × ${asset.height}` : "—"],
    [tr("ระยะเวลา", tr("ระยะเวลา", "Duration")), asset.duration_seconds ? `${Math.round(asset.duration_seconds)}s` : "—"],
    [tr("ขนาดไฟล์", "File size"), bytes === undefined ? "—" : formatBytes(bytes)],
    [tr("สร้างเมื่อ", "Created"), asset.created_at ? new Date(asset.created_at).toLocaleDateString() : "—"],
    [tr("สร้างโดย", "Created by"), asset.created_by?.display_name ?? "—"],
  ];

  return <div className="space-y-4 p-4">
    <div className="relative aspect-video overflow-hidden rounded-lg bg-muted">{imageUrl && <Image src={imageUrl} alt={filename} fill sizes="260px" className="object-cover" />}</div>
    <div className="flex items-start justify-between gap-2"><h3 className="min-w-0 break-words text-sm font-semibold text-foreground">{filename}</h3>{asset.status ? <Badge variant="pill" color={mediaStatus(asset.status).color} className="shrink-0">{mediaStatus(asset.status).label}</Badge> : <span className="text-xs text-muted-foreground">—</span>}</div>
    <dl className="space-y-2 text-xs">{fields.map(([label, value]) => <div key={label} className="flex justify-between gap-3"><dt className="text-muted-foreground">{label}</dt><dd className="text-right text-foreground">{value}</dd></div>)}</dl>
    <div><p className="text-xs text-muted-foreground">{tr("แท็ก", "Tags")}</p><div className="mt-1 flex flex-wrap gap-1">{asset.tags?.length ? asset.tags.map((tag) => <span key={tag.id} className="rounded-full bg-accent px-2 py-0.5 text-2xs text-primary">{tag.name}</span>) : <span className="text-xs text-muted-foreground">—</span>}</div></div>
    <div><p className="text-xs text-muted-foreground">{tr("คำอธิบาย", "Description")}</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{asset.title ?? "—"}</p></div>
  </div>;
}

export function MediaPickerModal({ assets: loadedAssets, tags, selectedIds, loading, error, onClose, onSelect }: { assets: MediaAsset[]; tags: Tag[]; selectedIds: string[]; loading: boolean; error: string | null; onClose: () => void; onSelect: (ids: string[]) => void }) {
  const tr = trFor(useAppLocale());
  const { assets, transcodes } = useLiveAssets(loadedAssets);
  // ponytail: keep this wizard-local until #80/#81 prove a common picker contract.
  const [filters, setFilters] = useState<AssetPickerFilters>(defaultAssetPickerFilters);
  const [stagedIds, setStagedIds] = useState(selectedIds);
  const [detailId, setDetailId] = useState(selectedIds[0] ?? null);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(PER_PAGE_OPTIONS[0]);
  const [sort, setSort] = useState("newest");
  const [view, setView] = useState<"grid" | "list">("list");

  const allStatuses = tr("ทุกสถานะ", "All statuses");
  const filtered = useMemo(() => filterAssets(assets, filters), [assets, filters]);
  const visible = useMemo(() => [...filtered].sort((a, b) => sort === "oldest" ? (a.created_at ?? "").localeCompare(b.created_at ?? "") : sort === "name" ? (a.title ?? a.file?.original_filename ?? "").localeCompare(b.title ?? b.file?.original_filename ?? "") : (b.created_at ?? "").localeCompare(a.created_at ?? "")), [filtered, sort]);
  const totalPages = Math.max(1, Math.ceil(visible.length / perPage));
  const currentPage = Math.min(page, totalPages);
  const pageAssets = visible.slice((currentPage - 1) * perPage, currentPage * perPage);
  const previewIds = useMemo(() => [...new Set([...pageAssets.map((asset) => asset.id), ...stagedIds])], [pageAssets, stagedIds]);
  const previews = usePreviewUrls(previewIds);
  const detailAsset = assets.find((asset) => asset.id === detailId);
  const stagedAssets = stagedIds.flatMap((id) => assets.find((asset) => asset.id === id) ?? []);
  // The first staged asset locks the picker to its kind — a publication holds images or videos,
  // never both (ADR 0049 §5). tr("ล้างทั้งหมด", "Clear all") in the footer unlocks it.
  const lockedKind = stagedAssets.length ? assetKind(stagedAssets[0]) : null;
  // A refused file can never be published. One an older draft already holds can still be unticked.
  const canStage = (asset: MediaAsset) =>
    stagedIds.includes(asset.id) || (!isRefusal(playbackReadiness(asset)) && (lockedKind === null || assetKind(asset) === lockedKind));
  const resolutions = useMemo(() => [...new Set(assets.flatMap((asset) => asset.width && asset.height ? [`${asset.width}x${asset.height}`] : []))], [assets]);

  const update = (next: Partial<AssetPickerFilters>) => { setFilters((current) => ({ ...current, ...next })); setPage(1); };
  const toggle = (asset: MediaAsset) => {
    if (!canStage(asset)) return;
    setDetailId(asset.id);
    setStagedIds((ids) => ids.includes(asset.id) ? ids.filter((id) => id !== asset.id) : [...ids, asset.id]);
  };

  const footer = <div className="flex min-w-0 flex-1 items-center justify-between gap-4">
    <div className="flex min-w-0 items-center gap-3"><span className="shrink-0 text-xs font-medium text-muted-foreground">{tr(`เลือกแล้ว ${stagedIds.length} รายการ`, `${stagedIds.length} item${stagedIds.length === 1 ? "" : "s"} selected`)}</span>{stagedIds.length > 0 && <button type="button" onClick={() => setStagedIds([])} className="shrink-0 text-xs font-medium text-primary hover:text-primary">{tr("ล้างทั้งหมด", "Clear all")}</button>}<div className="flex min-w-0 gap-2 overflow-x-auto">{stagedAssets.map((asset) => <span key={asset.id} className="inline-flex max-w-48 shrink-0 items-center gap-2 rounded-lg border border-primary/30 bg-accent px-2 py-1 text-xs text-muted-foreground"><span className="truncate">{asset.file?.original_filename ?? asset.title ?? asset.id}</span><button type="button" onClick={() => setStagedIds((ids) => ids.filter((id) => id !== asset.id))} aria-label={tr(`เอา ${asset.title ?? asset.id} ออก`, `Remove ${asset.title ?? asset.id}`)} className="text-muted-foreground hover:text-foreground">×</button></span>)}</div></div>
    <div className="flex shrink-0 gap-2"><button type="button" onClick={onClose} className="rounded-lg border border-border px-5 py-2 text-sm font-medium text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30">{tr("ยกเลิก", "Cancel")}</button><button type="button" disabled={!stagedIds.length} onClick={() => onSelect(stagedIds)} className="rounded-lg bg-primary px-6 py-2 text-sm font-medium text-primary-foreground hover:bg-primary disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30">{tr("เลือก →", "Select →")}</button></div>
  </div>;

  return <Modal open onClose={onClose} title={tr("เลือกสื่อ", "Media Picker")} size="preview" showCloseButton footer={footer}>
    <p className="-mt-2 text-xs text-muted-foreground">{tr("เลือกสื่อที่ต้องการใช้งาน", "Pick the media this Program plays")}</p>
    <div className="mt-1 flex flex-wrap items-center gap-2 border-y border-border py-3">
      <label className="relative min-w-64 flex-1"><SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={filters.query} onChange={(event) => update({ query: event.target.value })} placeholder={tr("ค้นหาด้วยชื่อ แท็ก หรือความละเอียด…", "Search by name, tag or resolution…")} className="w-full rounded-lg border border-border py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring/30" /></label>
      <select aria-label={tr("ประเภทสื่อ", "Media type")} value={filters.kind} onChange={(event) => update({ kind: event.target.value as AssetPickerFilters["kind"] })} className="rounded-lg border border-border px-3 py-2 text-sm"><option value="all">{tr("ทุกประเภท", "All types")}</option><option value="image">{contentTypeText("image", tr)}</option><option value="video">{contentTypeText("video", tr)}</option><option value="web">YouTube live</option></select>
      <select aria-label={tr("สถานะ", "Status")} value={filters.status} onChange={(event) => update({ status: event.target.value })} className="rounded-lg border border-border px-3 py-2 text-sm"><option value="all">{allStatuses}</option>{STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
      <select aria-label={tr("ความละเอียด", "Resolution")} value={filters.resolution} onChange={(event) => update({ resolution: event.target.value })} className="rounded-lg border border-border px-3 py-2 text-sm"><option value="all">{tr("ทุกความละเอียด", "Any resolution")}</option>{resolutions.map((resolution) => <option key={resolution} value={resolution}>{resolution}</option>)}</select>
      <Link href="/media-workspace/assets" target="_blank" className="inline-flex items-center gap-1 px-2 py-2 text-sm font-medium text-primary">Media Library <ExternalLinkIcon /></Link>
    </div>
    <div className="grid h-[min(42rem,calc(100vh-15rem))] min-h-[30rem] grid-cols-[11rem_minmax(0,1fr)_16rem] overflow-hidden border-b border-border">
      <aside id="media-picker-filters" tabIndex={-1} className="overflow-y-auto border-r border-border px-3 py-4 focus:outline-none">
        <p className="mb-3 text-2xs font-semibold uppercase tracking-wider text-muted-foreground">{tr("ตัวกรอง", "Filters")}</p>
        <p className="mb-1 text-2xs font-semibold uppercase tracking-wider text-muted-foreground">{tr("ประเภท", "Type")}</p>
        <FilterChoice icon={<GridIcon className="h-3.5 w-3.5 text-primary" />} label={tr("ทุกประเภท", "All types")} checked={filters.kind === "all"} onClick={() => update({ kind: "all" })} />
        <FilterChoice icon={<ImageIcon className="h-3.5 w-3.5 text-success" />} label={tr("ภาพ", "Image")} checked={filters.kind === "image"} onClick={() => update({ kind: "image" })} />
        <FilterChoice icon={<PlayIcon className="h-3.5 w-3.5 text-t1-blue-500" />} label={tr("วิดีโอ", "Video")} checked={filters.kind === "video"} onClick={() => update({ kind: "video" })} />
        <FilterChoice icon={<YouTubeLiveIcon className="h-3.5 w-3.5 text-muted-foreground" />} label="YouTube live" checked={filters.kind === "web"} onClick={() => update({ kind: "web" })} />
        {[tr("เสียง", "Audio"), "HTML", tr("เอกสาร", "Document")].map((label) => <FilterChoice key={label} icon={<span className="h-2 w-2 rounded-full bg-border" />} label={label} checked={false} disabled onClick={() => undefined} />)}
        <div className="my-3 border-t border-border" />
        <p className="mb-1 text-2xs font-semibold uppercase tracking-wider text-muted-foreground">{tr("สถานะ", "Status")}</p>
        <FilterChoice icon={<span className="h-2 w-2 rounded-full bg-primary" />} label={allStatuses} checked={filters.status === "all"} onClick={() => update({ status: "all" })} />
        {STATUS_OPTIONS.map((option, index) => <FilterChoice key={option.value} icon={<span className={`h-2 w-2 rounded-full ${["bg-success", "bg-warning", "bg-border", "bg-error"][index]}`} />} label={option.label} checked={filters.status === option.value} onClick={() => update({ status: option.value })} />)}
        <div className="my-3 border-t border-border" />
        <p className="mb-2 text-2xs font-semibold uppercase tracking-wider text-muted-foreground">{tr("ระยะเวลา", "Duration")}</p>
        <div className="flex items-center gap-1"><input aria-label={tr("ระยะเวลาต่ำสุด", "Minimum duration")} inputMode="numeric" value={filters.minDuration} onChange={(event) => update({ minDuration: event.target.value })} placeholder={tr("ต่ำสุด", "Min")} className="min-w-0 rounded border border-border px-2 py-1.5 text-xs" /><span className="text-muted-foreground">–</span><input aria-label={tr("ระยะเวลาสูงสุด", "Maximum duration")} inputMode="numeric" value={filters.maxDuration} onChange={(event) => update({ maxDuration: event.target.value })} placeholder={tr("สูงสุด", "Max")} className="min-w-0 rounded border border-border px-2 py-1.5 text-xs" /></div>
        <p className="mb-2 mt-4 text-2xs font-semibold uppercase tracking-wider text-muted-foreground">{tr("แท็ก", "Tags")}</p>
        <select aria-label={tr("แท็ก", "Tag")} value={filters.tagId ?? ""} onChange={(event) => update({ tagId: event.target.value || null })} className="w-full rounded-lg border border-border px-2 py-2 text-xs"><option value="">{tr("เลือกแท็ก", "Choose a tag")}</option>{tags.map((tag) => <option key={tag.id} value={tag.id}>{tag.name}</option>)}</select>
      </aside>
      <section className="flex min-w-0 flex-col overflow-hidden p-4">
        <div className="mb-3 flex items-center justify-between gap-3"><p className="text-xs font-medium text-muted-foreground">{loading ? tr("กำลังโหลดสื่อ…", "Loading media…") : error ?? tr(`พบ ${visible.length} รายการ`, `${visible.length} items found`)}{lockedKind && <span className="ml-2 font-normal text-muted-foreground">· {tr(`${contentTypeText(lockedKind)}เท่านั้น — กด ล้างทั้งหมด เพื่อสลับชนิด`, `${contentTypeText(lockedKind, tr)} only. Use Clear all to switch type.`)}</span>}</p><div className="flex items-center gap-2"><select aria-label={tr("เรียงลำดับสื่อ", "Sort media")} value={sort} onChange={(event) => setSort(event.target.value)} className="rounded-lg border border-border px-2 py-1.5 text-xs"><option value="newest">{tr("เรียง: ใหม่สุด", "Sort by: Newest")}</option><option value="oldest">{tr("เรียง: เก่าสุด", "Sort by: Oldest")}</option><option value="name">{tr("เรียง: ชื่อ", "Sort by: Name")}</option></select><div className="flex rounded-lg border border-border p-0.5"><button type="button" onClick={() => setView("grid")} aria-label={tr("มุมมองตาราง", "Grid view")} className={`rounded p-1.5 ${view === "grid" ? "bg-accent text-primary" : "text-muted-foreground"}`}><GridIcon /></button><button type="button" onClick={() => setView("list")} aria-label={tr("มุมมองรายการ", "List view")} className={`rounded p-1.5 ${view === "list" ? "bg-accent text-primary" : "text-muted-foreground"}`}><ListIcon /></button></div></div></div>
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {view === "grid" ? (
            <div className="grid grid-cols-3 gap-3">
              {pageAssets.map((asset) => (
                <AssetCard
                  key={asset.id}
                  kind="asset"
                  asset={asset}
                  transcode={transcodes[asset.id]}
                  aspect="video"
                  previewUrl={assetCoverUrl(asset, previews.urls[asset.id])}
                  thumbnailUrl={previews.thumbnailUrls[asset.id]}
                  selected={stagedIds.includes(asset.id)}
                  onSelect={() => toggle(asset)}
                  disabled={!canStage(asset)}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {pageAssets.map((asset) => {
                const isSelected = stagedIds.includes(asset.id);
                const label = asset.title ?? asset.file?.original_filename ?? asset.id;
                const status = asset.status === "ready" ? "Active" : asset.status ?? "—";
                const readiness = playbackReadiness(asset);
                return (
                  <button
                    key={asset.id}
                    type="button"
                    disabled={!canStage(asset)}
                    onClick={() => toggle(asset)}
                    className={`grid w-full grid-cols-[1.5rem_5rem_minmax(0,1fr)_7rem] items-center gap-3 rounded-xl border p-2 text-left transition-colors ${isSelected ? "border-primary bg-accent ring-1 ring-primary/30" : "border-border hover:border-border hover:bg-muted"} ${isRefusal(readiness) ? "disabled:cursor-not-allowed" : "disabled:opacity-50"}`}
                  >
                    <span className={`grid h-5 w-5 place-items-center rounded-full border text-2xs ${isSelected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>
                      {isSelected ? "✓" : ""}
                    </span>
                    <MediaThumb
                      {...mediaThumbUrls(previews, asset.id, asset)}
                      kind={asset.kind}
                      mimeType={asset.file?.mime_type}
                      alt={label}
                      className="aspect-video h-12 w-20 rounded-lg"
                    />
                    <span className="min-w-0">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-foreground">{label}</span>
                        {asset.tags?.[0] && <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-2xs font-medium text-primary">{asset.tags[0].name}</span>}
                      </span>
                      <span className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-ui text-muted-foreground">
                        <span>{contentTypeText(assetKind(asset), tr)}</span>
                        <span>{asset.width && asset.height ? `${asset.width} × ${asset.height}` : tr("ไม่ทราบความละเอียด", "No resolution")}</span>
                        <span>{asset.duration_seconds ? `${Math.round(asset.duration_seconds)}s` : tr("ภาพนิ่ง", "Still image")}</span>
                        <span>
                          {asset.updated_at || asset.created_at
                            ? `${tr("อัปเดต", "Updated")} ${new Date(asset.updated_at ?? asset.created_at!).toLocaleDateString(tr("th-TH-u-ca-gregory", "en-GB"), { day: "numeric", month: "short", year: "numeric" })}`
                            : ""}
                        </span>
                      </span>
                    </span>
                    <span className="text-right">
                      {readiness === "converting" || isRefusal(readiness) ? (
                        <ReadinessBadge asset={asset} transcode={transcodes[asset.id]} />
                      ) : (
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-2xs font-medium ${status === "Active" ? "bg-success-muted text-success" : "bg-muted text-muted-foreground"}`}>{status}</span>
                      )}
                      <span className="mt-1 block truncate text-2xs text-muted-foreground">{asset.created_by?.display_name ?? "—"}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          {!loading && !error && !pageAssets.length && <p className="py-12 text-center text-sm text-muted-foreground">{tr("ไม่มีสื่อที่ตรงกับตัวกรองนี้", "No media matches these filters.")}</p>}
        </div>
        <div className="shrink-0 border-t border-border bg-card"><Pagination page={currentPage} totalPages={totalPages} perPage={perPage} perPageOptions={PER_PAGE_OPTIONS} totalItems={visible.length} rangeStart={visible.length ? (currentPage - 1) * perPage + 1 : 0} rangeEnd={Math.min(currentPage * perPage, visible.length)} itemLabel={tr("รายการ", "items")} onPageChange={setPage} onPerPageChange={(next) => { setPerPage(next); setPage(1); }} /></div>
      </section>
      <aside className="overflow-y-auto border-l border-border"><p className="border-b border-border px-4 py-3 text-2xs font-semibold uppercase tracking-wider text-muted-foreground">{tr("รายการที่เลือก", "Selected item")}</p><AssetDetail asset={detailAsset} previewUrl={detailAsset ? previews.urls[detailAsset.id] : undefined} thumbnailUrl={detailAsset ? previews.thumbnailUrls[detailAsset.id] : undefined} /></aside>
    </div>
  </Modal>;
}
