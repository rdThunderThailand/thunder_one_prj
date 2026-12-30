"use client";

import { useRef } from "react";
import Link from "next/link";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/lovable/dropdown-menu";
import { Button } from "@/components/ui/lovable/button";
import {
  AssignmentIcon, CheckIcon, DisposeIcon, EditIcon, EyeIcon, LocationIcon, MoreIcon, RefreshIcon, RetireIcon, ReturnIcon, TransferIcon, XIcon,
} from "@/components/ui/icons";
import type { AssetListRow } from "../../services/assets-list-types";
import { waitingHref } from "../../domain/asset-return-request";
import { transferHref } from "../../domain/asset-transfer-request";
import { assetReturnBlock } from "../../domain/assignment-return";
import { selectionOutcome, statusMenu, type SelectionAction } from "./selection-actions";

const CUSTODY = [
  { action: "assign", label: "Assign", Icon: AssignmentIcon },
  { action: "transfer", label: "Transfer", Icon: TransferIcon },
  { action: "move-location", label: "Move Location", Icon: LocationIcon },
] as const satisfies readonly { action: SelectionAction; label: string; Icon: unknown }[];
const STATUS_ICONS = { "change-status": RefreshIcon, retire: RetireIcon, dispose: DisposeIcon } as const;

const EN = {
  menu: (name: string) => `Actions for ${name}`,
  title: "Actions",
  unnamed: "Unnamed asset",
  view: "View",
  edit: "Edit",
  /** By action and by reason; one that is missing keeps its own English label. */
  actions: {} as Record<string, string>,
  reasons: {} as Record<string, string>,
};
export type AssetsRowMenuText = typeof EN;

export type RowAction = "recall" | "cancel-recall" | "receive" | "transfer" | "review-transfer";
/** Opens the dialog of this action for these assets; `trigger` takes the focus back. */
export type RunRowAction = (action: RowAction, rows: AssetListRow[], trigger: HTMLButtonElement) => void;
type CustodyItem = { label: string; Icon: typeof ReturnIcon } & ({ action: string; href: string } | { action: RowAction; href?: undefined });

/** What this row's return can do now. Without `run` (Reports) only links are possible, so a recall offers nothing there. */
function returnItems(row: AssetListRow, profile: string, run: boolean): CustodyItem[] {
  if (row.transfer_request) {
    // Core refuses a return while a transfer request waits.
    return [{ action: "review-transfer", label: "Review request", Icon: CheckIcon, ...(!run && { href: transferHref(row.transfer_request.batchId) }) }];
  }
  const waiting = row.return_request;
  if (!waiting) return [{ action: "return", label: "Return", Icon: ReturnIcon, href: `${profile}/return` }];
  const receive: CustodyItem[] = waiting.state === "awaiting_holder" ? []
    : [{ action: "receive", label: "Receive return", Icon: ReturnIcon, ...(!run && { href: waitingHref(waiting.state, row.asset_code) }) }];
  return waiting.recalled && run ? [...receive, { action: "cancel-recall", label: "Cancel recall", Icon: XIcon }] : receive;
}

/** PO row actions behind one ⋮ (`horizontal`: ⋯): View, Edit, then only the actions this asset's status allows (05 §4.11).
 *  Without `onAction`, a waiting return or transfer links to the Assets list, where it can be answered. */
export function AssetsRowMenu({ row, text = EN, horizontal = false, onAction }: {
  row: AssetListRow; text?: AssetsRowMenuText; horizontal?: boolean; onAction?: RunRowAction;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const name = row.name || text.unnamed;
  const profile = `/asset-workspace/assets/${encodeURIComponent(row.id)}`;
  const custody: CustodyItem[] = CUSTODY.flatMap(({ action, label, Icon }) => {
    const outcome = selectionOutcome(row, action);
    return "href" in outcome ? [{ action, label, Icon, href: outcome.href }] : [];
  });
  // Return sits after Transfer, as in 05 §4.11 (Assigned: Transfer; Return; …).
  if (!assetReturnBlock({ lifecycleStatus: row.status, custody: row.custody })) {
    const move = custody.findIndex((item) => item.action === "move-location");
    custody.splice(move < 0 ? custody.length : move, 0, ...returnItems(row, profile, Boolean(onAction)));
  }
  const status = statusMenu(row);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button ref={trigger} variant="ghost" size="icon-sm" aria-label={text.menu(name)} title={text.title}>
          <MoreIcon aria-hidden="true" className={`size-4 ${horizontal ? "rotate-90" : ""}`} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuItem asChild>
          <Link href={profile}>
            <EyeIcon aria-hidden="true" />
            {text.view}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={`${profile}/edit`}>
            <EditIcon aria-hidden="true" />
            {text.edit}
          </Link>
        </DropdownMenuItem>
        {custody.length > 0 && <DropdownMenuSeparator />}
        {custody.map(({ label, Icon, ...item }) => (item.href !== undefined ? (
          <DropdownMenuItem key={item.action} asChild>
            <Link href={item.href}>
              <Icon aria-hidden="true" />
              {text.actions[item.action] ?? label}
            </Link>
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem key={item.action} onSelect={() => { if (trigger.current) onAction?.(item.action, [row], trigger.current); }}>
            <Icon aria-hidden="true" />
            {text.actions[item.action] ?? label}
          </DropdownMenuItem>
        )))}
        {status.length > 0 && <DropdownMenuSeparator />}
        {status.map(({ action, label, reason, href }) => {
          const Icon = STATUS_ICONS[action];
          return reason ? (
            <DropdownMenuItem key={action} disabled>
              <Icon aria-hidden="true" />
              {text.actions[action] ?? label}
              <span className="ml-auto rounded-control bg-muted px-1.5 py-0.5 text-2xs text-muted-foreground">{text.reasons[reason] ?? reason}</span>
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem key={action} asChild>
              <Link href={href}>
                <Icon aria-hidden="true" />
                {text.actions[action] ?? label}
              </Link>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
