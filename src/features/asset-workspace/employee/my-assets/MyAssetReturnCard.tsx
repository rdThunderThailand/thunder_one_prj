"use client";

import { Card } from "@/components/ui/Card";
import { ReturnIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/lovable/button";
import { AssetThumbnail } from "../../components/AssetThumbnail";
import { thDateTime } from "../../components/overview/overview-th";
import { TH_RECALL } from "../../components/return-dialogs/recall-dialogs-th";
import { TH_RETURN } from "../../components/return-dialogs/return-dialogs-th";
import { ReturnRequestedBadge } from "../../components/return-dialogs/ReturnRequestedBadge";
import { TransferWaitingBadge } from "../../components/transfer-dialogs/TransferWaitingBadge";
import { UNNAMED_HOLDER } from "../../components/transfer-dialogs/transfer-dialogs-th";
import { TH_CONDITION } from "../../components/assets-list/assets-th";
import type { MyAsset } from "./my-assets-api";
import { TH_MINE } from "./my-assets-th";
import { TH_MY_TRANSFER } from "./my-transfers-th";
import { useMyReturnDialogs } from "./MyReturnDialogs";

/** Asks to return this asset, answers a recall, or shows what waits for receipt or for a transfer; an own request can be taken back. Nothing for an asset that cannot be returned. */
export function MyAssetReturnCard({ asset }: { asset: MyAsset }) {
  const { request, cancel, answer, refreshing, dialogs } = useMyReturnDialogs({ fallbackFocus: "[data-my-return]" });
  const transfer = asset.transferRequest;
  // Core refuses a return while a transfer request waits.
  if (transfer) {
    return (
      <Card data-my-return tabIndex={-1} className="min-w-0 space-y-1 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold wrap-anywhere text-foreground">{TH_MY_TRANSFER.card.heading(transfer.count, transfer.to.name || UNNAMED_HOLDER)}</h2>
          <TransferWaitingBadge />
        </div>
        <p className="text-xs text-muted-foreground">{TH_MINE.waitingSince(thDateTime(transfer.requestedAt))}</p>
      </Card>
    );
  }
  const waiting = asset.returnRequest;
  if (!waiting && asset.lifecycleStatus !== "Assigned") return null;
  const recall = waiting?.state === "awaiting_holder" ? waiting.batchId : null;
  const item = {
    id: asset.id, name: asset.name, asset_code: asset.assetTag, category_icon: asset.category?.iconKey ?? null, custody: asset.custody,
  };
  const condition = waiting?.condition && Object.hasOwn(TH_CONDITION, waiting.condition)
    ? TH_CONDITION[waiting.condition as keyof typeof TH_CONDITION] : null;
  return (
    <Card data-my-return tabIndex={-1} aria-busy={refreshing} className="min-w-0 space-y-3 p-4">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold text-foreground">{!waiting ? TH_MINE.returnTitle : waiting.state === "awaiting_holder" ? TH_MINE.recallTitle : TH_MINE.waitingTitle}</h2>
          {waiting && <ReturnRequestedBadge state={waiting.state} />}
        </div>
        <p className="text-xs text-muted-foreground">
          {!waiting ? TH_MINE.returnBody
            : waiting.state === "awaiting_holder" ? TH_MINE.recallSince(thDateTime(waiting.requestedAt))
              : waiting.recalled && waiting.confirmedAt ? TH_MINE.confirmedSince(thDateTime(waiting.confirmedAt))
                : TH_MINE.waitingSince(thDateTime(waiting.requestedAt))}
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
      {recall ? (
        <Button size="sm" disabled={refreshing} className="max-sm:h-10" onClick={(event) => answer(recall, event.currentTarget)}>
          {TH_RECALL.answer.confirm}
        </Button>
      ) : waiting ? !waiting.recalled && (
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
