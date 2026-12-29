"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/lovable/button";
import { recallBody, recallChoice } from "../../domain/asset-recall";
import { cancelRecalls, recallAssets, type AssignManyResult } from "../../services/asset-assignments-write";
import type { AssetListRow } from "../../services/assets-list-types";
import {
  CurrentHolder, DIALOG_BUTTON, ReturnAssetName, ReturnAssetsBox, ReturnDialogFrame, ReturnError, showReturnDone,
} from "./ReturnDialogFrame";
import { holderNames, TH_RECALL } from "./recall-dialogs-th";
import { holders, returnBlockedText, returnFailureText } from "./return-dialogs-th";

type DialogProps = {
  context: string; rows: AssetListRow[]; onSaved: () => void;
  /** `refresh`: the list behind the dialog is out of date. */
  onClose: (refresh: boolean) => void;
  restoreFocus: () => void;
};

/** Asks the holders to return these assets. Departments' assets stay out and are named as such. */
export function RecallDialog({ rows, ...props }: DialogProps) {
  // The rows it was opened with, so a refresh of the list behind it changes nothing here.
  const [choice] = useState(() => recallChoice(rows));
  if (choice.block !== null) return null;
  return (
    <ConfirmDialog
      action="recall"
      rows={choice.people}
      departments={choice.departments}
      send={(signal) => recallAssets(props.context, recallBody(choice.people), signal)}
      {...props}
    />
  );
}

/** Takes a recall back, before or after its holder confirmed; it works until receipt. */
export function CancelRecallDialog({ rows: shown, ...props }: DialogProps) {
  const [rows] = useState(shown);
  return (
    <ConfirmDialog
      action="cancel"
      rows={rows}
      send={(signal) => cancelRecalls(props.context, { assetIds: rows.map((row) => row.id) }, signal)}
      {...props}
    />
  );
}

function ConfirmDialog({ action, rows, departments = [], send, onSaved, onClose, restoreFocus }: DialogProps & {
  action: "recall" | "cancel"; departments?: AssetListRow[]; send: (signal: AbortSignal) => Promise<AssignManyResult>;
}) {
  const text = TH_RECALL[action];
  const failing = action === "recall" ? "recall" : "cancelRecall";
  const [error, setError] = useState<{ text: string; final: boolean } | null>(null);
  const [sending, setSending] = useState(false);
  const running = useRef(false);
  const names = holderNames(rows);

  async function confirm() {
    if (running.current) return;
    running.current = true;
    setSending(true);
    setError(null);
    const result = await send(new AbortController().signal);
    running.current = false;
    setSending(false);
    if (result.ok) {
      showReturnDone(text.done, text.doneBody(result.count, names));
      onSaved();
    } else if (result.blocked.length) setError({ text: returnBlockedText(failing, result.blocked, rows), final: true });
    else setError({ text: returnFailureText(failing, result.code, result.uncertain), final: result.uncertain });
  }

  return (
    <ReturnDialogFrame
      title={text.title}
      subtitle={text.subtitle(rows.length)}
      sending={sending}
      onClose={() => onClose(Boolean(error?.final))}
      restoreFocus={restoreFocus}
      footer={(
        <>
          <Button variant="outline" className={DIALOG_BUTTON} disabled={sending} onClick={() => onClose(Boolean(error?.final))}>{text.back}</Button>
          <Button className={DIALOG_BUTTON} disabled={sending || error?.final} onClick={() => void confirm()}>
            {sending ? text.sending : text.confirm}
          </Button>
        </>
      )}
    >
      <ReturnAssetsBox count={rows.length}>
        {rows.map((row) => (
          <li key={row.id}>
            <ReturnAssetName asset={row} />
          </li>
        ))}
      </ReturnAssetsBox>
      {departments.length > 0 && (
        <section aria-label={TH_RECALL.departments(departments.length)} className="rounded-md bg-warning-muted px-3 py-2.5">
          <p className="text-xs leading-5 font-semibold">{TH_RECALL.departments(departments.length)}</p>
          <ul className="mt-1.5 space-y-3">
            {departments.map((row) => (
              <li key={row.id}>
                <ReturnAssetName asset={row} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <CurrentHolder names={holders(rows)} />
      {error ? <ReturnError>{error.text}</ReturnError> : <p className="text-xs leading-5 text-muted-foreground">{text.hint(names)}</p>}
    </ReturnDialogFrame>
  );
}
