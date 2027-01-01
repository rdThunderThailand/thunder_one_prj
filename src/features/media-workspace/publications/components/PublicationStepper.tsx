import { CheckIcon } from "@/components/ui/icons";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../delivery-copy";
import { wizardSteps } from "../mock-data";
import { getStepState, isStepSelectable } from "../stepper-state";

export function PublicationStepper({
  currentStep,
  furthestStep,
  onStepSelect,
}: {
  currentStep: number;
  furthestStep: number;
  onStepSelect: (step: number) => void;
}) {
  const tr = trFor(useAppLocale());
  return (
    <div className="flex items-start">
      {wizardSteps.map((item, index) => {
        const state = getStepState({ step: item.step, currentStep, furthestStep });
        const selectable = isStepSelectable(state);
        const circle = (
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${
              state === "active"
                ? "bg-primary text-primary-foreground"
                : state === "complete"
                  ? "bg-success-muted text-success"
                  : state === "reachable"
                    ? "bg-accent text-primary"
                    : "bg-muted text-muted-foreground"
            }`}
          >
            {state === "complete" ? <CheckIcon className="h-3.5 w-3.5" /> : item.step}
          </div>
        );
        const label = (
          <span
            className={`whitespace-nowrap text-xs font-medium ${
              state === "active" ? "text-foreground" : "text-muted-foreground"
            }`}
          >
            {tr(item.label, item.labelEn)}
          </span>
        );
        return (
          <div key={item.step} className="flex flex-1 items-center last:flex-none">
            {selectable ? (
              <button
                type="button"
                onClick={() => onStepSelect(item.step)}
                className="flex flex-col items-center gap-1.5 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
              >
                {circle}
                {label}
              </button>
            ) : (
              <div className="flex flex-col items-center gap-1.5">
                {circle}
                {label}
              </div>
            )}
            {index < wizardSteps.length - 1 && (
              <div className="mx-1 mb-4 sm:mx-3 h-px flex-1 bg-muted" />
            )}
          </div>
        );
      })}
    </div>
  );
}
