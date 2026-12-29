"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { ReturnAsset } from "../../components/return-dialogs/ReturnDialogFrame";

const ReturnRequestDialog = dynamic(() => import("./ReturnRequestDialog").then((module) => module.ReturnRequestDialog), { ssr: false });
const CancelReturnDialog = dynamic(() => import("./CancelReturnDialog").then((module) => module.CancelReturnDialog), { ssr: false });

type Open = { trigger: HTMLElement | null } & ({ request: ReturnAsset[] } | { cancel: ReturnAsset });

/** The two dialogs of a holder, for the list and for one asset. A saved change refreshes the page;
 *  `refreshing` until it shows, so nobody sends the same request again from the old page. */
export function useMyReturnDialogs({ onRequested, fallbackFocus }: { onRequested?: () => void; fallbackFocus: string }) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [open, setOpen] = useState<Open | null>(null);
  function close(refresh: boolean) {
    setOpen(null);
    if (refresh) startRefresh(() => router.refresh());
  }
  const shared = open && {
    onClose: close,
    restoreFocus: () => (open.trigger?.isConnected && !open.trigger.matches(":disabled") ? open.trigger : document.querySelector<HTMLElement>(fallbackFocus))?.focus(),
  };
  return {
    refreshing,
    request: (rows: ReturnAsset[], trigger: HTMLElement | null) => setOpen({ request: rows, trigger }),
    cancel: (asset: ReturnAsset, trigger: HTMLElement | null) => setOpen({ cancel: asset, trigger }),
    dialogs: shared && ("request" in open ? (
      <ReturnRequestDialog
        rows={open.request}
        onSaved={() => { close(true); onRequested?.(); }}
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
