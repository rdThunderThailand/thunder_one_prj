import Link from "next/link";
import { CheckIcon, EyeIcon, MoreIcon, ReturnIcon, TransferIcon, XIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/lovable/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/lovable/dropdown-menu";
import { TH_ROW_MENU } from "../../components/assets-list/assets-th";
import { TH_RECALL } from "../../components/return-dialogs/recall-dialogs-th";
import { TH_RETURN } from "../../components/return-dialogs/return-dialogs-th";
import { transferBlockText } from "../../components/transfer-dialogs/transfer-dialogs-th";
import { canRequestReturn } from "../../domain/asset-return-request";
import { transferRequestBlock, type TransferRequestDetail } from "../../domain/asset-transfer-request";
import type { AssetListRow } from "../../services/assets-list-types";
import { TH_MINE } from "./my-assets-th";
import { TH_MY_TRANSFER } from "./my-transfers-th";

export type MyAssetActions = {
  onRequest: (rows: AssetListRow[], trigger: HTMLElement | null) => void;
  onCancel: (row: AssetListRow, trigger: HTMLElement | null) => void;
  onAnswer: (batchId: string, trigger: HTMLElement | null) => void;
  onTransfer: (rows: AssetListRow[], trigger: HTMLElement | null) => void;
  onCancelTransfer: (request: TransferRequestDetail, trigger: HTMLElement | null) => void;
  /** The caller's open transfer requests; `null`: the read failed. */
  requests: TransferRequestDetail[] | null;
};

/** What the holder can do with one asset now. */
export function MyAssetRowMenu({ row, href, name, pending, requests, onRequest, onCancel, onAnswer, onTransfer, onCancelTransfer }: MyAssetActions & {
  row: AssetListRow; href: string; name: string; pending: boolean;
}) {
  const triggerId = `my-asset-menu-${row.id}`;
  const trigger = () => document.getElementById(triggerId);
  const requestable = canRequestReturn(row);
  const waiting = row.return_request;
  const recall = waiting?.state === "awaiting_holder" ? waiting.batchId : null;
  const block = transferRequestBlock([row]);
  const transfer = requests?.find((request) => request.batchId === row.transfer_request?.batchId);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button id={triggerId} variant="ghost" size="icon-sm" disabled={pending} aria-label={TH_ROW_MENU.menu(name)} title={TH_ROW_MENU.title} className="max-sm:size-10">
          <MoreIcon aria-hidden="true" className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuItem asChild>
          <Link href={href}>
            <EyeIcon aria-hidden="true" />
            {TH_ROW_MENU.view}
          </Link>
        </DropdownMenuItem>
        {requestable && (
          <DropdownMenuItem onSelect={() => onRequest([row], trigger())}>
            <ReturnIcon aria-hidden="true" />
            {TH_MINE.requestReturn}
          </DropdownMenuItem>
        )}
        {requestable && (
          <DropdownMenuItem disabled={block !== null} onSelect={() => onTransfer([row], trigger())}>
            <TransferIcon aria-hidden="true" />
            <span className="flex max-w-56 flex-col">
              {TH_MY_TRANSFER.action}
              {block && <span className="text-2xs leading-4.5 text-muted-foreground">{transferBlockText(block)}</span>}
            </span>
          </DropdownMenuItem>
        )}
        {recall && (
          <DropdownMenuItem onSelect={() => onAnswer(recall, trigger())}>
            <CheckIcon aria-hidden="true" />
            {TH_RECALL.answer.confirm}
          </DropdownMenuItem>
        )}
        {waiting && !waiting.recalled && (
          <DropdownMenuItem onSelect={() => onCancel(row, trigger())}>
            <XIcon aria-hidden="true" />
            {TH_RETURN.cancelRequest.action}
          </DropdownMenuItem>
        )}
        {row.transfer_request && (
          // Without the request there is nothing to show in the dialog; the card says that the read failed.
          <DropdownMenuItem disabled={!transfer} onSelect={() => transfer && onCancelTransfer(transfer, trigger())}>
            <XIcon aria-hidden="true" />
            {TH_MY_TRANSFER.cancel.title}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
