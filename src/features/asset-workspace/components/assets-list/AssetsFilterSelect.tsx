import { useId } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/lovable/select";

/** Text of the filters. Reports uses the English default; the Assets page passes Thai. */
export const FILTERS_EN = {
  section: "Asset filters",
  searchLabel: "Search assets by name, Asset Tag or serial number",
  searchPlaceholder: "Search name, Asset Tag, serial number…",
  category: "Category",
  allCategories: "All Categories",
  location: "Location",
  allLocations: "All Locations",
  status: "Status",
  allStatuses: "All Statuses",
  custodian: "Assignee",
  allCustodians: "All Assignees",
  condition: "Condition",
  allConditions: "All Conditions",
  returning: "Return",
  allReturning: "All",
  waiting: "Waiting for receipt",
  waitingHolder: "Waiting for the holder",
  more: "More Filters",
  clear: "Clear Filters",
  current: "Current selection",
  unnamed: (id: string) => `Unnamed (${id})`,
  withChildren: (name: string) => `${name} and child categories`,
  person: "Person",
  orgUnit: "Organizational Unit",
  /** Status and condition names; a value without one shows as Core sends it. */
  values: {} as Record<string, string>,
};
export type AssetsFiltersText = typeof FILTERS_EN;

interface FilterSelectProps {
  label: string;
  allLabel: string;
  currentLabel: string;
  value: string;
  options: { value: string; label: string }[];
  pending: boolean;
  onChange: (value: string | undefined) => void;
  /** Width class of the one-line control in the filter bar; without it the label shows above the value. */
  bar?: string;
}

export function AssetsFilterSelect({ label, allLabel, currentLabel, value, options, pending, onChange, bar }: FilterSelectProps) {
  const labelId = useId();
  const allValue = "__all__";
  return (
    <div className={bar ? `shrink-0 ${bar}` : "flex h-10 min-w-0 flex-col justify-center rounded-control border border-input bg-card px-3 focus-within:ring-2 focus-within:ring-ring"}>
      <span id={labelId} className={bar ? "sr-only" : "text-2xs text-muted-foreground"}>{label}</span>
      <Select value={value || allValue} disabled={pending} onValueChange={(next) => onChange(next === allValue ? undefined : next)}>
        <SelectTrigger
          aria-labelledby={labelId}
          className={bar
            ? "gap-1 border-border shadow-none [&>span]:min-w-0 [&>span]:truncate"
            : "h-5 min-w-0 border-0 px-0 py-0 text-xs shadow-none focus:ring-0 [&>span]:min-w-0 [&>span]:truncate"}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={allValue}>{allLabel}</SelectItem>
          {value && !options.some((option) => option.value === value) && <SelectItem value={value}>{currentLabel}</SelectItem>}
          {options.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}
