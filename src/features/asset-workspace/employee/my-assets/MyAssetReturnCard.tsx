"use client";

import { Card } from "@/components/ui/Card";
import { ReturnIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/lovable/button";
import { AssetThumbnail } from "../../components/AssetThumbnail";
import { thDateTime } from "../../components/overview/overview-th";
import { TH_RETURN } from "../../components/return-dialogs/return-dialogs-th";
import { ReturnRequestedBadge } from "../../components/return-dialogs/ReturnRequestedBadge";
import { TH_CONDITION } from "../../components/assets-list/assets-th";
import type { MyAsset } from "./my-assets-api";
import { TH_MINE } from "./my-assets-th";
import { useMyReturnDialogs } from "./MyReturnDialogs";

/** Asks to return this asset, or shows the waiting request and takes it back. Nothing for an asset that cannot be returned. */
export function MyAssetReturnCard({ asset }: { asset: MyAsset }) {
  const { request, cancel, refreshing, dialogs } = useMyReturnDialogs({ fallbackFocus: "[data-my-return]" });
  const waiting = asset.returnRequest;
  if (!waiting && asset.lifecycleStatus !== "Assigned") return null;
  const item = {
    id: asset.id, name: asset.name, asset_code: asset.assetTag, category_icon: asset.category?.iconKey ?? null, custody: asset.custody,
  };
  const condition = waiting?.condition && Object.hasOwn(TH_CONDITION, waiting.condition)
    ? TH_CONDITION[waiting.condition as keyof typeof TH_CONDITION] : null;
  return (
    <Card data-my-return tabIndex={-1} aria-busy={refreshing} className="min-w-0 space-y-3 p-4">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold text-foreground">{waiting ? TH_MINE.waitingTitle : TH_MINE.returnTitle}</h2>
          {waiting && <ReturnRequestedBadge state={waiting.state} />}
        </div>
        <p className="text-xs text-muted-foreground">
          {waiting ? TH_MINE.waitingSince(thDateTime(waiting.requestedAt)) : TH_MINE.returnBody}
        </p>
        {condition && <p className="text-xs text-foreground">{TH_MINE.sentCondition(condition)}</p>}
      </div>
      {waiting && waiting.photos.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {waiting.photos.map((photo) => (
            <li key={photo.fileId}>
              <AssetThumbnail src={photo.url} alt={TH_RETURN.photo(photo.filename)} className="size-10" />
            </li>
          ))}
        </ul>
      )}
      {waiting ? (
        <Button variant="outline" size="sm" disabled={refreshing} className="max-sm:h-10" onClick={(event) => cancel(item, event.currentTarget)}>
          {TH_RETURN.cancelRequest.action}
        </Button>
      ) : (
        <Button variant="outline" size="sm" disabled={refreshing} className="max-sm:h-10" onClick={(event) => request([item], event.currentTarget)}>
          <ReturnIcon aria-hidden="true" className="size-4" />
          {TH_MINE.requestReturn}
        </Button>
      )}
      {dialogs}
    </Card>
  );
}
