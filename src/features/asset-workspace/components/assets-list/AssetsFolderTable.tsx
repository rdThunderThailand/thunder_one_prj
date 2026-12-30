import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/lovable/button";
import { Checkbox } from "@/components/ui/lovable/checkbox";
import { EditIcon, EyeIcon } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/Skeleton";
import type { AssetListRow } from "../../services/assets-list-types";
import { CategoryThumbnail } from "../CategoryThumbnail";
import { TH_STATUS } from "../overview/overview-th";
import { TH, TH_ROW_MENU, thCustodian, thWarranty } from "./assets-th";
import { AssetsStatusValue } from "./AssetsRowDetails";
import { ReturnRequestedBadge } from "../return-dialogs/ReturnRequestedBadge";
import { TransferWaitingBadge } from "../transfer-dialogs/TransferWaitingBadge";
import { AssetsRowMenu, type RunRowAction } from "./AssetsRowMenu";
import type { AssetsTableProps } from "./AssetsTable";

const cell = "h-11 border-t border-border px-1 align-middle first:pl-3 last:pr-3";
// The first page and the loading rows have 15; below 1920px only 10 show.
const extraRow = (index: number) => index > 9 ? "max-[1919px]:hidden" : "";
const icon = "size-7 text-primary hover:text-primary";

/** The list view beside the folder panel. Every column fits at 1280, where the table is 712px wide; narrower screens scroll it sideways. */
export function AssetsFolderTable({ rows, selected, pending, firstPage, onSelect, onSelectAll, onAction }: Omit<AssetsTableProps, "locationLayout"> & {
  /** Below 1920px its last 5 rows stay hidden until the browser drops them. */
  firstPage: boolean;
  onAction: RunRowAction;
}) {
  const count = rows.filter((row) => selected.has(row.id)).length;
  return (
    <table className={`w-full min-w-172 table-fixed border-separate border-spacing-0 text-left text-2xs leading-4.5 ${pending ? "opacity-60" : ""}`}>
      <caption className="sr-only">{TH.listLabel}</caption>
      <thead className="sticky top-0 z-20 bg-muted text-muted-foreground [&_th]:h-8 [&_th]:px-1 [&_th]:font-semibold [&_th:first-child]:pl-3 [&_th:last-child]:pr-3">
        <tr>
          <th scope="col" className="w-10">
            <Checkbox
              className="rounded-xs border-input bg-card data-[state=checked]:border-primary data-[state=indeterminate]:border-primary"
              aria-label={TH.selectPage}
              disabled={pending || !rows.length}
              checked={count === 0 ? false : count === rows.length ? true : "indeterminate"}
              onCheckedChange={(checked) => onSelectAll(checked === true)}
            />
          </th>
          <th scope="col">{TH.asset}</th>
          <th scope="col" className="w-[13%]">{TH.location}</th>
          <th scope="col" className="w-[13%]">{TH.custodian}</th>
          <th scope="col" className="w-[13%]">{TH.status}</th>
          <th scope="col" className="w-[15%]">{TH.warranty}</th>
          <th scope="col" className="w-26 text-right">{TH.manage}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <AssetRow
            key={row.id}
            row={row}
            checked={selected.has(row.id)}
            pending={pending}
            className={firstPage ? extraRow(index) : ""}
            onSelect={onSelect}
            onAction={onAction}
          />
        ))}
      </tbody>
    </table>
  );
}

function AssetRow({ row, checked, pending, className, onSelect, onAction }: {
  row: AssetListRow; checked: boolean; pending: boolean; className: string; onSelect: AssetsTableProps["onSelect"];
  onAction: RunRowAction;
}) {
  const name = row.name || TH.unnamed;
  const profile = `/asset-workspace/assets/${encodeURIComponent(row.id)}`;
  return (
    <tr className={`${checked ? "bg-accent" : "hover:bg-muted"} ${className}`}>
      <td className={cell}>
        <Checkbox
          className="rounded-xs border-input bg-card data-[state=checked]:border-primary data-[state=indeterminate]:border-primary"
          aria-label={TH.select(name)}
          disabled={pending}
          checked={checked}
          onCheckedChange={(next) => onSelect(row.id, next === true)}
        />
      </td>
      <td className={cell}>
        <div className="flex min-w-0 items-center gap-2.5">
          <CategoryThumbnail iconKey={row.category_icon} className="size-7 rounded-sm!" iconClassName="size-4" />
          <div className="min-w-0 flex-1">
            <Link
              href={profile}
              title={name}
              className="block truncate rounded-xs text-xs leading-5 font-semibold text-foreground hover:text-accent-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {name}
            </Link>
            <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-muted-foreground">
              <span className="truncate">{row.asset_code || "—"}</span>
              {row.return_request && <ReturnRequestedBadge state={row.return_request.state} />}
              {row.transfer_request && <TransferWaitingBadge />}
            </span>
          </div>
        </div>
      </td>
      <td className={cell}>
        <span title={row.location_name || undefined} className="block truncate">{row.location_name || "—"}</span>
      </td>
      <td className={cell}>
        <span title={row.custody?.name || undefined} className="block truncate">{thCustodian(row)}</span>
      </td>
      <td className={cell}>
        <AssetsStatusValue value={row.status} text={TH_STATUS} />
      </td>
      <td className={cell}>
        <AssetsWarrantyState warranty={row.current_warranty} detailed />
      </td>
      <td className={cell}>
        <div className="flex items-center justify-end">
          <Button asChild variant="ghost" size="icon-sm" className={icon}>
            <Link href={profile} aria-label={TH.viewAsset(name)} title={TH_ROW_MENU.view}>
              <EyeIcon aria-hidden="true" className="size-4" />
            </Link>
          </Button>
          <Button asChild variant="ghost" size="icon-sm" className={icon}>
            <Link href={`${profile}/edit`} aria-label={TH.editAsset(name)} title={TH_ROW_MENU.edit}>
              <EditIcon aria-hidden="true" className="size-4" />
            </Link>
          </Button>
          <AssetsRowMenu row={row} text={TH_ROW_MENU} onAction={onAction} />
        </div>
      </td>
    </tr>
  );
}

/** `detailed`: the end date or the days left on a second line. */
export function AssetsWarrantyState({ warranty, detailed = false }: { warranty: AssetListRow["current_warranty"]; detailed?: boolean }) {
  const state = thWarranty(warranty);
  if (!state) return <span aria-label={TH.noWarranty} className="text-muted-foreground">—</span>;
  return (
    <span className="block min-w-0">
      <Badge color={state.tone} variant="dot" className="max-w-full leading-4.5">
        <span className="truncate">{state.label}</span>
      </Badge>
      {detailed && state.detail && <span className="block truncate text-muted-foreground">{state.detail}</span>}
    </span>
  );
}

export function AssetsFolderTableLoading() {
  return (
    <div className="min-w-172">
      <div className="h-8 bg-muted" />
      {Array.from({ length: 15 }, (_, index) => (
        <div key={index} className={`flex h-11 items-center gap-4 border-t border-border px-3 ${extraRow(index)}`}>
          <Skeleton className="size-4 shrink-0" />
          <Skeleton className="size-7 shrink-0 rounded-sm" />
          <Skeleton className="h-3 flex-2" />
          <Skeleton className="h-3 flex-1" />
          <Skeleton className="h-3 flex-1" />
          <Skeleton className="h-5.5 w-16 rounded-full" />
          <Skeleton className="h-3 flex-1" />
          <Skeleton className="h-4 w-20" />
        </div>
      ))}
    </div>
  );
}
