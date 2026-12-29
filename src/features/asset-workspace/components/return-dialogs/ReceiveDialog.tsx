"use client";

import { Button } from "@/components/ui/lovable/button";
import type { AssetListRow } from "../../services/assets-list-types";
import { ReceiveDialogDetails } from "./ReceiveDialogDetails";
import { ReceiveDialogReview } from "./ReceiveDialogReview";
import { DIALOG_BUTTON, ReturnDialogFrame, showReturnDone } from "./ReturnDialogFrame";
import { TH_RETURN } from "./return-dialogs-th";
import { useReceiveDialog } from "./use-receive-dialog";

const text = TH_RETURN.receive;

/** Receives assets whose holder asked to return them: tick what arrived and its condition, then review and confirm. */
export function ReceiveDialog({ context, rows, onSaved, onClose, restoreFocus }: {
  context: string; rows: AssetListRow[]; onSaved: () => void; onClose: (refresh: boolean) => void; restoreFocus: () => void;
}) {
  const flow = useReceiveDialog({
    context, rows, onClose,
    onSaved: (count) => { showReturnDone(text.done, text.doneBody(count)); onSaved(); },
  });
  const { reviewing, sending, missing } = flow;
  const head = reviewing ? text.review : text.details;
  return (
    <ReturnDialogFrame
      title={head.title}
      subtitle={head.subtitle}
      step={Number(reviewing)}
      sending={sending}
      onClose={flow.close}
      restoreFocus={restoreFocus}
      footer={reviewing ? (
        <>
          <Button variant="ghost" className={DIALOG_BUTTON} disabled={sending} onClick={flow.back}>{text.back}</Button>
          <Button variant="outline" className={DIALOG_BUTTON} disabled={sending} onClick={flow.close}>{TH_RETURN.cancel}</Button>
          <Button key="confirm" className={DIALOG_BUTTON} disabled={sending || flow.error?.final} onClick={() => void flow.confirm()}>
            {sending ? text.sending : text.confirm}
          </Button>
        </>
      ) : (
        <>
          {missing && <p id="receive-missing" role="status" className="mr-auto text-2xs leading-4.5 text-muted-foreground">{missing}</p>}
          <Button variant="outline" className={DIALOG_BUTTON} onClick={flow.close}>{TH_RETURN.cancel}</Button>
          <Button
            key="next"
            className={DIALOG_BUTTON}
            disabled={Boolean(missing)}
            aria-describedby={missing ? "receive-missing" : undefined}
            onClick={flow.review}
          >
            {text.next}
          </Button>
        </>
      )}
    >
      <Steps reviewing={reviewing} />
      {reviewing ? <ReceiveDialogReview flow={flow} /> : <ReceiveDialogDetails flow={flow} />}
    </ReturnDialogFrame>
  );
}

function Steps({ reviewing }: { reviewing: boolean }) {
  return (
    <ol aria-label={text.progress} className="flex flex-wrap items-center gap-2 text-xs leading-5">
      {text.steps.map((label, index) => (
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
