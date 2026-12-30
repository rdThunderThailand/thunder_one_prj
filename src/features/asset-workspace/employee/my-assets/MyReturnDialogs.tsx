"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { ReturnAsset } from "../../components/return-dialogs/ReturnDialogFrame";
import type { TransferRequestDetail } from "../../domain/asset-transfer-request";

const ReturnRequestDialog = dynamic(() => import("./ReturnRequestDialog").then((module) => module.ReturnRequestDialog), { ssr: false });
const RecallAnswerDialog = dynamic(() => import("../../components/return-dialogs/RecallAnswerDialog").then((module) => module.RecallAnswerDialog), { ssr: false });
const RequestTransferDialog = dynamic(() => import("./RequestTransferDialog").then((module) => module.RequestTransferDialog), { ssr: false });
const CancelTransferDialog = dynamic(() => import("./CancelTransferDialog").then((module) => module.CancelTransferDialog), { ssr: false });
const CancelReturnDialog = dynamic(() => import("./CancelReturnDialog").then((module) => module.CancelReturnDialog), { ssr: false });

type Open = { trigger: HTMLElement | null }
  & ({ request: ReturnAsset[] } | { cancel: ReturnAsset } | { answer: string } | { transfer: ReturnAsset[] } | { cancelTransfer: TransferRequestDetail });

/** The dialogs of a holder, for the list and for one asset. `linked`: the recall in the page's `?recall=`, opened by the bell. `context`: `tenantId:userId`, for the transfer request. A saved change refreshes the page;
 *  `refreshing` until it shows, so nobody sends the same request again from the old page. */
export function useMyReturnDialogs({ onRequested, fallbackFocus, linked, context = "" }: {
  onRequested?: () => void; fallbackFocus: string; linked?: string; context?: string;
}) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [picked, setOpen] = useState<Open | null>(null);
  const open: Open | null = picked ?? (linked ? { answer: linked, trigger: null } : null);
  const reload = () => startRefresh(() => router.refresh());
  function close(refresh: boolean) {
    setOpen(null);
    if (linked) {
      const params = new URLSearchParams(window.location.search);
      params.delete("recall");
      // Replaced, so Back does not open the dialog again.
      window.history.replaceState(null, "", `${window.location.pathname}${params.size ? `?${params}` : ""}`);
    }
    if (refresh) reload();
  }
  const shared = open && {
    onClose: close,
    restoreFocus: () => (open.trigger?.isConnected && !open.trigger.matches(":disabled") ? open.trigger : document.querySelector<HTMLElement>(fallbackFocus))?.focus(),
  };
  return {
    refreshing,
    reload,
    request: (rows: ReturnAsset[], trigger: HTMLElement | null) => setOpen({ request: rows, trigger }),
    cancel: (asset: ReturnAsset, trigger: HTMLElement | null) => setOpen({ cancel: asset, trigger }),
    answer: (batchId: string, trigger: HTMLElement | null) => setOpen({ answer: batchId, trigger }),
    transfer: (rows: ReturnAsset[], trigger: HTMLElement | null) => setOpen({ transfer: rows, trigger }),
    cancelTransfer: (request: TransferRequestDetail, trigger: HTMLElement | null) => setOpen({ cancelTransfer: request, trigger }),
    dialogs: shared && ("request" in open ? (
      <ReturnRequestDialog
        rows={open.request}
        onSaved={() => { close(true); onRequested?.(); }}
        {...shared}
      />
    ) : "answer" in open ? (
      <RecallAnswerDialog
        key={open.answer}
        batchId={open.answer}
        onSaved={() => close(true)}
        {...shared}
      />
    ) : "transfer" in open ? (
      <RequestTransferDialog
        context={context}
        rows={open.transfer}
        onSaved={() => { close(true); onRequested?.(); }}
        {...shared}
      />
    ) : "cancelTransfer" in open ? (
      <CancelTransferDialog
        request={open.cancelTransfer}
        onSaved={() => close(true)}
        {...shared}
      />
    ) : (
      <CancelReturnDialog
        asset={open.cancel}
        onSaved={() => close(true)}
        {...shared}
      />
    )),
  };
}
