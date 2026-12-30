import { useEffect, useRef, useState } from "react";
import { rejectTransferBody, TRANSFER_REASON_MAX, type TransferRequestDetail } from "../../domain/asset-transfer-request";
import { approveTransferRequest, getTransferRequest, rejectTransferRequest } from "../../services/asset-assignments-write";
import type { ProfileReadResult } from "../../services/asset-profile-api";
import type { ReturnAsset } from "../return-dialogs/ReturnDialogFrame";
import { transferOutcome, type TransferOutcome } from "./transfer-outcomes";
import { useDoubleClickGuard } from "./use-double-click-guard";

/** One waiting request and the answer to it. `gone`: approved, rejected or cancelled already. */
export function useTransferRequest({ context, batchId, onSaved, onClose }: {
  context: string; batchId: string; onSaved: (rejected: boolean, count: number, request: TransferRequestDetail) => void;
  /** `refresh`: the page behind the dialog is out of date. */
  onClose: (refresh: boolean) => void;
}) {
  const [result, setResult] = useState<ProfileReadResult<TransferRequestDetail> | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  // Kept apart: a refused approval stays refused while the reason for the rejection is written.
  const [approval, setApproval] = useState<TransferOutcome | null>(null);
  const [rejection, setRejection] = useState<TransferOutcome | null>(null);
  const [sending, setSending] = useState(false);
  const running = useRef(false);
  const guard = useDoubleClickGuard();

  useEffect(() => {
    const controller = new AbortController();
    void getTransferRequest(context, batchId, controller.signal)
      .then((next) => { if (!controller.signal.aborted) setResult(next); })
      .catch(() => { /* Only a closed dialog stops the read. */ });
    return () => controller.abort();
  }, [context, batchId, attempt]);

  const request = result?.ok ? result.data : null;
  const phase: "loading" | "ready" | "gone" | "failed" = !result ? "loading" : result.ok ? "ready" : result.code === "NOT_FOUND" ? "gone" : "failed";
  const assets: ReturnAsset[] = (request?.assets ?? []).map(({ id, name, assetTag, category }) => ({
    id, name, asset_code: assetTag, category_icon: category?.iconKey ?? null,
    custody: request && { type: "person", id: request.from.id, name: request.from.name },
  }));
  const outcome = rejecting ? rejection : approval;
  const locked = outcome?.lock === "all";
  const canSend = !sending && !locked
    && (rejecting ? Boolean(reason.trim()) && reason.trim().length <= TRANSFER_REASON_MAX : approval?.lock !== "action");

  async function send() {
    if (running.current || !request || !canSend || guard.tooSoon()) return;
    running.current = true;
    setSending(true);
    const setOutcome = rejecting ? setRejection : setApproval;
    setOutcome(null);
    const { signal } = new AbortController();
    const saved = await (rejecting ? rejectTransferRequest(context, batchId, rejectTransferBody(reason), signal)
      : approveTransferRequest(context, batchId, signal));
    if (saved.ok) onSaved(rejecting, saved.count, request);
    else if (saved.code === "NOT_FOUND" && !saved.uncertain) {
      // A closed request and a new holder or location that is gone get the same answer; reading again tells them apart.
      const again = rejecting ? { ok: false as const, status: 404, code: "NOT_FOUND", message: "" } : await getTransferRequest(context, batchId, signal);
      setResult(again);
      if (again.ok) setOutcome(transferOutcome("approve", saved, assets));
    } else setOutcome(transferOutcome(rejecting ? "reject" : "approve", saved, assets));
    running.current = false;
    setSending(false);
  }

  return {
    phase, request, assets, rejecting, reason, outcome, sending, locked, canSend, send, setReason,
    retry: () => {
      setResult(null);
      setAttempt((count) => count + 1);
    },
    /** Going back keeps the reason. */
    reject: (next: boolean) => {
      setRejection(null);
      setRejecting(next);
      guard.stepChanged();
    },
    close: () => { if (!running.current && !guard.tooSoon()) onClose(phase === "gone" || Boolean(approval || rejection)); },
  };
}
export type TransferRequestState = ReturnType<typeof useTransferRequest>;
