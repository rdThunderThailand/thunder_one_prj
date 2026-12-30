import { AssetsStatusValue } from "../assets-list/AssetsRowDetails";
import { TARGET_TYPES } from "../assign-dialog/assign-dialog-th";
import { TH_STATUS } from "../overview/overview-th";
import { holderNames } from "../return-dialogs/recall-dialogs-th";
import { holders } from "../return-dialogs/return-dialogs-th";
import { TransferNote, TransferSummary } from "./TransferParts";
import { locationLine, TH_TRANSFER } from "./transfer-dialogs-th";
import type { TransferDialogState } from "./use-transfer-dialog";

const { label, review } = TH_TRANSFER;

export function TransferDialogReview({ flow }: { flow: TransferDialogState }) {
  const { assets, target, location, outcome } = flow;
  if (!target) return null;
  return (
    <>
      <TransferSummary
        title={review.summary}
        rows={[
          { label: label.assets, value: label.assetsValue(assets.length) },
          { label: label.holder, value: `${holders(assets)} → ${target.name} (${TARGET_TYPES[target.type]})` },
          {
            label: label.status,
            value: (
              <span className="flex flex-wrap items-center gap-2">
                <AssetsStatusValue value="Assigned" text={TH_STATUS} />
                <span className="text-muted-foreground">{TH_TRANSFER.unchanged}</span>
              </span>
            ),
          },
          { label: label.location, value: locationLine(assets.map((asset) => asset.location_name), location?.name ?? null) },
          { label: label.reason, value: flow.reason.trim() || "—" },
        ]}
      />
      {!outcome && <TransferNote>{review.note(holderNames(assets), target.name)}</TransferNote>}
    </>
  );
}
