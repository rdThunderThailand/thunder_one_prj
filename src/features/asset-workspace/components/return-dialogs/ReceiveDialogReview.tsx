import type { ReactNode } from "react";
import { InfoIcon } from "@/components/ui/icons";
import type { AssetCondition } from "../../domain/asset-condition";
import { needsEvidence } from "../../domain/asset-return-request";
import type { AssetStatus } from "../../domain/asset-status";
import { statusAfterReturn } from "../../domain/custody";
import { AssetsStatusValue } from "../assets-list/AssetsRowDetails";
import { TH_CONDITION } from "../assets-list/assets-th";
import { TH_STATUS } from "../overview/overview-th";
import { ReturnAssetName, ReturnAssetsBox, ReturnError } from "./ReturnDialogFrame";
import { holders, items, TH_RETURN } from "./return-dialogs-th";
import type { ReceiveDialogState } from "./use-receive-dialog";

const text = TH_RETURN.receive;
const after = (condition: AssetCondition | null) => (condition ? statusAfterReturn(condition) : null);

export function ReceiveDialogReview({ flow }: { flow: ReceiveDialogState }) {
  const { received, error } = flow;
  const names = holders(received);
  const damaged = received.filter((item) => needsEvidence(item.condition));
  const sent = received.reduce((sum, item) => sum + (item.return_request?.photoCount ?? 0), 0);
  const taken = damaged.reduce((sum, item) => sum + item.photoFileIds.length, 0);
  const statuses = (["Available", "In Maintenance"] satisfies AssetStatus[])
    .map((status) => ({ status, count: received.filter((item) => after(item.condition) === status).length }))
    .filter(({ count }) => count > 0);
  return (
    <>
      <ReturnAssetsBox count={received.length}>
        {received.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <ReturnAssetName asset={item} />
            <p className="flex flex-wrap items-center gap-1.5 text-2xs leading-4.5">
              {item.condition && <span>{TH_CONDITION[item.condition]} ·</span>}
              <AssetsStatusValue value="Assigned" text={TH_STATUS} />
              <span>→</span>
              <AssetsStatusValue value={after(item.condition) ?? ""} text={TH_STATUS} />
            </p>
          </li>
        ))}
      </ReturnAssetsBox>
      <section className="space-y-2 px-3.5 py-3 text-xs leading-5">
        <h3 className="font-semibold">{text.summary.title}</h3>
        <dl className="space-y-2">
          <SummaryRow label={text.summary.assets}>{text.summary.assetsValue(received.length)}</SummaryRow>
          <SummaryRow label={text.summary.holder}>{text.summary.holderValue(names)}</SummaryRow>
          <SummaryRow label={text.summary.status}>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {statuses.map(({ status, count }) => (
                <span key={status} className="flex items-center gap-1.5">
                  <AssetsStatusValue value={status} text={TH_STATUS} />
                  {items(count)}
                </span>
              ))}
            </span>
          </SummaryRow>
          <SummaryRow label={text.summary.photos}>{text.summary.photosValue(sent, taken)}</SummaryRow>
          {damaged.length > 0 && (
            <SummaryRow label={text.summary.note}>
              {damaged.map((item) => <span key={item.id} className="block">{item.asset_code} · {item.note.trim()}</span>)}
            </SummaryRow>
          )}
        </dl>
      </section>
      {error ? <ReturnError>{error.text}</ReturnError> : (
        <div className="flex gap-2 rounded-md bg-accent px-3 py-2.5 text-xs leading-5">
          <InfoIcon aria-hidden="true" className="size-4 shrink-0" />
          <p className="min-w-0 flex-1 wrap-anywhere">{text.outcome(names)}</p>
        </div>
      )}
    </>
  );
}

function SummaryRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[6rem_1fr] gap-3 sm:grid-cols-[10.625rem_1fr]">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 wrap-anywhere">{children}</dd>
    </div>
  );
}
