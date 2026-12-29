"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/lovable/button";
import { holders, returnBlockedText, returnFailureText, TH_RETURN } from "../../components/return-dialogs/return-dialogs-th";
import {
  CurrentHolder, DIALOG_BUTTON, ReturnAssetName, ReturnAssetsBox, ReturnDialogFrame, ReturnError, showReturnDone, type ReturnAsset,
} from "../../components/return-dialogs/ReturnDialogFrame";
import { cancelReturnAction } from "./my-returns-actions";

const text = TH_RETURN.cancelRequest;

/** The holder takes a request back; it works until the Asset Admin has received the asset. */
export function CancelReturnDialog({ asset: shown, onSaved, onClose, restoreFocus }: {
  asset: ReturnAsset; onSaved: () => void; onClose: (refresh: boolean) => void; restoreFocus: () => void;
}) {
  const [asset] = useState(shown);
  const [error, setError] = useState<{ text: string; final: boolean } | null>(null);
  const [sending, setSending] = useState(false);
  const running = useRef(false);

  async function send() {
    if (running.current) return;
    running.current = true;
    setSending(true);
    setError(null);
    const result = await cancelReturnAction(asset.id).catch(() => ({ ok: false as const, code: "CONNECTION_FAILED", uncertain: true, blocked: [] }));
    running.current = false;
    setSending(false);
    if (result.ok) {
      showReturnDone(text.done, text.doneBody(asset.name));
      onSaved();
    } else if (result.blocked.length) setError({ text: returnBlockedText("cancel", result.blocked, [asset]), final: true });
    else setError({ text: returnFailureText("cancel", result.code, result.uncertain), final: result.uncertain });
  }

  return (
    <ReturnDialogFrame
      title={text.title}
      subtitle={text.subtitle}
      sending={sending}
      onClose={() => onClose(Boolean(error?.final))}
      restoreFocus={restoreFocus}
      footer={(
        <>
          <Button variant="outline" className={DIALOG_BUTTON} disabled={sending} onClick={() => onClose(Boolean(error?.final))}>{text.back}</Button>
          <Button className={DIALOG_BUTTON} disabled={sending || error?.final} onClick={() => void send()}>
            {sending ? text.sending : text.confirm}
          </Button>
        </>
      )}
    >
      <ReturnAssetsBox count={1}>
        <li>
          <ReturnAssetName asset={asset} />
        </li>
      </ReturnAssetsBox>
      <CurrentHolder names={holders([asset])} />
      {error ? <ReturnError>{error.text}</ReturnError> : <p className="text-xs leading-5 text-muted-foreground">{text.hint}</p>}
    </ReturnDialogFrame>
  );
}
