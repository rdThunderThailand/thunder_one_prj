import { useRef, useState } from "react";
import { assignManyBody, type BlockedAsset } from "../../domain/assign-many";
import type { AssignTarget } from "../../domain/assignment-assign";
import { useProfileRead } from "../../hooks/use-asset-profile";
import { useKeptReferenceTrees } from "../../hooks/use-kept-reference-trees";
import { assignAssets } from "../../services/asset-assignments-write";
import type { AssetListRow } from "../../services/assets-list-types";
import { getAssignOptions } from "../assignments/use-assign-flow";
import { failureText, TH_ASSIGN } from "./assign-dialog-th";

/** The dialog keeps the rows it was opened with, so a refresh of the list behind it changes nothing here. */
export function useAssignDialog({ context, rows, onSaved, onClose }: {
  context: string; rows: AssetListRow[];
  onSaved: (count: number, name: string) => void;
  /** `refresh`: the list behind the dialog is out of date. */
  onClose: (refresh: boolean) => void;
}) {
  const [assets] = useState(rows);
  // -1: none of the lists it can read ahead (categories, locations) are used here.
  const keptTrees = useKeptReferenceTrees(context, -1);
  const options = useProfileRead(`${context}:assign-options`, (signal) => getAssignOptions(context, signal));
  const [reviewing, setReviewing] = useState(false);
  const [type, setType] = useState<AssignTarget["type"]>("person");
  const [target, setTarget] = useState<AssignTarget | null>(null);
  const [targetError, setTargetError] = useState<string>();
  const [blocked, setBlocked] = useState<BlockedAsset[]>([]);
  const [failure, setFailure] = useState<{ text: string; uncertain: boolean } | null>(null);
  const [sending, setSending] = useState(false);
  const running = useRef(false);
  const canConfirm = reviewing && Boolean(target) && !sending && !blocked.length && !failure?.uncertain;

  async function confirm() {
    if (!target || !canConfirm || running.current) return;
    running.current = true;
    setSending(true);
    setFailure(null);
    const result = await assignAssets(context, assignManyBody(assets, target), new AbortController().signal);
    running.current = false;
    setSending(false);
    if (result.ok) onSaved(result.count, target.name);
    else if (result.blocked.length) setBlocked(result.blocked);
    else if (result.code === "NOT_FOUND" && !result.uncertain) {
      setTarget(null);
      setTargetError(TH_ASSIGN.custodianGone);
      setReviewing(false);
    } else setFailure({ text: failureText(result.code, result.uncertain), uncertain: result.uncertain });
  }

  return {
    context, assets, options, keptTrees, reviewing, type, target, targetError, blocked, failure, sending, canConfirm, confirm,
    chooseType: (next: AssignTarget["type"]) => {
      setType(next);
      if (next !== type) setTarget(null);
      setTargetError(undefined);
    },
    chooseTarget: (next: AssignTarget) => {
      setTarget(next);
      setTargetError(undefined);
    },
    review: () => {
      if (!target) return;
      setFailure((previous) => (previous?.uncertain ? previous : null));
      setReviewing(true);
    },
    back: () => setReviewing(false),
    close: () => { if (!running.current) onClose(blocked.length > 0 || Boolean(failure?.uncertain)); },
  };
}
export type AssignDialogState = ReturnType<typeof useAssignDialog>;
