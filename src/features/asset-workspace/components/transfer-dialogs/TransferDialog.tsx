"use client";

import { Button } from "@/components/ui/lovable/button";
import type { AssetListRow } from "../../services/assets-list-types";
import { holderNames } from "../return-dialogs/recall-dialogs-th";
import { DIALOG_BUTTON, ReturnDialogFrame, showReturnDone } from "../return-dialogs/ReturnDialogFrame";
import { TransferDialogDetails } from "./TransferDialogDetails";
import { TransferDialogReview } from "./TransferDialogReview";
import { TransferAssets, TransferError } from "./TransferParts";
import { TH_TRANSFER } from "./transfer-dialogs-th";
import { useTransferDialog } from "./use-transfer-dialog";

/** Moves one or many assets to one new holder at once: details, then review and confirm. All are moved, or none. */
export function TransferDialog({ context, rows, onSaved, onClose, restoreFocus }: {
  context: string; rows: AssetListRow[]; onSaved: () => void;
  /** `refresh`: the list behind the dialog is out of date. */
  onClose: (refresh: boolean) => void;
  restoreFocus: () => void;
}) {
  const { details, review } = TH_TRANSFER;
  const flow = useTransferDialog({
    context, rows, onClose,
    onSaved: (count, target) => {
      showReturnDone(review.done, review.doneBody(count, holderNames(flow.assets), target.name));
      onSaved();
    },
  });
  const { assets, reviewing, sending, locked, outcome } = flow;
  return (
    <ReturnDialogFrame
      title={reviewing ? review.title : details.title}
      subtitle={reviewing ? review.subtitle : details.subtitle(assets.length)}
      step={Number(reviewing) + Number(locked)}
      sending={sending}
      onClose={flow.close}
      restoreFocus={restoreFocus}
      footer={locked ? (
        <Button className={DIALOG_BUTTON} onClick={flow.close}>{TH_TRANSFER.closeAndRefresh}</Button>
      ) : (
        <>
          {sending && <p role="status" className="sr-only">{review.sending}</p>}
          {reviewing && <Button variant="ghost" className={DIALOG_BUTTON} disabled={sending} onClick={flow.back}>{TH_TRANSFER.back}</Button>}
          <Button variant="outline" className={DIALOG_BUTTON} disabled={sending} onClick={flow.close}>{TH_TRANSFER.cancel}</Button>
          {reviewing ? (
            <Button key="confirm" className={DIALOG_BUTTON} disabled={sending} onClick={() => void flow.confirm()}>
              {sending ? review.sending : review.confirm}
            </Button>
          ) : (
            <Button key="next" className={DIALOG_BUTTON} disabled={!flow.ready} onClick={flow.review}>{details.next}</Button>
          )}
        </>
      )}
    >
      <Steps reviewing={reviewing} />
      <TransferAssets assets={assets} />
      {reviewing ? <TransferDialogReview flow={flow} /> : <TransferDialogDetails flow={flow} />}
      {outcome && <TransferError outcome={outcome} />}
    </ReturnDialogFrame>
  );
}

function Steps({ reviewing }: { reviewing: boolean }) {
  return (
    <ol aria-label={TH_TRANSFER.progress} className="flex flex-wrap items-center gap-2 text-xs leading-5">
      {TH_TRANSFER.steps.map((label, index) => (
        <li key={label} aria-current={index === Number(reviewing) ? "step" : undefined} className="flex items-center gap-2">
          {index > 0 && <span aria-hidden="true" className="h-px w-6 bg-border" />}
          <span className={`flex items-center gap-1.5 ${index ? "font-medium text-muted-foreground" : "font-semibold"}`}>
            <span className={`flex size-5 items-center justify-center rounded-full text-2xs leading-4.5 font-semibold ${index <= Number(reviewing) ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
              {index + 1}
            </span>
            {label}
          </span>
        </li>
      ))}
    </ol>
  );
}
