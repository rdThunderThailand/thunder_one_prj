import { Skeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/lovable/button";
import type { AssignTarget } from "../../domain/assignment-assign";
import type { ReferenceItem } from "../../services/registration-selector-contract";
import { TARGET_TYPES, TH_PERSON_SELECT, TH_UNIT_FIELD } from "../assign-dialog/assign-dialog-th";
import { RegistrationReferenceSelect } from "../register-asset/RegistrationReferenceSelect";
import { RegistrationTreeField } from "../register-asset/RegistrationTreeField";
import { CurrentHolder } from "../return-dialogs/ReturnDialogFrame";
import { holders } from "../return-dialogs/return-dialogs-th";
import { TransferLocationField } from "./TransferLocationField";
import { TransferReason } from "./TransferParts";
import { TH_TRANSFER, UNNAMED_HOLDER } from "./transfer-dialogs-th";
import type { TransferDialogState } from "./use-transfer-dialog";

const text = TH_TRANSFER.details;

export function TransferDialogDetails({ flow }: { flow: TransferDialogState }) {
  return (
    <>
      <CurrentHolder names={holders(flow.assets)} />
      <fieldset className="min-w-0">
        <legend className="text-xs leading-5 font-semibold">
          {text.target}
          <span aria-hidden="true" className="ml-0.5 text-error">*</span>
        </legend>
        <div className="mt-1.5 flex flex-wrap gap-x-5 gap-y-2">
          {(Object.keys(TARGET_TYPES) as AssignTarget["type"][]).map((type) => (
            <label key={type} className="flex cursor-pointer items-center gap-2 text-sm max-sm:min-h-10">
              <input
                type="radio"
                name="transfer-target-type"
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
      <NewHolderField flow={flow} />
      <TransferLocationField context={flow.context} value={flow.location} onChange={flow.chooseLocation} keptTrees={flow.keptTrees} />
      <TransferReason id="transfer-reason" label={text.reason} value={flow.reason} disabled={false} onChange={flow.setReason} />
    </>
  );
}

function NewHolderField({ flow }: { flow: TransferDialogState }) {
  const { options, type, target } = flow;
  if (!options.result || options.pending) {
    return (
      <div role="status" aria-label={text.optionsLoading} className="space-y-1.5 motion-reduce:[&_*]:animate-none">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }
  if (!options.result.ok) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-2 rounded-md bg-error-muted px-3 py-2.5 text-xs leading-5 text-t1-red-700">
        <p className="min-w-0 flex-1">{text.optionsFailed}</p>
        <Button size="sm" variant="outline" onClick={options.reload}>{TH_TRANSFER.retry}</Button>
      </div>
    );
  }
  const field = {
    name: `transfer-many-${type}`, label: text.holder(TARGET_TYPES[type]), value: target?.id ?? "", selectedLabel: target?.name ?? "",
    context: flow.context, rules: options.result.data.referenceSelectors, error: flow.targetError,
    onChange: (item: ReferenceItem) => flow.chooseTarget({ type, id: item.id, name: item.name?.trim() || UNNAMED_HOLDER, secondary: null }),
  };
  return type === "person"
    ? <RegistrationReferenceSelect key={type} {...field} kind="persons" text={TH_PERSON_SELECT} />
    : <RegistrationTreeField key={type} {...field} kind="orgUnits" keptTrees={flow.keptTrees} text={TH_UNIT_FIELD} />;
}
