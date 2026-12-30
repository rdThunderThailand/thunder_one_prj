"use client";

import { useState } from "react";
import { Button } from "@/components/ui/lovable/button";
import { CurrentHolder, DIALOG_BUTTON, ReturnDialogFrame, showReturnDone, type ReturnAsset } from "../../components/return-dialogs/ReturnDialogFrame";
import { holders } from "../../components/return-dialogs/return-dialogs-th";
import { TransferAssets, TransferError } from "../../components/transfer-dialogs/TransferParts";
import { TH_TRANSFER, UNNAMED_HOLDER } from "../../components/transfer-dialogs/transfer-dialogs-th";
import type { TransferRequestDetail } from "../../domain/asset-transfer-request";
import { cancelTransferAction } from "./my-transfers-actions";
import { TH_MY_TRANSFER } from "./my-transfers-th";
import { useMyTransferSend } from "./use-my-transfer-send";

const text = TH_MY_TRANSFER.cancel;

/** The holder takes the whole request back; it works until the Asset Admin has answered it. */
export function CancelTransferDialog({ request: shown, onSaved, onClose, restoreFocus, sendCancel = cancelTransferAction }: {
  request: TransferRequestDetail; onSaved: () => void;
  /** `refresh`: the page behind the dialog is out of date. */
  onClose: (refresh: boolean) => void;
  restoreFocus: () => void;
  sendCancel?: typeof cancelTransferAction;
}) {
  const [request] = useState(shown);
  const assets: ReturnAsset[] = request.assets.map(({ id, name, assetTag, category }) => ({
    id, name, asset_code: assetTag, category_icon: category?.iconKey ?? null, custody: { type: "person", ...request.from },
  }));
  const { outcome, sending, locked, send, close } = useMyTransferSend({
    action: "cancel", assets, onClose,
    onDone: () => {
      showReturnDone(text.done, text.doneBody(assets.length, request.from.name || UNNAMED_HOLDER));
      onSaved();
    },
  });

  return (
    <ReturnDialogFrame
      title={text.title}
      subtitle={text.subtitle}
      step={Number(locked)}
      sending={sending}
      onClose={close}
      restoreFocus={restoreFocus}
      footer={locked ? (
        <Button className={DIALOG_BUTTON} onClick={close}>{TH_TRANSFER.closeAndRefresh}</Button>
      ) : (
        <>
          {sending && <p role="status" className="sr-only">{text.sending}</p>}
          <Button variant="outline" className={DIALOG_BUTTON} disabled={sending} onClick={close}>{text.back}</Button>
          <Button className={DIALOG_BUTTON} disabled={sending} onClick={() => void send(() => sendCancel(request.batchId))}>
            {sending ? text.sending : text.confirm}
          </Button>
        </>
      )}
    >
      <TransferAssets assets={assets} />
      <CurrentHolder names={holders(assets)} />
      {outcome ? <TransferError outcome={outcome} /> : <p className="text-xs leading-5 text-muted-foreground">{text.hint}</p>}
    </ReturnDialogFrame>
  );
}
