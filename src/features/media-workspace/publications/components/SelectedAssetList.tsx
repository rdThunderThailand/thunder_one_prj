"use client";

import { ChevronDownIcon, ChevronUpIcon, XIcon } from "@/components/ui/icons";
import { Badge } from "@/components/ui/Badge";
import { MediaThumb } from "@/components/ui/MediaThumb";
import { usePreviewUrls } from "@/hooks/usePreviewUrls";
import { mediaKindOf } from "@/lib/media-kind";
import { mediaThumbUrls } from "@/lib/media-thumb-urls";
import { useAppLocale } from "@/lib/use-app-locale";
import { ReadinessBadge } from "../../assets/components/ReadinessBadge";
import { useLiveAssets } from "../../assets/use-live-assets";
import { trFor } from "../delivery-copy";
import { DEFAULT_IMAGE_DURATION_SECONDS } from "../draft-mapping";
import { contentTypeText, lengthText } from "../program-text";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";
import type { MediaAsset } from "../types";

const FIELD_CLASS =
  "w-full rounded-lg border border-border bg-card px-2 py-1.5 text-sm text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/30";
const ICON_BUTTON_CLASS =
  "flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-30 disabled:hover:bg-transparent";

function toPositiveInt(raw: string): number {
  const parsed = parseInt(raw, 10);
  return Number.isNaN(parsed) || parsed < 1 ? DEFAULT_IMAGE_DURATION_SECONDS : parsed;
}

/** The loose media this Program plays, each with the settings that belong to this Program only. */
export function SelectedAssetList({ assets }: { assets: MediaAsset[] }) {
  const tr = trFor(useAppLocale());
  const assetItems = usePublicationDraftStore((s) => s.assetItems);
  const toggleAssetItem = usePublicationDraftStore((s) => s.toggleAssetItem);
  const setAssetDuration = usePublicationDraftStore((s) => s.setAssetDuration);
  const setAssetTransition = usePublicationDraftStore((s) => s.setAssetTransition);
  const moveAssetItem = usePublicationDraftStore((s) => s.moveAssetItem);
  const previews = usePreviewUrls(assetItems.map((item) => item.media_asset_id));
  const hasMany = assetItems.length > 1;
  const picked = new Set(assetItems.map((item) => item.media_asset_id));
  const { assets: liveAssets, transcodes } = useLiveAssets(assets.filter((asset) => picked.has(asset.id)));

  return (
    <ul className="flex flex-col gap-3">
      {assetItems.map((item, index) => {
        const asset = liveAssets.find((a) => a.id === item.media_asset_id);
        if (!asset) return null;

        const kind = mediaKindOf(asset);
        // ADR 0020: a YouTube live alone in the loop plays until the schedule ends, so it asks no duration.
        const hasDuration = kind === "image" || (kind === "web" && hasMany);
        // Nothing follows a lone video or live, so there is no change to choose.
        const hasTransition = kind === "image" || hasMany;
        const filename = asset.file?.original_filename ?? asset.title ?? asset.id;

        return (
          <li
            key={item.media_asset_id}
            className="flex flex-col gap-3 rounded-xl border border-border p-3"
          >
            <div className="flex items-start gap-3">
              <MediaThumb
                {...mediaThumbUrls(previews, asset.id, asset)}
                kind={asset.kind}
                mimeType={asset.file?.mime_type}
                alt={filename}
                className="h-9 w-16 shrink-0 rounded-md"
              />
              <div className="min-w-0 flex-1">
                <p
                  className="truncate text-sm font-semibold text-foreground"
                  title={filename}
                >
                  {filename}
                </p>
                <Badge
                  variant="neutral"
                  className="mt-1 whitespace-nowrap"
                >
                  {contentTypeText(kind, tr)}
                </Badge>
                <ReadinessBadge
                  asset={asset}
                  transcode={transcodes[asset.id]}
                  className="ml-1 mt-1 whitespace-nowrap"
                />
              </div>
              <button
                type="button"
                onClick={() => toggleAssetItem({ id: asset.id, durationSeconds: item.duration_seconds })}
                aria-label={tr(`เอา ${filename} ออก`, `Remove ${filename}`)}
                className={ICON_BUTTON_CLASS}
              >
                <XIcon className="h-4 w-4" />
              </button>
            </div>

            {kind === "video" && !!asset.duration_seconds && (
              <p className="text-sm text-muted-foreground">{tr(`ยาว ${lengthText(asset.duration_seconds)}`, `${lengthText(asset.duration_seconds)} long`)}</p>
            )}

            {(hasDuration || hasTransition) && (
              <div className="grid grid-cols-2 gap-3">
                {hasDuration && (
                  <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                    {tr("แสดงกี่วินาที", "Seconds on screen")}
                    <input
                      type="number"
                      min={1}
                      step={1}
                      // ponytail: uncontrolled + clamp on blur. Bound to the store it snapped an
                      // emptied field straight back to 10, so you could never backspace and retype.
                      defaultValue={item.duration_seconds ?? DEFAULT_IMAGE_DURATION_SECONDS}
                      onBlur={(e) => {
                        const secs = toPositiveInt(e.target.value);
                        e.target.value = String(secs);
                        setAssetDuration(item.media_asset_id, secs);
                      }}
                      className={FIELD_CLASS}
                    />
                  </label>
                )}
                {hasTransition && (
                  <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                    {tr("เปลี่ยนภาพแบบ", "Transition")}
                    <select
                      value={item.transition ?? "cut"}
                      onChange={(event) => setAssetTransition(item.media_asset_id, event.target.value as "cut" | "fade")}
                      className={FIELD_CLASS}
                    >
                      <option value="cut">{tr("ตัดภาพ", "Cut")}</option>
                      <option value="fade">{tr("จางภาพ", "Fade")}</option>
                    </select>
                  </label>
                )}
              </div>
            )}

            {hasMany && (
              <div className="flex items-center gap-1">
                <span className="mr-auto text-xs text-muted-foreground">{tr(`ลำดับที่ ${index + 1}`, `Number ${index + 1}`)}</span>
                <button
                  type="button"
                  onClick={() => moveAssetItem(item.media_asset_id, -1)}
                  disabled={index === 0}
                  aria-label={tr(`เลื่อน ${filename} ขึ้น`, `Move ${filename} up`)}
                  className={ICON_BUTTON_CLASS}
                >
                  <ChevronUpIcon className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => moveAssetItem(item.media_asset_id, 1)}
                  disabled={index === assetItems.length - 1}
                  aria-label={tr(`เลื่อน ${filename} ลง`, `Move ${filename} down`)}
                  className={ICON_BUTTON_CLASS}
                >
                  <ChevronDownIcon className="h-4 w-4" />
                </button>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
