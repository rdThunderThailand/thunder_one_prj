"use client";

import { useRef, useState, type RefObject } from "react";
import { Button } from "@/components/ui/lovable/button";
import { MoreIcon, WarningTriangleIcon, XIcon } from "@/components/ui/icons";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/lovable/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/lovable/dropdown-menu";
import { cn } from "@/lib/utils";
import type { AssetCategoryDetail, CategoryStatus } from "../../domain/asset-category";
import { TH_STATUS_CHANGE } from "./category-th";

export function CategoryStatusActions({ category, busy, sending, feedback, onChange }: {
  category: AssetCategoryDetail;
  busy: boolean;
  sending: boolean;
  /** The message on the page after a failed change. */
  feedback: RefObject<HTMLElement | null>;
  /** Resolves to true when the status changed. */
  onChange: (status: CategoryStatus) => Promise<boolean>;
}) {
  const [confirm, setConfirm] = useState(false);
  // Fixed when the window opens: the category already has its new status while the window closes.
  const [target, setTarget] = useState<CategoryStatus>("Inactive");
  const trigger = useRef<HTMLButtonElement>(null);
  const failed = useRef(false);
  const cancel = useRef<HTMLButtonElement>(null);
  const active = category.status === "Active";
  const deactivating = target === "Inactive";
  const text = TH_STATUS_CHANGE[target];

  async function change() {
    failed.current = !await onChange(target);
    setConfirm(false);
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            ref={trigger}
            variant="outline"
            size="icon-sm"
            disabled={busy}
            aria-label={TH_STATUS_CHANGE.menu}
            className="size-9 shrink-0 max-sm:size-10"
          >
            <MoreIcon aria-hidden="true" className="size-4 rotate-90" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="min-w-52"
          onCloseAutoFocus={(event) => { if (confirm) event.preventDefault(); }}
        >
          <DropdownMenuItem
            disabled={busy}
            className={cn(
              "min-h-9 cursor-pointer gap-2 px-3 text-xs font-medium",
              active
                ? "bg-error-muted text-t1-red-700 focus:bg-error-muted focus:text-t1-red-700"
                : "bg-accent text-accent-foreground",
            )}
            onSelect={() => {
              setTarget(active ? "Inactive" : "Active");
              setConfirm(true);
            }}
          >
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-current" />
            {TH_STATUS_CHANGE[active ? "Inactive" : "Active"].action}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={confirm} onOpenChange={(open) => { if (!sending) setConfirm(open); }}>
        <DialogContent
          showCloseButton={false}
          aria-busy={sending}
          className="flex max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-[30rem] flex-col gap-0 overflow-hidden rounded-xl bg-card p-0 motion-reduce:animate-none"
          overlayClassName="motion-reduce:animate-none"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            cancel.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            (failed.current ? feedback : trigger).current?.focus();
            failed.current = false;
          }}
        >
          <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain px-6 py-5">
            <div className="flex items-center gap-3">
              {deactivating && (
                <span
                  aria-hidden="true"
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-warning-muted text-warning"
                >
                  <WarningTriangleIcon className="size-5" />
                </span>
              )}
              <DialogTitle className="min-w-0 flex-1 text-base leading-snug wrap-anywhere">
                {`${text.action} «${category.name}»?`}
              </DialogTitle>
              {deactivating && (
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  aria-label={TH_STATUS_CHANGE.close}
                  disabled={sending}
                  onClick={() => setConfirm(false)}
                >
                  <XIcon aria-hidden="true" className="size-4" />
                </Button>
              )}
            </div>
            <DialogDescription asChild>
              <div className="space-y-3 text-xs leading-relaxed">
                {deactivating && (
                  <div className="space-y-1 rounded-control border border-warning/40 bg-warning-muted px-4 py-3 text-t1-amber-700">
                    {category.assetCount > 0 && (
                      <p className="font-semibold">{TH_STATUS_CHANGE.assets(category.assetCount, category.childCount)}</p>
                    )}
                    <p>{category.assetCount > 0 ? TH_STATUS_CHANGE.assetsStay : TH_STATUS_CHANGE.notForNew}</p>
                    {category.childCount > 0 && <p>{TH_STATUS_CHANGE.childrenStay}</p>}
                  </div>
                )}
                <p>{text.note}</p>
              </div>
            </DialogDescription>
          </div>
          <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-border bg-muted/40 px-6 py-4">
            <Button
              ref={cancel}
              type="button"
              variant="outline"
              disabled={sending}
              onClick={() => setConfirm(false)}
            >
              {TH_STATUS_CHANGE.cancel}
            </Button>
            <Button
              type="button"
              variant={deactivating ? "destructive" : "primary"}
              disabled={busy}
              onClick={() => void change()}
            >
              {sending ? text.sending : text.confirm}
            </Button>
          </footer>
        </DialogContent>
      </Dialog>
    </>
  );
}
