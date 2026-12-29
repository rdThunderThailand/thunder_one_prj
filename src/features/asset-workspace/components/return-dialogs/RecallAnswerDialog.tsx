"use client";

import { Button } from "@/components/ui/lovable/button";
import { Skeleton } from "@/components/ui/Skeleton";
import { RecallConfirmStep } from "./RecallConfirmStep";
import { RecallDeclineStep } from "./RecallDeclineStep";
import { DIALOG_BUTTON, ReturnDialogFrame, ReturnError, showReturnDone } from "./ReturnDialogFrame";
import { TH_RECALL } from "./recall-dialogs-th";
import { TH_RETURN } from "./return-dialogs-th";
import { useRecallAnswer } from "./use-recall-answer";

const { answer, decline } = TH_RECALL;
/** Another step moves the focus to the title, because the pressed button is gone. */
const STEPS = { loading: 0, failed: 1, gone: 2, ready: 3 } as const;

/** The holder answers a recall: confirms with an optional condition and photos, or declines with a reason. */
export function RecallAnswerDialog({ batchId, onSaved, onClose, restoreFocus }: {
  batchId: string; onSaved: () => void;
  /** `refresh`: the page behind the dialog is out of date. */
  onClose: (refresh: boolean) => void;
  restoreFocus: () => void;
}) {
  const flow = useRecallAnswer(batchId, (declined, count) => {
    if (declined) showReturnDone(decline.done, decline.doneBody(count));
    else showReturnDone(answer.done, answer.doneBody(count));
    onSaved();
  });
  const { phase, recall, declining, sending, error } = flow;
  const text = declining ? decline : answer;
  const close = () => onClose(flow.outdated);

  if (phase !== "ready" || !recall) {
    return (
      <ReturnDialogFrame
        title={answer.title}
        subtitle={phase === "gone" ? answer.gone : phase === "failed" ? answer.failed : answer.loading}
        step={STEPS[phase]}
        sending={false}
        onClose={close}
        restoreFocus={restoreFocus}
        footer={(
          <>
            <Button variant="outline" className={DIALOG_BUTTON} onClick={close}>{TH_RETURN.close}</Button>
            {phase === "failed" && <Button className={DIALOG_BUTTON} onClick={flow.retry}>{answer.retry}</Button>}
          </>
        )}
      >
        {phase === "loading" && (
          <div aria-hidden="true" className="space-y-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-10 w-1/2" />
          </div>
        )}
      </ReturnDialogFrame>
    );
  }

  const name = recall.recalledBy.name ?? "";
  return (
    <ReturnDialogFrame
      title={text.title}
      subtitle={declining ? decline.subtitle(name) : answer.subtitle(name, flow.assets.length)}
      step={STEPS.ready + Number(declining)}
      sending={sending}
      onClose={close}
      restoreFocus={restoreFocus}
      footer={(
        <>
          {!declining && flow.uploads === "uploading" && (
            <p role="status" className="mr-auto text-2xs text-muted-foreground">{TH_RETURN.photoUploading}</p>
          )}
          <Button key={declining ? "back" : "decline"} variant="outline" className={DIALOG_BUTTON} disabled={sending || error?.final} onClick={() => flow.decline(!declining)}>
            {declining ? decline.back : decline.action}
          </Button>
          <Button key={declining ? "send-decline" : "send-confirm"} className={DIALOG_BUTTON} disabled={!flow.canSend} onClick={() => void flow.send()}>
            {sending ? text.sending : text.confirm}
          </Button>
        </>
      )}
    >
      {declining ? <RecallDeclineStep flow={flow} /> : <RecallConfirmStep flow={flow} />}
      {error ? <ReturnError>{error.text}</ReturnError> : <p className="text-xs leading-5 text-muted-foreground">{text.hint}</p>}
    </ReturnDialogFrame>
  );
}
