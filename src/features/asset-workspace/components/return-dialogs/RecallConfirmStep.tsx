import { ConditionRadios } from "./ConditionRadios";
import { CurrentHolder, ReturnAssetName, ReturnAssetsBox } from "./ReturnDialogFrame";
import { ReturnPhotos } from "./ReturnPhotos";
import { holders, TH_RETURN } from "./return-dialogs-th";
import type { RecallAnswer } from "./use-recall-answer";

const label = TH_RETURN.request.condition;

export function RecallConfirmStep({ flow }: { flow: RecallAnswer }) {
  const { assets, conditions, photos, sending } = flow;
  return (
    <>
      <ReturnAssetsBox count={assets.length}>
        {assets.map((asset) => (
          <li key={asset.id}>
            <ReturnAssetName asset={asset} />
            <div className="mt-1.5 space-y-2 pl-9.5">
              <ConditionRadios
                name={`recall-condition-${asset.id}`}
                legend={label}
                value={conditions[asset.id] ?? null}
                disabled={sending}
                onChange={(condition) => flow.setCondition(asset.id, condition)}
              />
              <ReturnPhotos assetId={asset.id} label={label} photos={photos} disabled={sending} />
            </div>
          </li>
        ))}
      </ReturnAssetsBox>
      <CurrentHolder names={holders(assets)} />
    </>
  );
}
