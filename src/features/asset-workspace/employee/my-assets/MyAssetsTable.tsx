"use client";

import Link from "next/link";
import { CheckIcon, EyeIcon, MoreIcon, ReturnIcon, XIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/lovable/button";
import { Checkbox } from "@/components/ui/lovable/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/lovable/dropdown-menu";
import { Skeleton } from "@/components/ui/Skeleton";
import { AssetsWarrantyState } from "../../components/assets-list/AssetsFolderTable";
import { AssetsStatusValue } from "../../components/assets-list/AssetsRowDetails";
import { TH, TH_ROW_MENU } from "../../components/assets-list/assets-th";
import { CategoryThumbnail } from "../../components/CategoryThumbnail";
import { TH_STATUS, thDate } from "../../components/overview/overview-th";
import { TH_RECALL } from "../../components/return-dialogs/recall-dialogs-th";
import { TH_RETURN } from "../../components/return-dialogs/return-dialogs-th";
import { ReturnRequestedBadge } from "../../components/return-dialogs/ReturnRequestedBadge";
import { canRequestReturn } from "../../domain/asset-return-request";
import type { AssetListRow } from "../../services/assets-list-types";
import { TH_MINE } from "./my-assets-th";

const CHECKBOX = "rounded-xs border-input bg-card data-[state=checked]:border-primary data-[state=indeterminate]:border-primary";
const CELL = "h-11 border-t border-border px-1 align-middle first:pl-3 last:pr-3";
// Below md the asset, its status and the actions show, so a phone needs no sideways scroll.
const WIDE = "hidden md:table-cell";
const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export type MyAssetActions = {
  onRequest: (rows: AssetListRow[], trigger: HTMLElement | null) => void;
  onCancel: (row: AssetListRow, trigger: HTMLElement | null) => void;
  onAnswer: (batchId: string, trigger: HTMLElement | null) => void;
};

function Head({ tick }: { tick?: React.ReactNode }) {
  return (
    <thead className="sticky top-0 z-20 bg-muted text-muted-foreground [&_th]:h-8 [&_th]:px-1 [&_th]:font-semibold [&_th:first-child]:pl-3 [&_th:last-child]:pr-3">
      <tr>
        <th scope="col" className="w-10">{tick}</th>
        <th scope="col">{TH.asset}</th>
        <th scope="col" className={`w-[18%] ${WIDE}`}>{TH.location}</th>
        <th scope="col" className={`w-[14%] ${WIDE}`}>{TH_MINE.assignedOn}</th>
        <th scope="col" className="w-24 md:w-[13%]">{TH.status}</th>
        <th scope="col" className={`w-[14%] ${WIDE}`}>{TH.warranty}</th>
        <th scope="col" className="w-20 text-right">{TH.manage}</th>
      </tr>
    </thead>
  );
}

const TABLE = "w-full table-fixed border-separate border-spacing-0 text-left text-2xs leading-4.5";

export function MyAssetsTable({ rows, href, selected, pending, onSelect, onSelectAll, ...actions }: MyAssetActions & {
  rows: AssetListRow[]; href: (id: string) => string; selected: Set<string>; pending: boolean;
  onSelect: (id: string, checked: boolean) => void; onSelectAll: (checked: boolean) => void;
}) {
  const requestable = rows.filter(canRequestReturn).length;
  return (
    <table className={`${TABLE} ${pending ? "opacity-60" : ""}`}>
      <caption className="sr-only">{TH_MINE.title}</caption>
      <Head tick={(
        <Checkbox
          className={CHECKBOX}
          aria-label={TH.selectPage}
          disabled={pending || !requestable}
          checked={selected.size === 0 ? false : selected.size === requestable ? true : "indeterminate"}
          onCheckedChange={(checked) => onSelectAll(checked === true)}
        />
      )} />
      <tbody>
        {rows.map((row) => (
          <MyAssetRow
            key={row.id}
            row={row}
            href={href(row.id)}
            checked={selected.has(row.id)}
            pending={pending}
            onSelect={onSelect}
            {...actions}
          />
        ))}
      </tbody>
    </table>
  );
}

function MyAssetRow({ row, href, checked, pending, onSelect, onRequest, onCancel, onAnswer }: MyAssetActions & {
  row: AssetListRow; href: string; checked: boolean; pending: boolean; onSelect: (id: string, checked: boolean) => void;
}) {
  const name = row.name || TH.unnamed;
  const requestable = canRequestReturn(row);
  const since = row.custody?.since;
  const waiting = row.return_request;
  const recall = waiting?.state === "awaiting_holder" ? waiting.batchId : null;
  const hint = !waiting ? TH_MINE.notReturnable : waiting.state === "awaiting_holder" ? TH_MINE.recalledRow : TH_MINE.waitingRow;
  return (
    <tr className={checked ? "bg-accent" : "hover:bg-muted"}>
      <td className={CELL}>
        <span title={requestable ? undefined : hint} className="flex">
          <Checkbox
            className={CHECKBOX}
            aria-label={TH.select(name)}
            disabled={pending || !requestable}
            checked={checked}
            onCheckedChange={(next) => onSelect(row.id, next === true)}
          />
        </span>
      </td>
      <td className={CELL}>
        <div className="flex min-w-0 items-center gap-2.5 py-0.5">
          <CategoryThumbnail iconKey={row.category_icon} className="size-7 rounded-sm!" iconClassName="size-4" />
          <div className="min-w-0 flex-1">
            <Link
              href={href}
              title={name}
              className={`block truncate rounded-xs text-xs leading-5 font-semibold text-foreground hover:text-accent-foreground hover:underline ${FOCUS}`}
            >
              {name}
            </Link>
            <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-muted-foreground">
              <span className="truncate">{row.asset_code || "—"}</span>
              {waiting && <ReturnRequestedBadge state={waiting.state} />}
            </span>
          </div>
        </div>
      </td>
      <td className={`${CELL} ${WIDE}`}>
        <span title={row.location_name || undefined} className="block truncate">{row.location_name || "—"}</span>
      </td>
      <td className={`${CELL} ${WIDE}`}>{since ? <time dateTime={since}>{thDate(since)}</time> : "—"}</td>
      <td className={CELL}>
        <AssetsStatusValue value={row.status} text={TH_STATUS} />
      </td>
      <td className={`${CELL} ${WIDE}`}>
        <AssetsWarrantyState warranty={row.current_warranty} detailed />
      </td>
      <td className={CELL}>
        <div className="flex items-center justify-end">
          <Button asChild variant="ghost" size="icon-sm" className="size-7 text-primary hover:text-primary max-sm:hidden">
            <Link href={href} aria-label={TH.viewAsset(name)} title={TH_ROW_MENU.view}>
              <EyeIcon aria-hidden="true" className="size-4" />
            </Link>
          </Button>
          <RowMenu
            row={row}
            href={href}
            name={name}
            pending={pending}
            onRequest={requestable ? (trigger) => onRequest([row], trigger) : undefined}
            onAnswer={recall ? (trigger) => onAnswer(recall, trigger) : undefined}
            onCancel={waiting && !waiting.recalled ? (trigger) => onCancel(row, trigger) : undefined}
          />
        </div>
      </td>
    </tr>
  );
}

function RowMenu({ row, href, name, pending, onRequest, onAnswer, onCancel }: {
  row: AssetListRow; href: string; name: string; pending: boolean;
  onRequest?: (trigger: HTMLElement | null) => void; onAnswer?: (trigger: HTMLElement | null) => void; onCancel?: (trigger: HTMLElement | null) => void;
}) {
  const triggerId = `my-asset-menu-${row.id}`;
  const trigger = () => document.getElementById(triggerId);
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
        {onRequest && (
          <DropdownMenuItem onSelect={() => onRequest(trigger())}>
            <ReturnIcon aria-hidden="true" />
            {TH_MINE.requestReturn}
          </DropdownMenuItem>
        )}
        {onAnswer && (
          <DropdownMenuItem onSelect={() => onAnswer(trigger())}>
            <CheckIcon aria-hidden="true" />
            {TH_RECALL.answer.confirm}
          </DropdownMenuItem>
        )}
        {onCancel && (
          <DropdownMenuItem onSelect={() => onCancel(trigger())}>
            <XIcon aria-hidden="true" />
            {TH_RETURN.cancelRequest.action}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function MyAssetsTableLoading() {
  return (
    <table aria-hidden="true" className={TABLE}>
      <Head tick={<Skeleton className="size-4" />} />
      <tbody>
        {Array.from({ length: 8 }, (_, index) => (
          <tr key={index}>
            <td className={CELL}><Skeleton className="size-4" /></td>
            <td className={CELL}>
              <div className="flex items-center gap-2.5">
                <Skeleton className="size-7 shrink-0 rounded-sm" />
                <Skeleton className="h-3 w-3/5" />
              </div>
            </td>
            <td className={`${CELL} ${WIDE}`}><Skeleton className="h-3 w-4/5" /></td>
            <td className={`${CELL} ${WIDE}`}><Skeleton className="h-3 w-3/5" /></td>
            <td className={CELL}><Skeleton className="h-5.5 w-16 rounded-full" /></td>
            <td className={`${CELL} ${WIDE}`}><Skeleton className="h-3 w-3/5" /></td>
            <td className={CELL}><Skeleton className="ml-auto h-4 w-12" /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
