import type { ReactNode } from "react";
import { ASSET_CONDITIONS, type AssetCondition } from "../../domain/asset-condition";
import { TH_CONDITION } from "../assets-list/assets-th";

export function ConditionRadios({ name, legend, value, disabled = false, onChange }: {
  name: string; legend: ReactNode; value: AssetCondition | null; disabled?: boolean; onChange: (value: AssetCondition) => void;
}) {
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="text-xs leading-5 font-semibold">{legend}</legend>
      <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1.5">
        {ASSET_CONDITIONS.map((condition) => (
          <label key={condition} className="flex cursor-pointer items-center gap-2 text-sm leading-5 max-sm:min-h-10">
            <input
              type="radio"
              name={name}
              value={condition}
              checked={value === condition}
              onChange={() => onChange(condition)}
              className="size-4 shrink-0 cursor-pointer appearance-none rounded-full border border-primary bg-clip-content p-px checked:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:opacity-50"
            />
            {TH_CONDITION[condition]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
