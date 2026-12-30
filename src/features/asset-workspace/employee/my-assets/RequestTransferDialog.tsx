"use client";

import { useState } from "react";
import { Button } from "@/components/ui/lovable/button";
import { CurrentHolder, DIALOG_BUTTON, ReturnDialogFrame, showReturnDone, type ReturnAsset } from "../../components/return-dialogs/ReturnDialogFrame";
import { holders } from "../../components/return-dialogs/return-dialogs-th";
import { TransferAssets, TransferError, TransferReason } from "../../components/transfer-dialogs/TransferParts";
import { TransferLocationField, type TransferLocation } from "../../components/transfer-dialogs/TransferLocationField";
import { TH_TRANSFER } from "../../components/transfer-dialogs/transfer-dialogs-th";
import { transferRequestBody } from "../../domain/asset-transfer-request";
import { NewHolderField } from "./NewHolderField";
import type { NewHolder } from "./new-holders";
import { requestTransferAction, searchNewHoldersAction } from "./my-transfers-actions";
import { TH_MY_TRANSFER } from "./my-transfers-th";
import { useMyTransferSend } from "./use-my-transfer-send";

const text = TH_MY_TRANSFER.request;

/** The holder asks to transfer one or many of their assets to one person. All are saved, or none; nothing changes before the approval. */
export function RequestTransferDialog({
  context, rows, onSaved, onClose, restoreFocus, sendRequest = requestTransferAction, searchPeople = searchNewHoldersAction,
}: {
  /** `tenantId:userId`, only for the list of locations. The request itself uses the session. */
  context: string;
  rows: ReturnAsset[]; onSaved: () => void;
  /** `refresh`: the page behind the dialog is out of date. */
  onClose: (refresh: boolean) => void;
  restoreFocus: () => void;
  sendRequest?: typeof requestTransferAction; searchPeople?: typeof searchNewHoldersAction;
}) {
  // A refresh of the page behind the dialog changes nothing here.
  const [assets] = useState(rows);
  const [holder, setHolder] = useState<NewHolder | null>(null);
  const [location, setLocation] = useState<TransferLocation | null>(null);
  const [reason, setReason] = useState("");
  const [listRead, setListRead] = useState(0);
  const { outcome, sending, locked, send, clearOutcome, close } = useMyTransferSend({
    action: "request", assets, onClose,
    onDone: () => {
      showReturnDone(text.done, text.doneBody(assets.length));
      onSaved();
    },
  });
  const ready = holder !== null && reason.trim() !== "";

  function submit() {
    if (!holder || !ready) return;
    void send(async () => {
      const result = await sendRequest(transferRequestBody(assets, { toUserId: holder.id, locationId: location?.id ?? null, reason }));
      // The list still offers a location that is gone, so it is read again.
      if (!result.ok && result.code === "NOT_FOUND") setListRead((count) => count + 1);
      return result;
    });
  }

  return (
    <ReturnDialogFrame
      title={text.title}
      subtitle={text.subtitle}
      step={Number(locked)}
      sending={sending}
      onClose={close}
      restoreFocus={restoreFocus}
      footer={locked ? (
        <Button className={DIALOG_BUTTON} onClick={close}>{TH_TRANSFER.closeAndRefresh}</Button>
      ) : (
        <>
          {sending && <p role="status" className="sr-only">{text.sending}</p>}
          <Button variant="outline" className={DIALOG_BUTTON} disabled={sending} onClick={close}>{TH_TRANSFER.cancel}</Button>
          <Button className={DIALOG_BUTTON} disabled={sending || !ready} onClick={submit}>{sending ? text.sending : text.confirm}</Button>
        </>
      )}
    >
      <TransferAssets assets={assets} />
      <CurrentHolder names={holders(assets)} />
      <NewHolderField
        value={holder}
        disabled={sending || locked}
        searchPeople={searchPeople}
        onChange={(next) => {
          setHolder(next);
          clearOutcome();
        }}
      />
      <TransferLocationField
        key={listRead}
        context={context}
        value={location}
        disabled={sending || locked}
        onChange={(next) => {
          setLocation(next);
          clearOutcome();
        }}
      />
      <TransferReason
        id="transfer-request-reason"
        label={text.reason}
        value={reason}
        placeholder={text.reasonPlaceholder}
        required
        disabled={sending || locked}
        onChange={setReason}
      />
      {outcome && <TransferError outcome={outcome} />}
    </ReturnDialogFrame>
  );
}
