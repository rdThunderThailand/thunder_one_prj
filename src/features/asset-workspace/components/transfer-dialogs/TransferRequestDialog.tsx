"use client";

import { Button } from "@/components/ui/lovable/button";
import { Skeleton } from "@/components/ui/Skeleton";
import type { TransferRequestDetail } from "../../domain/asset-transfer-request";
import { CurrentHolder, DIALOG_BUTTON, ReturnDialogFrame, ReturnError, showReturnDone } from "../return-dialogs/ReturnDialogFrame";
import { holders, TH_RETURN } from "../return-dialogs/return-dialogs-th";
import { TransferAssets, TransferError, TransferNote, TransferReason, TransferSummary } from "./TransferParts";
import { locationLine, sentAt, TH_TRANSFER, UNNAMED_HOLDER } from "./transfer-dialogs-th";
import { useTransferRequest, type TransferRequestState } from "./use-transfer-request";

const { label, reject, request: review } = TH_TRANSFER;
/** Another step moves the focus to the title, because the pressed button is gone. */
const STEPS = { loading: 0, failed: 1, gone: 2, ready: 3 } as const;
const nameOf = (holder: { name: string | null }) => holder.name || UNNAMED_HOLDER;

/** An Asset Admin approves a holder's transfer request, or rejects it with a reason. */
export function TransferRequestDialog({ context, batchId, onSaved, onClose, restoreFocus }: {
  context: string; batchId: string; onSaved: () => void;
  /** `refresh`: the page behind the dialog is out of date. */
  onClose: (refresh: boolean) => void;
  restoreFocus: () => void;
}) {
  const flow = useTransferRequest({
    context, batchId, onClose,
    onSaved: (rejected, count, { from, to }) => {
      if (rejected) showReturnDone(reject.done, reject.doneBody(count, nameOf(from)));
      else showReturnDone(review.done, review.doneBody(count, nameOf(to)));
      onSaved();
    },
  });
  const { phase, request, rejecting, sending, locked, canSend, outcome, close } = flow;

  if (phase !== "ready" || !request) {
    return (
      <ReturnDialogFrame
        title={review.title}
        subtitle={review.subtitle}
        step={STEPS[phase]}
        sending={false}
        onClose={close}
        restoreFocus={restoreFocus}
        footer={(
          <>
            <Button variant="outline" className={DIALOG_BUTTON} onClick={close}>{TH_RETURN.close}</Button>
            {phase === "failed" && <Button className={DIALOG_BUTTON} onClick={flow.retry}>{TH_TRANSFER.retry}</Button>}
          </>
        )}
      >
        {phase === "loading" ? (
          <div role="status" aria-label={review.loading} className="space-y-3 motion-reduce:[&_*]:animate-none">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : phase === "failed" ? <ReturnError>{review.failed}</ReturnError> : (
          <div role="alert">
            <TransferNote>{review.gone}</TransferNote>
          </div>
        )}
      </ReturnDialogFrame>
    );
  }

  const text = rejecting ? reject : review;
  return (
    <ReturnDialogFrame
      title={text.title}
      subtitle={rejecting ? reject.subtitle(nameOf(request.requestedBy)) : review.subtitle}
      step={STEPS.ready + Number(rejecting) + (locked ? 2 : 0)}
      sending={sending}
      onClose={close}
      restoreFocus={restoreFocus}
      footer={locked ? (
        <Button className={DIALOG_BUTTON} onClick={close}>{TH_TRANSFER.closeAndRefresh}</Button>
      ) : (
        <>
          {sending && <p role="status" className="sr-only">{text.sending}</p>}
          {rejecting ? (
            <>
              <Button key="back" variant="outline" className={DIALOG_BUTTON} disabled={sending} onClick={() => flow.reject(false)}>{TH_TRANSFER.back}</Button>
              <Button key="send-reject" variant="destructive" className={DIALOG_BUTTON} disabled={!canSend} onClick={() => void flow.send()}>
                {sending ? reject.sending : reject.confirm}
              </Button>
            </>
          ) : (
            <>
              <Button
                key="reject"
                variant="outline"
                className={`${DIALOG_BUTTON} border-error text-t1-red-700 hover:bg-error-muted`}
                disabled={sending}
                onClick={() => flow.reject(true)}
              >
                {review.reject}
              </Button>
              <Button key="approve" className={DIALOG_BUTTON} disabled={!canSend} onClick={() => void flow.send()}>
                {sending ? review.sending : review.confirm}
              </Button>
            </>
          )}
        </>
      )}
    >
      <TransferAssets assets={flow.assets} />
      {rejecting ? <RejectFields flow={flow} /> : <RequestSummary request={request} holder={holders(flow.assets)} />}
      {outcome ? <TransferError outcome={outcome} /> : rejecting
        ? <p className="text-xs leading-5 text-muted-foreground">{reject.hint}</p>
        : <TransferNote>{review.note}</TransferNote>}
    </ReturnDialogFrame>
  );
}

function RejectFields({ flow }: { flow: TransferRequestState }) {
  return (
    <>
      <CurrentHolder names={holders(flow.assets)} />
      <TransferReason id="transfer-reject-reason" label={reject.reason} value={flow.reason} required disabled={flow.sending || flow.locked} onChange={flow.setReason} />
    </>
  );
}

/** A holder can only ask for another person, so the new holder is always one. */
function RequestSummary({ request, holder }: { request: TransferRequestDetail; holder: string }) {
  return (
    <TransferSummary
      title={review.summary}
      rows={[
        { label: label.assets, value: label.assetsValue(request.assets.length) },
        { label: label.currentHolder, value: holder },
        { label: label.proposedHolder, value: holders([{ custody: { type: "person", id: request.to.id, name: request.to.name } }]) },
        { label: label.requester, value: label.requesterValue(nameOf(request.requestedBy)) },
        {
          label: label.location,
          value: request.newLocation ? request.newLocation.name || "—" : locationLine(request.assets.map((asset) => asset.location?.name ?? null), null),
        },
        { label: label.reason, value: request.reason },
        { label: label.requestedAt, value: sentAt(request.requestedAt) },
      ]}
    />
  );
}
