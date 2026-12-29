import type { ReactNode } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/lovable/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/lovable/dropdown-menu";
import {
  CheckSquareIcon, ChevronDownIcon, DisposeIcon, FolderIcon, LocationIcon, RefreshIcon, RetireIcon, TransferIcon, UserPlusIcon,
} from "@/components/ui/icons";
import { waitingRows } from "../../domain/asset-return-request";
import { assetReturnBlock } from "../../domain/assignment-return";
import { canAssignAll } from "../../domain/assign-many";
import type { AssetListRow } from "../../services/assets-list-types";
import { DisabledHint } from "../asset-profile/ProfileControls";
import type { ReceiveAssets } from "./AssetsRowMenu";
import { TH_ASSIGN } from "../assign-dialog/assign-dialog-th";
import { TH, TH_ROW_MENU } from "./assets-th";
import { selectionOutcome, statusMenu, type SelectionAction } from "./selection-actions";

const STATUS_ICONS = { "change-status": RefreshIcon, retire: RetireIcon, dispose: DisposeIcon } as const;
const BUTTON_CLASS = "h-7.5 gap-1.25 rounded-sm px-2.5 text-2xs leading-4.5 font-normal max-sm:h-10";
const ICON_CLASS = "size-3.5 text-primary";

/** `href`: the page that runs the action; `onRun`: the action itself. Without either the button is disabled and `reason` says why. */
function ActionButton({ href, onRun, reason, children }: {
  href?: string | null; onRun?: (trigger: HTMLButtonElement) => void; reason: string; children: ReactNode;
}) {
  if (onRun) {
    return (
      <Button variant="outline" size="sm" className={BUTTON_CLASS} onClick={(event) => onRun(event.currentTarget)}>
        {children}
      </Button>
    );
  }
  if (href) {
    return (
      <Button asChild variant="outline" size="sm" className={BUTTON_CLASS}>
        <Link href={href}>{children}</Link>
      </Button>
    );
  }
  return (
    <DisabledHint below reason={reason}>
      <Button disabled variant="outline" size="sm" className={BUTTON_CLASS}>{children}</Button>
    </DisabledHint>
  );
}

/** The PO's actions, in the PO's order. Assign and receive take the whole selection; the others run for one asset. */
export function AssetsSingleActions({ rows, onAssign, onReceive }: {
  rows: AssetListRow[]; onAssign: (rows: AssetListRow[], trigger: HTMLButtonElement) => void; onReceive: ReceiveAssets;
}) {
  const row = rows.length === 1 ? rows[0] : null;
  const waiting = waitingRows(rows);
  const reason = !row ? TH.singleOnly : waiting === "all" ? TH.returnWaiting : TH.notForThisAsset;
  function pageOf(action: SelectionAction) {
    const outcome = row && selectionOutcome(row, action);
    return outcome && "href" in outcome ? outcome.href : null;
  }
  const returnable = row && !assetReturnBlock({ lifecycleStatus: row.status, custody: row.custody });

  return (
    <>
      <ActionButton onRun={canAssignAll(rows) ? (trigger) => onAssign(rows, trigger) : undefined} reason={TH_ASSIGN.onlyAvailable}>
        <UserPlusIcon aria-hidden="true" className={ICON_CLASS} />
        {TH_ROW_MENU.actions.assign}
      </ActionButton>
      {waiting === "none" ? (
        <ActionButton href={returnable ? `/asset-workspace/assets/${encodeURIComponent(row.id)}/return` : null} reason={reason}>
          {TH.returnSelected}
        </ActionButton>
      ) : (
        <ActionButton
          onRun={waiting === "all" ? (trigger) => onReceive(rows, trigger) : undefined}
          reason={waiting === "mixed" ? TH.returnMixed : TH.returnTooMany}
        >
          {TH_ROW_MENU.actions.receive}
        </ActionButton>
      )}
      <ActionButton href={pageOf("transfer")} reason={reason}>
        <TransferIcon aria-hidden="true" className={ICON_CLASS} />
        {TH_ROW_MENU.actions.transfer}
      </ActionButton>
      <ActionButton href={pageOf("move-location")} reason={reason}>
        <LocationIcon aria-hidden="true" className={ICON_CLASS} />
        {TH_ROW_MENU.actions["move-location"]}
      </ActionButton>
      {row ? <StatusMenu row={row} /> : (
        <ActionButton reason={reason}>
          <StatusLabel />
        </ActionButton>
      )}
      <ActionButton reason={TH.notAvailableYet}>
        <CheckSquareIcon aria-hidden="true" className={ICON_CLASS} />
        {TH.addToInventory}
      </ActionButton>
      <ActionButton reason={TH.notAvailableYet}>
        <FolderIcon aria-hidden="true" className="size-3.5" />
        {TH.addToFolder}
      </ActionButton>
    </>
  );
}

function StatusLabel() {
  return (
    <>
      <RefreshIcon aria-hidden="true" className={ICON_CLASS} />
      {TH.updateStatus}
      <ChevronDownIcon aria-hidden="true" className="size-3" />
    </>
  );
}

function StatusMenu({ row }: { row: AssetListRow }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className={BUTTON_CLASS}>
          <StatusLabel />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {statusMenu(row).map(({ action, label, reason, href }) => {
          const Icon = STATUS_ICONS[action];
          return reason ? (
            <DropdownMenuItem key={action} disabled>
              <Icon aria-hidden="true" />
              {TH_ROW_MENU.actions[action] ?? label}
              <span className="ml-auto rounded-control bg-muted px-1.5 py-0.5 text-2xs text-muted-foreground">{TH_ROW_MENU.reasons[reason] ?? reason}</span>
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem key={action} asChild>
              <Link href={href}>
                <Icon aria-hidden="true" />
                {TH_ROW_MENU.actions[action] ?? label}
              </Link>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
