import Link from "next/link";
import { UserCheck } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Checkbox } from "@/components/ui/lovable/checkbox";
import { Skeleton } from "@/components/ui/Skeleton";
import type { AssetListRow } from "../../services/assets-list-types";
import { CategoryThumbnail } from "../CategoryThumbnail";
import { TH_STATUS } from "../overview/overview-th";
import { TH, TH_ROW_MENU, thCustodian } from "./assets-th";
import { AssetsWarrantyState } from "./AssetsFolderTable";
import { AssetsStatusValue } from "./AssetsRowDetails";
import { ReturnRequestedBadge } from "../return-dialogs/ReturnRequestedBadge";
import { TransferWaitingBadge } from "../transfer-dialogs/TransferWaitingBadge";
import { AssetsRowMenu, type RunRowAction } from "./AssetsRowMenu";

// 226px is the design's narrowest card (1280px screen); below that width as many as fit.
const GRID = "grid grid-cols-[repeat(auto-fill,minmax(min(14.125rem,100%),1fr))] gap-4 max-[1439px]:gap-y-3 min-[1280px]:grid-cols-3 min-[1920px]:grid-cols-4";
// The shared Card, so hover matches the Overview; the design's radius is 12px instead of 16px.
const CARD = "relative flex h-47.25 flex-col overflow-hidden rounded-lg! focus-within:border-foreground/20 focus-within:shadow-float";

export function AssetsCardGrid({ rows, selected, pending, firstPage, onSelect, onAction }: {
  rows: AssetListRow[]; selected: Set<string>; pending: boolean;
  /** The server page always sends 12 cards; below 1920px the last 6 stay hidden until the browser drops them. */
  firstPage: boolean;
  onSelect: (id: string, checked: boolean) => void;
  onAction: RunRowAction;
}) {
  return (
    <ul aria-label={TH.listLabel} className={`${GRID} ${pending ? "opacity-60" : ""}`}>
      {rows.map((row, index) => {
        const name = row.name || TH.unnamed;
        const checked = selected.has(row.id);
        return (
          <li key={row.id} className={`min-w-0 ${firstPage && index > 5 ? "max-[1919px]:hidden" : ""}`}>
            <Card className={`${CARD} ${checked ? "border-primary! ring-1 ring-primary" : ""}`}>
              <div className="flex h-17 shrink-0 items-center justify-center bg-muted">
                <CategoryThumbnail iconKey={row.category_icon} className="size-15" iconClassName="size-10" />
              </div>
              <Checkbox
                className="absolute top-3 left-3 rounded-xs border-input bg-card data-[state=checked]:border-primary data-[state=indeterminate]:border-primary"
                aria-label={TH.select(name)}
                disabled={pending}
                checked={checked}
                onCheckedChange={(next) => onSelect(row.id, next === true)}
              />
              <div className="absolute top-1.5 right-1.5">
                <AssetsRowMenu row={row} text={TH_ROW_MENU} horizontal onAction={onAction} />
              </div>
              <div className="flex min-h-0 flex-1 flex-col gap-1 px-3 pt-2.5 pb-3 text-2xs leading-4.5">
                <Link
                  href={`/asset-workspace/assets/${encodeURIComponent(row.id)}`}
                  title={name}
                  className="truncate rounded-xs text-xs leading-5 font-semibold text-foreground hover:text-accent-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {name}
                </Link>
                <div className="flex min-w-0 items-center gap-1.5">
                  <p title={row.location_name || undefined} className="truncate text-muted-foreground">
                    {row.asset_code || "—"} · {row.location_name || "—"}
                  </p>
                  {row.return_request && <ReturnRequestedBadge state={row.return_request.state} />}
                  {row.transfer_request && <TransferWaitingBadge />}
                </div>
                <p className="flex min-w-0 items-center gap-1 text-foreground">
                  <UserCheck aria-hidden="true" className="size-3 shrink-0" />
                  <span className="sr-only">{TH.custodian}: </span>
                  <span title={row.custody?.name || undefined} className="truncate">{thCustodian(row)}</span>
                </p>
                <div className="mt-auto flex items-center justify-between gap-2">
                  <AssetsStatusValue value={row.status} text={TH_STATUS} large />
                  <AssetsWarrantyState warranty={row.current_warranty} />
                </div>
              </div>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}

export function AssetsCardGridLoading() {
  return (
    <div className={GRID}>
      {Array.from({ length: 12 }, (_, index) => (
        <Card key={index} className={`${CARD} ${index > 5 ? "max-[1919px]:hidden" : ""}`}>
          <Skeleton className="h-17 shrink-0 rounded-none" />
          <div className="flex flex-1 flex-col gap-2 px-3 pt-3 pb-3">
            <Skeleton className="h-3.5 w-3/5" />
            <Skeleton className="h-3 w-4/5" />
            <Skeleton className="h-3 w-2/5" />
            <div className="mt-auto flex items-center justify-between">
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-3 w-12" />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
