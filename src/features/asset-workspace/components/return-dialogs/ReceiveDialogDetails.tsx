import { useId, type ReactNode } from "react";
import { Checkbox } from "@/components/ui/lovable/checkbox";
import { Input } from "@/components/ui/lovable/input";
import { Skeleton } from "@/components/ui/Skeleton";
import { needsEvidence, RETURN_NOTE_MAX } from "../../domain/asset-return-request";
import type { AssetListRow } from "../../services/assets-list-types";
import { AssetThumbnail } from "../AssetThumbnail";
import { ConditionRadios } from "./ConditionRadios";
import { CurrentHolder, ReturnAssetName, ReturnAssetsBox } from "./ReturnDialogFrame";
import { ReturnPhotos } from "./ReturnPhotos";
import { holders, TH_RETURN } from "./return-dialogs-th";
import type { ReceiveDialogState, SenderPhotos } from "./use-receive-dialog";

const text = TH_RETURN.receive;

export function ReceiveDialogDetails({ flow }: { flow: ReceiveDialogState }) {
  return (
    <>
      <ReturnAssetsBox count={flow.assets.length}>
        {flow.assets.map((asset) => <ReceivedAsset key={asset.id} asset={asset} flow={flow} />)}
      </ReturnAssetsBox>
      <CurrentHolder names={holders(flow.assets)} />
      <p className="text-xs leading-5 text-muted-foreground">{text.hint}</p>
    </>
  );
}

function ReceivedAsset({ asset, flow }: { asset: AssetListRow; flow: ReceiveDialogState }) {
  const noteId = useId();
  const draft = flow.draft(asset.id);
  const request = asset.return_request;
  return (
    <li>
      <div className="flex items-center gap-2.5">
        <Checkbox
          checked={draft.ticked}
          aria-label={text.tick(asset.name)}
          onCheckedChange={(next) => flow.change(asset.id, { ticked: next === true })}
          className="rounded-xs border-input bg-card data-[state=checked]:border-primary"
        />
        <ReturnAssetName asset={asset} />
      </div>
      <div className="mt-1.5 space-y-2 pl-9.5">
        {request && (
          <div className="flex flex-wrap items-center gap-2 text-xs leading-5 text-muted-foreground">
            {request.photoCount > 0 && <FromSender count={request.photoCount} photos={flow.senderPhotos(asset.id)} />}
            <p>{text.sender(request.condition, request.photoCount)}</p>
          </div>
        )}
        {draft.ticked && (
          <>
            <ConditionRadios
              name={`receive-condition-${asset.id}`}
              legend={<Required>{text.condition}</Required>}
              value={draft.condition}
              onChange={(condition) => flow.change(asset.id, { condition })}
            />
            {needsEvidence(draft.condition) && (
              <div className="grid gap-x-4 gap-y-2 sm:grid-cols-[auto_minmax(10rem,1fr)]">
                <div className="min-w-0 space-y-1">
                  <p className="text-xs leading-5 font-semibold"><Required>{text.photos}</Required></p>
                  <ReturnPhotos assetId={asset.id} label={text.photos} photos={flow.photos} disabled={false} />
                </div>
                <div className="min-w-0 space-y-1">
                  <label htmlFor={noteId} className="block text-xs leading-5 font-semibold"><Required>{text.note}</Required></label>
                  <Input
                    id={noteId}
                    required
                    maxLength={RETURN_NOTE_MAX}
                    value={draft.note}
                    placeholder={text.notePlaceholder}
                    onChange={(event) => flow.change(asset.id, { note: event.target.value })}
                    className="h-10 rounded-md bg-card text-xs md:text-xs"
                  />
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </li>
  );
}

function Required({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <span aria-hidden="true" className="ml-0.5 text-error">*</span>
      <span className="sr-only"> ({text.required})</span>
    </>
  );
}

/** Each photo opens in a new tab at full size; 40px alone does not show damage. */
function FromSender({ count, photos }: { count: number; photos: SenderPhotos }) {
  if (photos === "failed") return <p role="alert" className="text-error">{text.senderPhotosFailed}</p>;
  if (!photos) return Array.from({ length: count }, (_, index) => <Skeleton key={index} className="size-10 rounded-md" />);
  return photos.map((photo, index) => {
    const tile = <AssetThumbnail src={photo.url} alt={text.senderPhoto(index + 1)} className="size-10 rounded-md! border border-border" />;
    return photo.url ? (
      <a
        key={photo.fileId}
        href={photo.url}
        target="_blank"
        rel="noreferrer"
        aria-label={text.senderPhoto(index + 1)}
        className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {tile}
      </a>
    ) : <span key={photo.fileId}>{tile}</span>;
  });
}
