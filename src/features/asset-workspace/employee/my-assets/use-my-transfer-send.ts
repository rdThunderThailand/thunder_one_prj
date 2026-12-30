import { useEffect, useRef, useState } from "react";
import { transferOutcome, type TransferOutcome } from "../../components/transfer-dialogs/transfer-outcomes";
import { useDoubleClickGuard } from "../../components/transfer-dialogs/use-double-click-guard";
import type { ReturnAsset } from "../../components/return-dialogs/ReturnDialogFrame";
import type { MyCoreFailure } from "./my-core-post";

export type MyTransferAnswer = { ok: true } | MyCoreFailure;

/** One sending at a time, and what a refusal means for the dialog. */
export function useMyTransferSend({ action, assets, onDone, onClose }: {
  action: "request" | "cancel"; assets: readonly ReturnAsset[]; onDone: () => void;
  /** `refresh`: the page behind the dialog is out of date. */
  onClose: (refresh: boolean) => void;
}) {
  const [outcome, setOutcome] = useState<TransferOutcome | null>(null);
  const [sending, setSending] = useState(false);
  const running = useRef(false);
  const { stepChanged, tooSoon } = useDoubleClickGuard();
  const locked = outcome?.lock === "all";
  // The button that opens the dialog and the one that sends can lie under the same double click.
  useEffect(stepChanged, [stepChanged]);

  async function send(call: () => Promise<MyTransferAnswer>) {
    if (running.current || locked || tooSoon()) return;
    running.current = true;
    setSending(true);
    setOutcome(null);
    // The action itself may not be reached; then nobody knows whether it was saved.
    const result = await call().catch((): MyTransferAnswer => ({ ok: false, code: "CONNECTION_FAILED", uncertain: true, blocked: [] }));
    running.current = false;
    setSending(false);
    if (result.ok) return onDone();
    setOutcome(transferOutcome(action, result, assets));
    stepChanged();
  }

  return {
    outcome, sending, locked, send,
    clearOutcome: () => setOutcome(null),
    close: () => { if (!running.current && !tooSoon()) onClose(locked); },
  };
}
