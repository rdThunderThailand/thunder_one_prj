"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/lovable/button";
import { ConditionRadios } from "../../components/return-dialogs/ConditionRadios";
import { holders, returnBlockedText, returnFailureText, TH_RETURN } from "../../components/return-dialogs/return-dialogs-th";
import {
  CurrentHolder, DIALOG_BUTTON, ReturnAssetName, ReturnAssetsBox, ReturnDialogFrame, ReturnError, showReturnDone, type ReturnAsset,
} from "../../components/return-dialogs/ReturnDialogFrame";
import { ReturnPhotos } from "../../components/return-dialogs/ReturnPhotos";
import { useReturnPhotos } from "../../components/return-dialogs/use-return-photos";
import type { AssetCondition } from "../../domain/asset-condition";
import { returnRequestBody } from "../../domain/asset-return-request";
import { ProfileFileUploadError, type ProfileFileUploadClient } from "../../services/asset-profile-file-upload";
import { completeReturnPhotoAction, requestReturnAction, reserveReturnPhotoAction, type MyReturnResult } from "./my-returns-actions";

const text = TH_RETURN.request;

function answer<T>(result: MyReturnResult<T>): T {
  if (!result.ok) throw new ProfileFileUploadError(result.code);
  return result.data;
}
const MY_UPLOADS: ProfileFileUploadClient = {
  reserve: async (_context, input) => answer(await reserveReturnPhotoAction(input)),
  put: async (...args) => (await import("../../services/registration-upload-transport")).putRegistrationUpload(...args),
  complete: async (_context, uploadId) => answer(await completeReturnPhotoAction(uploadId)),
};

/** The holder asks to return one or many assets. All are saved, or none; the assets stay Assigned until they are received. */
export function ReturnRequestDialog({ rows, onSaved, onClose, restoreFocus }: {
  rows: ReturnAsset[]; onSaved: () => void;
  /** `refresh`: the page behind the dialog is out of date. */
  onClose: (refresh: boolean) => void;
  restoreFocus: () => void;
}) {
  // A refresh of the page behind the dialog changes nothing here.
  const [assets] = useState(rows);
  const [conditions, setConditions] = useState<Record<string, AssetCondition>>({});
  const [error, setError] = useState<{ text: string; final: boolean } | null>(null);
  const [sending, setSending] = useState(false);
  const running = useRef(false);
  const photos = useReturnPhotos("", MY_UPLOADS);
  const uploads = photos.state(assets.map((asset) => asset.id));

  async function send() {
    if (running.current) return;
    running.current = true;
    setSending(true);
    setError(null);
    const body = returnRequestBody(assets.map(({ id }) => ({ id, condition: conditions[id] ?? null, photoFileIds: photos.fileIds(id) })));
    // The action itself may not be reached; then nobody knows whether it was saved.
    const result = await requestReturnAction(body).catch(() => ({ ok: false as const, code: "CONNECTION_FAILED", uncertain: true, blocked: [] }));
    running.current = false;
    setSending(false);
    if (result.ok) {
      showReturnDone(text.done, text.doneBody(assets.length));
      onSaved();
    } else if (result.blocked.length) setError({ text: returnBlockedText("request", result.blocked, assets), final: true });
    else setError({ text: returnFailureText("request", result.code, result.uncertain), final: result.uncertain });
  }

  return (
    <ReturnDialogFrame
      title={text.title}
      subtitle={text.subtitle(assets.length)}
      sending={sending}
      onClose={() => onClose(Boolean(error?.final))}
      restoreFocus={restoreFocus}
      footer={(
        <>
          {uploads === "uploading" && <p role="status" className="mr-auto text-2xs text-muted-foreground">{TH_RETURN.photoUploading}</p>}
          <Button variant="outline" className={DIALOG_BUTTON} disabled={sending} onClick={() => onClose(Boolean(error?.final))}>{TH_RETURN.cancel}</Button>
          <Button className={DIALOG_BUTTON} disabled={sending || uploads !== "ready" || error?.final} onClick={() => void send()}>
            {sending ? text.sending : text.confirm}
          </Button>
        </>
      )}
    >
      <ReturnAssetsBox count={assets.length}>
        {assets.map((asset) => (
          <li key={asset.id}>
            <ReturnAssetName asset={asset} />
            <div className="mt-1.5 space-y-2 pl-9.5">
              <ConditionRadios
                name={`return-condition-${asset.id}`}
                legend={text.condition}
                value={conditions[asset.id] ?? null}
                disabled={sending}
                onChange={(condition) => setConditions((all) => ({ ...all, [asset.id]: condition }))}
              />
              <ReturnPhotos assetId={asset.id} label={text.condition} photos={photos} disabled={sending} />
            </div>
          </li>
        ))}
      </ReturnAssetsBox>
      <CurrentHolder names={holders(assets)} />
      {error ? <ReturnError>{error.text}</ReturnError> : <p className="text-xs leading-5 text-muted-foreground">{text.hint}</p>}
    </ReturnDialogFrame>
  );
}
