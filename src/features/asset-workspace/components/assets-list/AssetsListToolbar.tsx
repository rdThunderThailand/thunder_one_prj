import type { RefObject } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/lovable/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/lovable/dropdown-menu";
import { Checkbox } from "@/components/ui/lovable/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/lovable/select";
import type { AssetListQuery } from "../../services/assets-list-query";
import {
  ChevronDownIcon, ClockIcon, PlusIcon, QrCodeIcon,
} from "@/components/ui/icons";
import type { AssetListRow } from "../../services/assets-list-types";
import { AssetsMoreActionsMenu, AssetsSelectedExportMenu } from "./AssetsExportMenus";
import type { ReceiveAssets } from "./AssetsRowMenu";
import { AssetsSingleActions } from "./AssetsSingleActions";
import { TH } from "./assets-th";

export function AssetsPageActions({ context, onScan, scanTriggerRef, onExport, exportDisabled, onLabels, labelsDisabled }: {
  context: string;
  onScan: () => void;
  scanTriggerRef: RefObject<HTMLButtonElement | null>;
  onExport: (trigger: HTMLButtonElement | null) => void;
  exportDisabled: boolean;
  onLabels: (trigger: HTMLButtonElement | null) => boolean;
  labelsDisabled: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button ref={scanTriggerRef} variant="outline" size="sm" className="max-sm:h-10" onClick={onScan}>
        <QrCodeIcon aria-hidden="true" className="size-4" />
        {TH.scan}
      </Button>
      <RegisterAssetSplitButton />
      <Button asChild variant="outline" size="sm" className="max-sm:h-10">
        <Link href="/asset-workspace/assets/assignment-history">
          <ClockIcon aria-hidden="true" className="size-4" />
          {TH.assignmentHistory}
        </Link>
      </Button>
      <AssetsMoreActionsMenu context={context} onExport={onExport} disabled={exportDisabled} onLabels={onLabels} labelsDisabled={labelsDisabled} />
    </div>
  );
}

/** PO split button: the main part opens the method choice, the chevron offers the methods directly. */
function RegisterAssetSplitButton() {
  return (
    <div className="flex items-center">
      <Button asChild variant="primary" size="sm" className="rounded-r-none max-sm:h-10">
        <Link href="/asset-workspace/assets/register">
          <PlusIcon className="size-4" />
          {TH.register}
        </Link>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="primary"
            size="icon-sm"
            aria-label={TH.registerMethod}
            className="rounded-l-none border-l border-primary-foreground/30 max-sm:size-10"
          >
            <ChevronDownIcon className="size-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64 max-w-[calc(100vw-2rem)]">
          <DropdownMenuItem asChild>
            <Link href="/asset-workspace/assets/register?mode=single">
              <AssetMenuItemText title={TH.registerSingle} description={TH.registerSingleHint} />
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/asset-workspace/assets/import">
              <AssetMenuItemText title={TH.registerBulk} description={TH.registerBulkHint} />
            </Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function AssetMenuItemText({ title, description }: { title: string; description: string }) {
  return (
    <span className="flex flex-col">
      <span className="text-xs font-medium">{title}</span>
      <span className="text-xs leading-relaxed text-muted-foreground">{description}</span>
    </span>
  );
}

/** Shown only while assets are selected. */
export function AssetsSelectionToolbar({ rows, clear, onAssign, onReceive, onExport, exportDisabled, onLabels }: {
  rows: AssetListRow[]; clear: () => void;
  onAssign: (rows: AssetListRow[], trigger: HTMLButtonElement) => void;
  onReceive: ReceiveAssets;
  onExport: (trigger: HTMLButtonElement | null) => void;
  exportDisabled: boolean;
  onLabels: (trigger: HTMLButtonElement | null) => boolean;
}) {
  return (
    <div role="toolbar" aria-label={TH.selectedActions} className="flex min-w-0 flex-wrap items-center gap-2">
      {/* The PO's ticked box: unticking it clears the selection. */}
      <label className="mr-2 flex cursor-pointer items-center gap-2 max-sm:min-h-10">
        <Checkbox checked aria-label={TH.clearSelection} onCheckedChange={clear} className="rounded-xs" />
        <span
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="text-2xs leading-4.5 font-semibold text-primary"
        >
          {TH.selected(rows.length)}
        </span>
      </label>
      <AssetsSingleActions rows={rows} onAssign={onAssign} onReceive={onReceive} />
      <AssetsSelectedExportMenu onExport={onExport} disabled={exportDisabled} onLabels={onLabels} labelsDisabled={exportDisabled} />
    </div>
  );
}

export function AssetsSortControl({ value, pending, onChange }: {
  value: AssetListQuery["sort"]; pending: boolean; onChange: (value: AssetListQuery["sort"]) => void;
}) {
  return (
    <Select value={value} disabled={pending} onValueChange={(next) => {
      if (next === "created_at" || next === "status_since") onChange(next);
    }}>
      <SelectTrigger aria-label={TH.sort} className="w-51 min-w-0 border-border shadow-none">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="created_at">{TH.sorts.created_at}</SelectItem>
        <SelectItem value="status_since">{TH.sorts.status_since}</SelectItem>
      </SelectContent>
    </Select>
  );
}
