"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/lovable/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/lovable/dropdown-menu";
import { ChevronDownIcon, ClockIcon, DownloadIcon, FileTextIcon, MoreIcon, PrintIcon, SpinnerIcon } from "@/components/ui/icons";
import { useAssetsListTemplate } from "../../hooks/use-assets-list-template";
import { AssetsTemplateDownloadDialog } from "./AssetsTemplateDownloadDialog";
import { useAssetImportHistory } from "../../hooks/use-asset-import-history";
import { TH } from "./assets-th";
import { ImportHistoryDialog } from "../import-history/ImportHistoryDialog";

type ExportMenuProps = { disabled: boolean; onExport: (trigger: HTMLButtonElement | null) => void };
type LabelsMenuProps = { onLabels: (trigger: HTMLButtonElement | null) => boolean; labelsDisabled: boolean };

export function AssetsMoreActionsMenu({ context, disabled, onExport, onLabels, labelsDisabled }: ExportMenuProps & LabelsMenuProps & { context: string }) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const openingDialogRef = useRef(false);
  const template = useAssetsListTemplate(context);
  const history = useAssetImportHistory(context);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button ref={triggerRef} variant="outline" size="sm" className="max-sm:h-10">
          {TH.more}
          <ChevronDownIcon className="size-3" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72 max-w-[calc(100vw-2rem)]" onCloseAutoFocus={(event) => {
        if (openingDialogRef.current) event.preventDefault();
        openingDialogRef.current = false;
      }}>
        <DropdownMenuItem disabled={disabled} className="items-start" onSelect={() => {
          openingDialogRef.current = true;
          onExport(triggerRef.current);
        }}>
          <DownloadIcon className="mt-0.5" />
          <span className="flex flex-col">
            <span className="text-xs font-medium">{TH.exportAssets}</span>
            <span className="text-2xs text-muted-foreground">{TH.exportAssetsHint}</span>
          </span>
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={template.pending}
          aria-busy={template.pending}
          className="items-start"
          onSelect={() => {
            openingDialogRef.current = true;
            void template.download(triggerRef.current);
          }}
        >
          {template.pending ? (
            <SpinnerIcon className="mt-0.5 animate-spin motion-reduce:animate-none" />
          ) : (
            <FileTextIcon className="mt-0.5" />
          )}
          <span className="flex flex-col">
            <span className="text-xs font-medium">{template.pending ? TH.templatePending : TH.template}</span>
            <span className="text-2xs text-muted-foreground">{TH.templateHint}</span>
          </span>
        </DropdownMenuItem>
        <DropdownMenuItem disabled={labelsDisabled} className="items-start" onSelect={() => {
          openingDialogRef.current = onLabels(triggerRef.current);
        }}>
          <PrintIcon className="mt-0.5" />
          <span className="flex flex-col">
            <span className="text-xs font-medium">{TH.labels}</span>
            <span className="text-2xs text-muted-foreground">{TH.labelsHint}</span>
          </span>
        </DropdownMenuItem>
        <DropdownMenuItem className="items-start" onSelect={() => {
          openingDialogRef.current = true;
          history.show(triggerRef.current);
        }}>
          <ClockIcon className="mt-0.5" />
          <span className="flex flex-col">
            <span className="text-xs font-medium">{TH.importHistory}</span>
            <span className="text-2xs text-muted-foreground">{TH.importHistoryHint}</span>
          </span>
        </DropdownMenuItem>
      </DropdownMenuContent>
      <AssetsTemplateDownloadDialog flow={template} />
      <ImportHistoryDialog flow={history} />
    </DropdownMenu>
  );
}

export function AssetsSelectedExportMenu({ disabled, onExport, onLabels, labelsDisabled }: ExportMenuProps & LabelsMenuProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const openingDialogRef = useRef(false);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button ref={triggerRef} variant="outline" size="icon-sm" className="h-6.5 w-7 rounded-sm max-sm:size-10" aria-label={TH.moreSelected}>
          <MoreIcon className="size-3.5 rotate-90 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" onCloseAutoFocus={(event) => {
        if (openingDialogRef.current) event.preventDefault();
        openingDialogRef.current = false;
      }}>
        <DropdownMenuItem disabled={labelsDisabled} onSelect={() => {
          openingDialogRef.current = onLabels(triggerRef.current);
        }}>
          <PrintIcon />
          {TH.labelsSelected}
        </DropdownMenuItem>
        <DropdownMenuItem disabled={disabled} onSelect={() => {
          openingDialogRef.current = true;
          onExport(triggerRef.current);
        }}>
          <DownloadIcon />
          {TH.exportSelected}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
