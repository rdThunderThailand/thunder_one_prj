import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/lovable/button";
import { ASSET_STATUSES, type AssetStatus } from "../../domain/asset-status";
import type { BlockedAsset } from "../../domain/assign-many";
import type { AssignTarget } from "../../domain/assignment-assign";
import type { AssetListRow } from "../../services/assets-list-types";
import type { ReferenceItem } from "../../services/registration-selector-contract";
import { AssetsStatusValue } from "../assets-list/AssetsRowDetails";
import { CategoryThumbnail } from "../CategoryThumbnail";
import { TH_STATUS } from "../overview/overview-th";
import { RegistrationReferenceSelect } from "../register-asset/RegistrationReferenceSelect";
import { RegistrationTreeField } from "../register-asset/RegistrationTreeField";
import { TARGET_TYPES, TH_ASSIGN, TH_PERSON_SELECT, TH_UNIT_FIELD } from "./assign-dialog-th";
import type { AssignDialogState } from "./use-assign-dialog";

/** The chosen assets, shown in both steps; the refused ones carry the status they have now. */
export function AssignDialogAssets({ assets, blocked }: { assets: AssetListRow[]; blocked: BlockedAsset[] }) {
  return (
    <section aria-label={TH_ASSIGN.selected(assets.length)} className="rounded-md bg-background px-3 py-2.5">
      <p className="text-xs leading-5 font-semibold">{TH_ASSIGN.selected(assets.length)}</p>
      {/* A long selection scrolls here, so the fields and the note stay in view. */}
      <ul
        tabIndex={assets.length > 4 ? 0 : undefined}
        aria-label={TH_ASSIGN.selected(assets.length)}
        className="mt-1.5 max-h-45 space-y-1.5 overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:outline-ring"
      >
        {assets.map((asset) => {
          const refused = blocked.find((item) => item.assetId === asset.id);
          return (
            <li key={asset.id} className="flex items-center gap-2.5">
              <CategoryThumbnail iconKey={asset.category_icon} className="size-7 rounded-sm!" iconClassName="size-4" />
              <div className="min-w-0 flex-1">
                <p title={asset.name} className="truncate text-xs leading-5 font-semibold">{asset.name}</p>
                <p className="mt-px truncate text-2xs leading-4.5 text-muted-foreground">{asset.asset_code}</p>
              </div>
              {refused && <BlockedStatus status={refused.lifecycleStatus} />}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Still Available, or gone: the status alone would not say why it was refused. */
function BlockedStatus({ status }: { status: string | null }) {
  if (status && status !== "Available" && ASSET_STATUSES.includes(status as AssetStatus)) {
    return <AssetsStatusValue value={status} text={TH_STATUS} />;
  }
  return <Badge color="zinc" variant="pill" className="h-5.5 whitespace-nowrap">{TH_ASSIGN.blocked.changed}</Badge>;
}

export function AssignDialogDetails({ flow }: { flow: AssignDialogState }) {
  return (
    <>
      <fieldset className="min-w-0">
        <legend className="text-xs leading-5 font-semibold">
          {TH_ASSIGN.assignTo}
          <span aria-hidden="true" className="ml-0.5 text-error">*</span>
        </legend>
        <div className="mt-1.5 flex flex-wrap gap-x-5 gap-y-2">
          {(Object.keys(TARGET_TYPES) as AssignTarget["type"][]).map((type) => (
            <label key={type} className="flex cursor-pointer items-center gap-2 text-sm max-sm:min-h-10">
              <input
                type="radio"
                name="assign-target-type"
                value={type}
                checked={flow.type === type}
                onChange={() => flow.chooseType(type)}
                className="size-4 shrink-0 cursor-pointer appearance-none rounded-full border border-primary bg-clip-content p-px checked:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              {TARGET_TYPES[type]}
            </label>
          ))}
        </div>
      </fieldset>
      <CustodianField flow={flow} />
    </>
  );
}

function CustodianField({ flow }: { flow: AssignDialogState }) {
  const { options, type, target } = flow;
  if (!options.result || options.pending) {
    return (
      <div role="status" aria-label={TH_ASSIGN.optionsLoading} className="space-y-1.5 motion-reduce:[&_*]:animate-none">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }
  if (!options.result.ok) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-2 rounded-md bg-error-muted px-3 py-2.5 text-xs leading-5 text-t1-red-700">
        <p className="min-w-0 flex-1">{TH_ASSIGN.optionsFailed}</p>
        <Button size="sm" variant="outline" onClick={options.reload}>{TH_ASSIGN.retry}</Button>
      </div>
    );
  }
  const field = {
    name: `assign-many-${type}`, label: TH_ASSIGN.custodian(type), value: target?.id ?? "", selectedLabel: target?.name ?? "",
    context: flow.context, rules: options.result.data.referenceSelectors, error: flow.targetError,
    onChange: (item: ReferenceItem) => flow.chooseTarget({
      type, id: item.id, name: item.name?.trim() || TH_ASSIGN.unnamedCustodian, secondary: null,
    }),
  };
  return type === "person"
    ? <RegistrationReferenceSelect key={type} {...field} kind="persons" text={TH_PERSON_SELECT} />
    : <RegistrationTreeField key={type} {...field} kind="orgUnits" keptTrees={flow.keptTrees} text={TH_UNIT_FIELD} />;
}
