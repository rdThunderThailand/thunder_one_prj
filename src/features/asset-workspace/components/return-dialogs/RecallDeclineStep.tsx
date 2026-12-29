import { Textarea } from "@/components/ui/lovable/textarea";
import { RETURN_NOTE_MAX } from "../../domain/asset-return-request";
import { CurrentHolder, ReturnAssetName, ReturnAssetsBox } from "./ReturnDialogFrame";
import { TH_RECALL } from "./recall-dialogs-th";
import { holders } from "./return-dialogs-th";
import type { RecallAnswer } from "./use-recall-answer";

export function RecallDeclineStep({ flow }: { flow: RecallAnswer }) {
  const { assets, reason, sending } = flow;
  return (
    <>
      <ReturnAssetsBox count={assets.length}>
        {assets.map((asset) => (
          <li key={asset.id}>
            <ReturnAssetName asset={asset} />
          </li>
        ))}
      </ReturnAssetsBox>
      <CurrentHolder names={holders(assets)} />
      <div className="space-y-1.5">
        <label htmlFor="recall-decline-reason" className="text-xs leading-5 font-semibold">
          {TH_RECALL.decline.reason} <span aria-hidden="true" className="text-error">*</span>
        </label>
        <Textarea
          id="recall-decline-reason"
          value={reason}
          maxLength={RETURN_NOTE_MAX}
          rows={3}
          disabled={sending}
          aria-required
          aria-describedby="recall-decline-count"
          className="resize-none text-xs md:text-xs"
          onChange={(event) => flow.setReason(event.target.value)}
        />
        <p id="recall-decline-count" className="text-right text-2xs leading-4.5 text-muted-foreground">{reason.length}/{RETURN_NOTE_MAX}</p>
      </div>
    </>
  );
}
