import { Button } from "@/components/ui/lovable/button";
import { ChevronDownIcon, ChevronUpIcon } from "@/components/ui/icons";
import { TH } from "./category-th";

/** A column heading that sorts. Its arrow shows on hover, on keyboard focus and while the column is sorted. */
export function CategorySortButton({ label, sorted, right = false, onSort }: {
  label: string;
  /** `null`: the table is sorted by another column. */
  sorted: "asc" | "desc" | null;
  right?: boolean;
  onSort: () => void;
}) {
  const SortIcon = sorted === "asc" ? ChevronUpIcon : ChevronDownIcon;
  return (
    <Button
      variant="ghost"
      size="sm"
      className="group/sort relative h-8 max-w-full px-0 text-xs font-semibold text-muted-foreground"
      aria-label={TH.sortBy(label, sorted !== "asc")}
      onClick={onSort}
    >
      <span className={`whitespace-normal ${right ? "text-right" : "text-left"}`}>{label}</span>
      {/* Outside the text, so a hidden arrow leaves no gap and the heading lines up with its column. */}
      {sorted ? (
        <SortIcon
          aria-hidden="true"
          className="absolute left-full ml-1 size-3 text-accent-foreground"
        />
      ) : (
        <span
          aria-hidden="true"
          className="absolute left-full ml-1 flex flex-col -space-y-1 opacity-0 group-hover/sort:opacity-100 group-focus-visible/sort:opacity-100"
        >
          <ChevronUpIcon className="size-2.5" />
          <ChevronDownIcon className="size-2.5" />
        </span>
      )}
    </Button>
  );
}
