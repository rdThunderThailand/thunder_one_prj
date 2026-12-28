import type { ReactNode } from "react";
import { AlertCircleIcon, InfoIcon } from "@/components/ui/icons";
import { AssetsStatusValue } from "../assets-list/AssetsRowDetails";
import { TH_STATUS } from "../overview/overview-th";
import { blockedText, TH_ASSIGN } from "./assign-dialog-th";
import type { AssignDialogState } from "./use-assign-dialog";

export function AssignDialogReview({ flow }: { flow: AssignDialogState }) {
  const { assets, blocked, failure, target } = flow;
  if (blocked.length) return <ErrorNote>{blockedText(blocked, assets)}</ErrorNote>;
  if (!target) return null;
  const text = TH_ASSIGN.summary;
  return (
    <>
      <section className="space-y-2 px-3.5 py-3 text-xs leading-5">
        <h3 className="font-semibold">{text.title}</h3>
        <dl className="space-y-2">
          <SummaryRow label={text.assets}>{text.assetsValue(assets.length)}</SummaryRow>
          <SummaryRow label={text.custodian}>{text.custodianValue(target)}</SummaryRow>
          <SummaryRow label={text.status}>
            <span className="flex flex-wrap items-center gap-2">
              <AssetsStatusValue value="Available" text={TH_STATUS} />
              <span className="text-2xs">→</span>
              <AssetsStatusValue value="Assigned" text={TH_STATUS} />
            </span>
          </SummaryRow>
        </dl>
      </section>
      {failure ? <ErrorNote>{failure.text}</ErrorNote> : (
        <div className="flex gap-2 rounded-md bg-accent px-3 py-2.5 text-xs leading-5">
          <InfoIcon aria-hidden="true" className="size-4 shrink-0" />
          <p className="min-w-0 flex-1">{TH_ASSIGN.note}</p>
        </div>
      )}
    </>
  );
}

function SummaryRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[6rem_1fr] items-center gap-3 sm:grid-cols-[10.625rem_1fr]">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 wrap-anywhere">{children}</dd>
    </div>
  );
}

function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="flex gap-2 rounded-md bg-error-muted px-3 py-2.5 text-xs leading-5 text-t1-red-700">
      <AlertCircleIcon aria-hidden="true" className="size-4 shrink-0" />
      <p className="min-w-0 flex-1 wrap-anywhere">{children}</p>
    </div>
  );
}
