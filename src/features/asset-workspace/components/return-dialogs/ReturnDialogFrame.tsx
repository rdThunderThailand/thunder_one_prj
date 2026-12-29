import { useEffect, useRef, type ReactNode } from "react";
import { toast } from "sonner";
import { AlertCircleIcon, CheckCircleIcon, XIcon } from "@/components/ui/icons";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/lovable/dialog";
import type { AssetListRow } from "../../services/assets-list-types";
import { CategoryThumbnail } from "../CategoryThumbnail";
import { TH_RETURN } from "./return-dialogs-th";

export const DIALOG_BUTTON = "h-10 px-4";
export type ReturnAsset = Pick<AssetListRow, "id" | "name" | "asset_code" | "category_icon" | "custody">;

/** The frame of the assign dialog: 560px wide, the body scrolls, and it stays open while a change is being saved. */
export function ReturnDialogFrame({ title, subtitle, step = 0, sending, onClose, restoreFocus, footer, children }: {
  title: string; subtitle: string;
  /** Another value moves the focus to the title, because the pressed button is gone. */
  step?: number;
  sending: boolean; onClose: () => void; restoreFocus: () => void; footer: ReactNode; children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = useRef(step);
  useEffect(() => {
    if (shown.current !== step) heading.current?.focus();
    shown.current = step;
  }, [step]);
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !sending) onClose(); }}>
      <DialogContent
        showCloseButton={false}
        aria-busy={sending}
        className="flex max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] flex-col gap-4 rounded-card bg-card p-6 text-foreground motion-reduce:animate-none sm:max-w-140 sm:rounded-card"
        onCloseAutoFocus={(event) => { event.preventDefault(); restoreFocus(); }}
      >
        <div className="space-y-1.5 pr-6">
          <DialogTitle ref={heading} tabIndex={-1} className="text-sm leading-6 font-bold tracking-normal outline-none">{title}</DialogTitle>
          <DialogDescription className="text-xs leading-5">{subtitle}</DialogDescription>
        </div>
        <div className="-mx-1 min-h-0 space-y-3.5 overflow-y-auto overscroll-contain px-1">{children}</div>
        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2">{footer}</footer>
        <DialogClose
          disabled={sending}
          aria-label={TH_RETURN.close}
          className="absolute top-2 right-2 flex size-8 cursor-pointer items-center justify-center rounded-md hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
        >
          <XIcon aria-hidden="true" className="size-4" />
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}

/** The muted box with the chosen assets. */
export function ReturnAssetsBox({ count, children }: { count: number; children: ReactNode }) {
  return (
    <section aria-label={TH_RETURN.selected(count)} className="rounded-md bg-background px-3 py-2.5">
      <p className="text-xs leading-5 font-semibold">{TH_RETURN.selected(count)}</p>
      <ul className="mt-1.5 space-y-3">{children}</ul>
    </section>
  );
}

export function ReturnAssetName({ asset }: { asset: ReturnAsset }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2.5">
      <CategoryThumbnail iconKey={asset.category_icon} className="size-7 rounded-sm!" iconClassName="size-4" />
      <div className="min-w-0 flex-1">
        <p title={asset.name} className="truncate text-xs leading-5 font-semibold">{asset.name}</p>
        <p className="mt-px truncate text-2xs leading-4.5 text-muted-foreground">{asset.asset_code}</p>
      </div>
    </div>
  );
}

export function CurrentHolder({ names }: { names: string }) {
  return (
    <div className="text-xs leading-5">
      <p className="font-semibold">{TH_RETURN.holder}</p>
      <p className="mt-1.5 font-medium wrap-anywhere">{names}</p>
    </div>
  );
}

export function ReturnError({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="flex gap-2 rounded-md bg-error-muted px-3 py-2.5 text-xs leading-5 text-t1-red-700">
      <AlertCircleIcon aria-hidden="true" className="size-4 shrink-0" />
      <p className="min-w-0 flex-1 wrap-anywhere">{children}</p>
    </div>
  );
}

/** Bottom right, as the design draws it and as the assign dialog does. */
export function showReturnDone(title: string, description: string) {
  toast(title, {
    position: "bottom-right",
    description,
    icon: <CheckCircleIcon aria-hidden="true" className="size-4 text-success" />,
    classNames: {
      toast: "items-start! gap-2! bg-background! shadow-float! sm:mb-6 sm:w-120!",
      icon: "mt-0.5 shrink-0",
      title: "font-medium leading-5",
      description: "mt-0.5 text-xs text-muted-foreground wrap-anywhere",
    },
  });
}
