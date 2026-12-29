"use client";

import { useRef } from "react";
import Link from "next/link";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/lovable/dropdown-menu";
import { Button } from "@/components/ui/lovable/button";
import {
  AssignmentIcon, DisposeIcon, EditIcon, EyeIcon, LocationIcon, MoreIcon, RefreshIcon, RetireIcon, ReturnIcon, TransferIcon,
} from "@/components/ui/icons";
import type { AssetListRow } from "../../services/assets-list-types";
import { receiveHref } from "../../domain/asset-return-request";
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

/** Opens the receive dialog for these waiting assets; `trigger` takes the focus back. */
export type ReceiveAssets = (rows: AssetListRow[], trigger: HTMLButtonElement) => void;

/** PO row actions behind one ⋮ (`horizontal`: ⋯): View, Edit, then only the actions this asset's status allows (05 §4.11).
 *  Without `onReceive`, a waiting return links to the Assets list, where it can be received. */
export function AssetsRowMenu({ row, text = EN, horizontal = false, onReceive }: {
  row: AssetListRow; text?: AssetsRowMenuText; horizontal?: boolean; onReceive?: ReceiveAssets;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const name = row.name || text.unnamed;
  const profile = `/asset-workspace/assets/${encodeURIComponent(row.id)}`;
  const custody: { action: string; label: string; Icon: typeof ReturnIcon; href?: string }[] = CUSTODY.flatMap(({ action, label, Icon }) => {
    const outcome = selectionOutcome(row, action);
    return "href" in outcome ? [{ action, label, Icon, href: outcome.href }] : [];
  });
  // Return sits after Transfer, as in 05 §4.11 (Assigned: Transfer; Return; …).
  if (!assetReturnBlock({ lifecycleStatus: row.status, custody: row.custody })) {
    const move = custody.findIndex((item) => item.action === "move-location");
    custody.splice(move < 0 ? custody.length : move, 0,
      !row.return_request ? { action: "return", label: "Return", Icon: ReturnIcon, href: `${profile}/return` }
        : { action: "receive", label: "Receive return", Icon: ReturnIcon, href: onReceive ? undefined : receiveHref(row.asset_code) });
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
        {custody.map(({ action, label, Icon, href }) => (href ? (
          <DropdownMenuItem key={action} asChild>
            <Link href={href}>
              <Icon aria-hidden="true" />
              {text.actions[action] ?? label}
            </Link>
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem key={action} onSelect={() => { if (trigger.current) onReceive?.([row], trigger.current); }}>
            <Icon aria-hidden="true" />
            {text.actions[action] ?? label}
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
