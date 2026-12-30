import { Card } from "@/components/ui/Card";
import type { CategoryCreateFlow } from "../../hooks/use-category-create";

/** Required comes first on Edit, as in the design. */
export function CategoryRules({ flow, stacked = false }: {
  flow: Pick<CategoryCreateFlow, "draft" | "fields" | "locked" | "patch">;
  stacked?: boolean;
}) {
  const options = [
    { value: true, label: "Required", hint: "Assets must have a serial number when registered." },
    { value: false, label: "Optional", hint: "Assets may be registered without a serial number." },
  ];
  return (
    <Card role="region" aria-labelledby="category-rules-title"
      className="space-y-3 p-4 focus-within:border-foreground/20 focus-within:shadow-float motion-reduce:transition-none">
      <h2 id="category-rules-title" className="text-sm font-semibold text-foreground">Category Rules</h2>
      <fieldset disabled={flow.locked} aria-describedby={flow.fields.isSerialRequired ? "category-serial-error" : undefined}>
        <legend className="mb-3 text-xs font-medium text-foreground">Serial Number</legend>
        <div className={`grid gap-3 ${stacked ? "" : "@min-2xl/category-form:grid-cols-2"}`}>
          {options.map((option) => (
            <label
              key={option.label}
              className={`flex cursor-pointer items-start gap-3 rounded-control border p-3 transition-colors motion-reduce:transition-none ${flow.draft.isSerialRequired === option.value ? "border-primary bg-accent" : "border-border hover:bg-muted"} ${flow.locked ? "cursor-default opacity-60" : ""}`}
            >
              <input
                id={`category-serial-${option.label.toLowerCase()}`}
                type="radio"
                name="category-serial"
                checked={flow.draft.isSerialRequired === option.value}
                className="mt-0.5 size-4 shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-ring"
                onChange={() => flow.patch({ isSerialRequired: option.value })}
              />
              <span className="min-w-0 space-y-1">
                <span className="block text-xs font-semibold text-foreground">{option.label}</span>
                <span className="block text-xs text-muted-foreground">{option.hint}</span>
              </span>
            </label>
          ))}
        </div>
        {flow.fields.isSerialRequired && (
          <p id="category-serial-error" role="alert" className="mt-2 text-xs text-error">{flow.fields.isSerialRequired}</p>
        )}
      </fieldset>
    </Card>
  );
}
