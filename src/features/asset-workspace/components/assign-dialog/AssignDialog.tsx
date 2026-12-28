"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { CheckCircleIcon, XIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/lovable/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/lovable/dialog";
import type { AssetListRow } from "../../services/assets-list-types";
import { AssignDialogAssets, AssignDialogDetails } from "./AssignDialogDetails";
import { AssignDialogReview } from "./AssignDialogReview";
import { TH_ASSIGN } from "./assign-dialog-th";
import { useAssignDialog } from "./use-assign-dialog";

const BUTTON = "h-10 px-4";

/** Assign one or many assets to one custodian: details, then review and confirm. All are saved, or none. */
export function AssignDialog({ context, rows, onSaved, onClose, restoreFocus }: {
  context: string; rows: AssetListRow[]; onSaved: () => void; onClose: (refresh: boolean) => void; restoreFocus: () => void;
}) {
  const flow = useAssignDialog({ context, rows, onClose, onSaved: (count, name) => { showAssigned(count, name); onSaved(); } });
  const { assets, blocked, reviewing, sending } = flow;
  const stopped = reviewing && blocked.length > 0;
  const head = stopped ? TH_ASSIGN.blocked : reviewing ? TH_ASSIGN.review : TH_ASSIGN.details;
  const title = useRef<HTMLHeadingElement>(null);
  const opened = useRef(false);
  useEffect(() => {
    // The pressed button is gone after a step, so the new title takes the focus.
    if (opened.current) title.current?.focus();
    opened.current = true;
  }, [reviewing, stopped]);

  return (
    <Dialog open onOpenChange={(open) => { if (!open) flow.close(); }}>
      <DialogContent
        showCloseButton={false}
        aria-busy={sending}
        className="flex max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] flex-col gap-4 rounded-card bg-card p-6 text-foreground motion-reduce:animate-none sm:max-w-140 sm:rounded-card"
        onCloseAutoFocus={(event) => { event.preventDefault(); restoreFocus(); }}
      >
        <div className="space-y-1.5 pr-6">
          <DialogTitle ref={title} tabIndex={-1} className="text-sm leading-6 font-bold tracking-normal outline-none">{head.title}</DialogTitle>
          <DialogDescription className="text-xs leading-5">
            {typeof head.subtitle === "string" ? head.subtitle : head.subtitle(assets.length)}
          </DialogDescription>
        </div>
        <div className="-mx-1 min-h-0 space-y-3.5 overflow-y-auto overscroll-contain px-1">
          <Steps reviewing={reviewing} />
          <AssignDialogAssets assets={assets} blocked={reviewing ? blocked : []} />
          {reviewing ? <AssignDialogReview flow={flow} /> : <AssignDialogDetails flow={flow} />}
        </div>
        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2">
          {sending && <p role="status" className="sr-only">{TH_ASSIGN.sending}</p>}
          {reviewing && <Button variant="ghost" className={BUTTON} disabled={sending} onClick={flow.back}>{TH_ASSIGN.back}</Button>}
          <Button variant="outline" className={BUTTON} disabled={sending} onClick={flow.close}>{TH_ASSIGN.cancel}</Button>
          {reviewing ? (
            <Button key="confirm" className={BUTTON} disabled={!flow.canConfirm} onClick={() => void flow.confirm()}>
              {sending ? TH_ASSIGN.sending : TH_ASSIGN.confirm}
            </Button>
          ) : (
            <Button key="next" className={BUTTON} disabled={!flow.target} onClick={flow.review}>{TH_ASSIGN.next}</Button>
          )}
        </footer>
        <DialogClose
          disabled={sending}
          aria-label={TH_ASSIGN.close}
          className="absolute top-2 right-2 flex size-8 cursor-pointer items-center justify-center rounded-md hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
        >
          <XIcon aria-hidden="true" className="size-4" />
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}

function Steps({ reviewing }: { reviewing: boolean }) {
  return (
    <ol aria-label={TH_ASSIGN.progress} className="flex flex-wrap items-center gap-2 text-xs leading-5">
      {TH_ASSIGN.steps.map((label, index) => (
        <li key={label} aria-current={index === Number(reviewing) ? "step" : undefined} className="flex items-center gap-2">
          {index > 0 && <span aria-hidden="true" className="h-px w-6 bg-border" />}
          <span className={`flex items-center gap-1.5 ${index ? "font-medium text-muted-foreground" : "font-semibold"}`}>
            <span className={`flex size-5 items-center justify-center rounded-full text-2xs leading-4.5 font-semibold ${index <= Number(reviewing) ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
              {index + 1}
            </span>
            {label}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** The design puts this message at the bottom right, above the status bar; the app's other messages stay at the top. */
function showAssigned(count: number, name: string) {
  toast(TH_ASSIGN.done.title, {
    position: "bottom-right",
    description: TH_ASSIGN.done.body(count, name),
    icon: <CheckCircleIcon aria-hidden="true" className="size-4 text-success" />,
    classNames: {
      toast: "items-start! gap-2! bg-background! shadow-float! sm:mb-6 sm:w-120!",
      icon: "mt-0.5 shrink-0",
      title: "font-medium leading-5",
      description: "mt-0.5 text-xs text-muted-foreground wrap-anywhere",
    },
  });
}
