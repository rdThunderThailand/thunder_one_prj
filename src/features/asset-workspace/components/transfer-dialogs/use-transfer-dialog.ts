import { useRef, useState } from "react";
import { transferManyBody } from "../../domain/asset-transfer-request";
import type { AssignTarget } from "../../domain/assignment-assign";
import { isCurrentHolder } from "../../domain/assignment-transfer";
import { useProfileRead } from "../../hooks/use-asset-profile";
import { useKeptReferenceTrees } from "../../hooks/use-kept-reference-trees";
import { transferAssets } from "../../services/asset-assignments-write";
import type { AssetListRow } from "../../services/assets-list-types";
import { getAssignOptions } from "../assignments/use-assign-flow";
import type { TransferLocation } from "./TransferLocationField";
import { sameHolderText } from "./transfer-dialogs-th";
import { transferOutcome, type TransferOutcome } from "./transfer-outcomes";
import { useDoubleClickGuard } from "./use-double-click-guard";

/** The dialog keeps the rows it was opened with, so a refresh of the list behind it changes nothing here. */
export function useTransferDialog({ context, rows, onSaved, onClose }: {
  context: string; rows: AssetListRow[];
  onSaved: (count: number, target: AssignTarget) => void;
  /** `refresh`: the list behind the dialog is out of date. */
  onClose: (refresh: boolean) => void;
}) {
  const [assets] = useState(rows);
  // 1: reads the locations ahead, together with the options.
  const keptTrees = useKeptReferenceTrees(context, 1);
  const options = useProfileRead(`${context}:assign-options`, (signal) => getAssignOptions(context, signal));
  const [reviewing, setReviewing] = useState(false);
  const [type, setType] = useState<AssignTarget["type"]>("person");
  const [target, setTarget] = useState<AssignTarget | null>(null);
  const [location, setLocation] = useState<TransferLocation | null>(null);
  const [reason, setReason] = useState("");
  const [outcome, setOutcome] = useState<TransferOutcome | null>(null);
  const [sending, setSending] = useState(false);
  const running = useRef(false);
  const guard = useDoubleClickGuard();
  const targetError = target ? sameHolderText(target, assets.filter((asset) => isCurrentHolder(asset.custody, target))) : undefined;
  const ready = Boolean(target) && !targetError;
  const locked = outcome?.lock === "all";

  async function confirm() {
    if (!target || !ready || !reviewing || locked || running.current || guard.tooSoon()) return;
    running.current = true;
    setSending(true);
    setOutcome(null);
    const body = transferManyBody(assets, { target, locationId: location?.id ?? null, reason });
    const result = await transferAssets(context, body, new AbortController().signal);
    running.current = false;
    setSending(false);
    if (result.ok) return onSaved(result.count, target);
    const next = transferOutcome("transfer", result, assets);
    setOutcome(next);
    if (next.lock === "fields") {
      // The lists still offer what is gone, so the fields read them again.
      keptTrees.clear();
      setReviewing(false);
    }
  }

  return {
    context, assets, options, keptTrees, reviewing, type, target, targetError, location, reason, outcome, sending, ready, locked, confirm, setReason,
    chooseType: (next: AssignTarget["type"]) => {
      setType(next);
      if (next !== type) setTarget(null);
    },
    chooseTarget: (next: AssignTarget) => {
      setTarget(next);
      setOutcome(null);
    },
    chooseLocation: (next: TransferLocation | null) => {
      setLocation(next);
      setOutcome(null);
    },
    review: () => {
      if (!ready) return;
      setOutcome(null);
      setReviewing(true);
      guard.stepChanged();
    },
    back: () => {
      setOutcome(null);
      setReviewing(false);
      guard.stepChanged();
    },
    close: () => { if (!running.current && !guard.tooSoon()) onClose(locked); },
  };
}
export type TransferDialogState = ReturnType<typeof useTransferDialog>;
