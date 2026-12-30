import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import type { AssetsListUrlState } from "../../hooks/use-assets-list-url";
import type { AssetListRow } from "../../services/assets-list-types";
import type { RowAction } from "./AssetsRowMenu";

// Loaded when it opens, so the list does not carry the custodian pickers.
const AssignDialog = dynamic(() => import("../assign-dialog/AssignDialog").then((module) => module.AssignDialog), { ssr: false });
const ReceiveDialog = dynamic(() => import("../return-dialogs/ReceiveDialog").then((module) => module.ReceiveDialog), { ssr: false });
const RecallDialog = dynamic(() => import("../return-dialogs/RecallDialog").then((module) => module.RecallDialog), { ssr: false });
const CancelRecallDialog = dynamic(() => import("../return-dialogs/RecallDialog").then((module) => module.CancelRecallDialog), { ssr: false });
const RecallAnswerDialog = dynamic(() => import("../return-dialogs/RecallAnswerDialog").then((module) => module.RecallAnswerDialog), { ssr: false });
const TransferDialog = dynamic(() => import("../transfer-dialogs/TransferDialog").then((module) => module.TransferDialog), { ssr: false });
const TransferRequestDialog = dynamic(() => import("../transfer-dialogs/TransferRequestDialog").then((module) => module.TransferRequestDialog), { ssr: false });
const DIALOGS = { assign: AssignDialog, receive: ReceiveDialog, recall: RecallDialog, "cancel-recall": CancelRecallDialog, transfer: TransferDialog };

export interface ListDialog { action: "assign" | RowAction; rows: AssetListRow[]; trigger: HTMLButtonElement }

const focusList = () => document.querySelector<HTMLElement>("[data-assets-scroll]")?.focus();

/** The dialog opened from a row or the toolbar, and the ones that a link from the bell opens (`?recall=`, `?transfer=`). */
export function AssetsListDialogs({ context, url, dialog, onClose }: {
  context: string; url: AssetsListUrlState; dialog: ListDialog | null;
  /** `saved`: the ticked assets have changed. */
  onClose: (saved: boolean) => void;
}) {
  const router = useRouter();
  const shared = dialog && {
    context,
    onSaved: () => { onClose(true); router.refresh(); },
    onClose: (refresh: boolean) => { onClose(false); if (refresh) router.refresh(); },
    restoreFocus: () => (dialog.trigger.isConnected ? dialog.trigger.focus() : focusList()),
  };
  const linked = (key: "recall" | "transfer") => ({
    onSaved: () => { onClose(true); url.closeLink(key); router.refresh(); },
    onClose: (refresh: boolean) => { url.closeLink(key); if (refresh) router.refresh(); },
    restoreFocus: focusList,
  });
  const recallId = url.get("recall");
  const transferId = url.get("transfer");
  const reviewId = dialog?.action === "review-transfer" ? dialog.rows[0]?.transfer_request?.batchId : undefined;
  const ActionDialog = dialog && dialog.action !== "review-transfer" ? DIALOGS[dialog.action] : null;

  return (
    <>
      {shared && ActionDialog && <ActionDialog rows={dialog.rows} {...shared} />}
      {shared && reviewId && <TransferRequestDialog key={reviewId} batchId={reviewId} {...shared} />}
      {recallId && <RecallAnswerDialog key={recallId} batchId={recallId} {...linked("recall")} />}
      {transferId && <TransferRequestDialog key={transferId} context={context} batchId={transferId} {...linked("transfer")} />}
    </>
  );
}
