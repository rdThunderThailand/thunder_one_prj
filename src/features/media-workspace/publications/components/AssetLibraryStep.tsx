"use client";

import { useState } from "react";
import { ArrowRightIcon, FolderIcon, GridIcon, ImageIcon, InfoIcon, ListIcon, PlusIcon } from "@/components/ui/icons";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/lovable/alert-dialog";
import { useAssetUpload } from "@/features/media-workspace/assets/useAssetUpload";
import { branchCopy, branchTips, type Branch } from "../content-branch-copy";
import { trFor } from "../delivery-copy";
import type { MediaAsset, PublicationType, Tag } from "../types";
import { useAppLocale } from "@/lib/use-app-locale";
import { startDurationSeconds } from "@/lib/media-kind";
import { DEFAULT_IMAGE_DURATION_SECONDS } from "../draft-mapping";
import { assetKind } from "../asset-filter";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";
import { ContentTypeGuide } from "./ContentTypeGuide";
import { Dropzone } from "./Dropzone";
import { MediaPickerModal } from "./MediaPickerModal";
import { PlaylistPickerModal } from "./PlaylistPickerModal";
import { CompositionPickerModal } from "./CompositionPickerModal";

const optionClass = "flex min-h-14 w-full items-center gap-3 rounded-lg border border-border bg-card px-4 text-left text-sm font-semibold text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30";
const optionHint = "block text-xs font-normal text-muted-foreground";

export function AssetLibraryStep({
  assets,
  tags,
  reloadAssets,
  assetsLoading,
  assetsError,
  onContentSelected,
  busy,
}: {
  assets: MediaAsset[];
  tags: Tag[];
  reloadAssets: () => Promise<MediaAsset[]>;
  assetsLoading: boolean;
  assetsError: string | null;
  onContentSelected: () => void;
  busy: boolean;
}) {
  const tr = trFor(useAppLocale());
  const basicInfo = usePublicationDraftStore((s) => s.basicInfo);
  const assetItems = usePublicationDraftStore((s) => s.assetItems);
  const playlistId = usePublicationDraftStore((s) => s.playlistId);
  const compositionId = usePublicationDraftStore((s) => s.compositionId);
  const setBasicInfo = usePublicationDraftStore((s) => s.setBasicInfo);
  const setAssetItems = usePublicationDraftStore((s) => s.setAssetItems);
  const setPlaylistId = usePublicationDraftStore((s) => s.setPlaylistId);
  const setCompositionId = usePublicationDraftStore((s) => s.setCompositionId);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [playlistPickerOpen, setPlaylistPickerOpen] = useState(false);
  const [compositionPickerOpen, setCompositionPickerOpen] = useState(false);
  const [kindMismatch, setKindMismatch] = useState<PublicationType | null>(null);
  const [pendingSwitch, setPendingSwitch] = useState<{ nextType: PublicationType; then?: () => void } | null>(null);
  const publicationType = basicInfo.publicationType;

  const { fileInputRef, uploadPct, uploadError, uploadFile } = useAssetUpload(async (asset, isVideoFile) => {
    const refreshed = await reloadAssets();
    const selected = refreshed.find((candidate) => candidate.id === asset?.id) ?? asset;
    if (!selected) return;
    // First asset in the branch decides image vs video; a later upload of the other kind is
    // refused with a reason rather than silently dropped (single-kind publications, ADR 0049 §5).
    const nextType: PublicationType = isVideoFile ? "video" : "image";
    if (assetItems.length === 0) {
      if (publicationType !== nextType) setBasicInfo({ ...basicInfo, publicationType: nextType });
    } else if (publicationType !== nextType) {
      setKindMismatch(nextType);
      return;
    }
    setAssetItems(assetItems.some((item) => item.media_asset_id === selected.id) ? assetItems : [...assetItems, {
      media_asset_id: selected.id,
      duration_seconds: isVideoFile ? null : DEFAULT_IMAGE_DURATION_SECONDS,
      transition: "cut",
    }]);
    onContentSelected();
  });

  const selectedBranch: Branch = publicationType === "playlist" ? "playlist" : publicationType === "composition" ? "composition" : "media";
  const applySwitch = (nextType: PublicationType, then?: () => void) => {
    setBasicInfo({ ...basicInfo, publicationType: nextType });
    then?.();
  };
  // `then` runs once the switch is applied — immediately, or after the operator confirms the dialog.
  const changeBranch = (branch: Branch, then?: () => void) => {
    const nextType: PublicationType = branch === "playlist" ? "playlist" : branch === "composition" ? "composition" : publicationType === "video" || publicationType === "web" ? publicationType : "image";
    if (nextType === publicationType) return then?.();
    if (assetItems.length || playlistId || compositionId) return setPendingSwitch({ nextType, then });
    applySwitch(nextType, then);
  };

  const commitMedia = (ids: string[]) => {
    const firstAsset = ids.flatMap((id) => assets.find((candidate) => candidate.id === id) ?? [])[0];
    const nextType: PublicationType = firstAsset ? assetKind(firstAsset) : publicationType;
    if (nextType !== publicationType) setBasicInfo({ ...basicInfo, publicationType: nextType });
    const previous = new Map(assetItems.map((item) => [item.media_asset_id, item]));
    setAssetItems(ids.flatMap((id) => {
      const asset = assets.find((candidate) => candidate.id === id);
      if (!asset || assetKind(asset) !== nextType) return [];
      return [previous.get(id) ?? { media_asset_id: id, duration_seconds: startDurationSeconds(asset, DEFAULT_IMAGE_DURATION_SECONDS), transition: "cut" }];
    }));
    setPickerOpen(false);
    onContentSelected();
  };

  const renderBranchBody = (branch: Branch) => {
    const copy = branchCopy[branch];
    if (branch === "media") {
      return (
        <>
          <Dropzone
            fileInputRef={fileInputRef}
            onFileSelected={(file) => void uploadFile(file)}
            disabled={uploadPct !== null || busy}
            progress={uploadPct}
            error={uploadError}
          />
          <button
            type="button"
            onClick={() => changeBranch("media", () => setPickerOpen(true))}
            className={optionClass}
          >
            <FolderIcon className={`h-5 w-5 ${copy.icon}`} />
            <span>
              {tr("เลือกจาก Media Library", "From Media Library")}
              <span className={optionHint}>{tr("เลือกไฟล์ที่มีอยู่แล้ว", "Files you already uploaded")}</span>
            </span>
          </button>
        </>
      );
    }
    const isPlaylist = branch === "playlist";
    const tips = branchTips[branch];
    const hasSelection = isPlaylist ? playlistId : compositionId;
    const name = isPlaylist ? "Playlist" : "Layout";
    return (
      <>
        <button
          type="button"
          onClick={() => changeBranch(branch, () => (isPlaylist ? setPlaylistPickerOpen(true) : setCompositionPickerOpen(true)))}
          className={optionClass}
        >
          {isPlaylist ? <ListIcon className={`h-5 w-5 ${copy.icon}`} /> : <GridIcon className={`h-5 w-5 ${copy.icon}`} />}
          <span className="flex-1">
            {hasSelection ? tr(`เปลี่ยน ${name}`, `Change the ${name}`) : tr(`เลือก ${name} ที่มีอยู่`, `Choose a ${name}`)}
            <span className={optionHint}>{isPlaylist ? tr("เลือกจากรายการที่มีอยู่แล้ว", "Pick a saved one") : tr("เลือกจาก Layout ที่บันทึกไว้", "Pick a saved one")}</span>
          </span>
          <ArrowRightIcon />
        </button>
        <a
          href={isPlaylist ? "/media-workspace/playlists/create" : "/media-workspace/layouts/create"}
          target="_blank"
          rel="noreferrer"
          className={optionClass}
        >
          <PlusIcon className={`h-5 w-5 ${copy.icon}`} />
          <span className="flex-1">
            {tr(`สร้าง ${name} ใหม่`, `Create a new ${name}`)}
            <span className={optionHint}>{isPlaylist ? tr("จัดลำดับเนื้อหาและตั้งค่าการเล่น", "Set order and timing") : tr("ออกแบบการจัดวางและโซนเนื้อหา", "Arrange the Zones")}</span>
          </span>
          <ArrowRightIcon />
        </a>
        <div className={`mt-auto rounded-lg p-3 ${copy.panel}`}>
          <p className={`flex items-center gap-2 text-sm font-semibold ${copy.text}`}>
            <InfoIcon />
            {tr(...tips.heading)}
          </p>
          <ul className="mt-1.5 list-disc space-y-0.5 pl-7 text-xs text-muted-foreground">
            {tips.items.map((item) => (
              <li key={item[0]}>{tr(...item)}</li>
            ))}
          </ul>
        </div>
      </>
    );
  };

  return (
    <section className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <div>
        <h1 className="text-base font-semibold text-foreground">{tr("เลือกสื่อ", "Choose content")}</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">{busy ? tr("กำลังบันทึก…", "Saving…") : tr("เลือกสิ่งที่จะสร้างหรือเผยแพร่", "Choose what this Program will play")}</p>
      </div>
      <fieldset disabled={busy} className="mt-3 grid min-w-0 gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_18rem]">
        {(Object.keys(branchCopy) as Branch[]).map((branch) => {
          const copy = branchCopy[branch];
          const HeaderIcon = branch === "media" ? ImageIcon : branch === "playlist" ? ListIcon : GridIcon;
          return (
            <div
              key={branch}
              className={`flex flex-col rounded-xl border p-4 transition-colors ${selectedBranch === branch ? copy.selected : copy.border}`}
            >
              <button
                type="button"
                onClick={() => changeBranch(branch)}
                className="flex w-full gap-3 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
              >
                <HeaderIcon className={`h-8 w-8 shrink-0 ${copy.icon}`} />
                <span>
                  <span className={`block text-base font-semibold ${copy.text}`}>{copy.title}</span>
                  <span className="block text-sm font-medium text-muted-foreground">{tr(...copy.description)}</span>
                  <span className="block text-xs text-muted-foreground">{tr(...copy.detail)}</span>
                </span>
              </button>
              <div className="mt-3 flex flex-1 flex-col gap-2.5">{renderBranchBody(branch)}</div>
            </div>
          );
        })}
        <ContentTypeGuide />
      </fieldset>
      <AlertDialog open={kindMismatch !== null} onOpenChange={(open) => { if (!open) setKindMismatch(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{tr("เพิ่มไฟล์นี้ไม่ได้", "This file cannot be added")}</AlertDialogTitle>
            <AlertDialogDescription>{publicationType === "video"
              ? tr("Program นี้เป็นวิดีโอ ล้างเนื้อหาที่เลือกก่อนจึงจะเพิ่มรูปภาพได้", "This Program plays video. Clear the chosen content before you add an image.")
              : tr("Program นี้เป็นรูปภาพ ล้างเนื้อหาที่เลือกก่อนจึงจะเพิ่มวิดีโอได้", "This Program plays images. Clear the chosen content before you add a video.")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction>{tr("รับทราบ", "OK")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={pendingSwitch !== null} onOpenChange={(open) => { if (!open) setPendingSwitch(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{tr("เปลี่ยนประเภทเนื้อหา?", "Change the content type?")}</AlertDialogTitle>
            <AlertDialogDescription>{tr("การเปลี่ยนประเภทจะล้างเนื้อหาที่เลือกไว้ ส่วน Schedule และ Channels จะยังอยู่", "Changing the type clears the chosen content. The schedule and Channels stay.")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tr("ยกเลิก", "Cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (pendingSwitch) applySwitch(pendingSwitch.nextType, pendingSwitch.then); }}>{tr("เปลี่ยนประเภท", "Change type")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {pickerOpen && <MediaPickerModal assets={assets} tags={tags} selectedIds={assetItems.map((item) => item.media_asset_id)} loading={assetsLoading} error={assetsError} onClose={() => setPickerOpen(false)} onSelect={commitMedia} />}
      {playlistPickerOpen && <PlaylistPickerModal selectedId={playlistId} onClose={() => setPlaylistPickerOpen(false)} onSelect={(id) => { setPlaylistId(id); setPlaylistPickerOpen(false); onContentSelected(); }} />}
      {compositionPickerOpen && <CompositionPickerModal selectedId={compositionId} onClose={() => setCompositionPickerOpen(false)} onSelect={(id) => { setCompositionId(id); setCompositionPickerOpen(false); onContentSelected(); }} />}
    </section>
  );
}
