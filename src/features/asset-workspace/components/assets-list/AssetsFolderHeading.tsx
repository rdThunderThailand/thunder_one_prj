import Link from "next/link";
import { ChevronLeftIcon } from "@/components/ui/icons";
import { TH } from "./assets-th";

/** The line above the results while a folder is open. `total` is unknown until the folder's list has loaded. */
export function AssetsFolderHeading({ name, total, historyHref, onBack }: {
  name: string;
  total: number | null;
  /** The assignment history of the open custodian; other folders have none. */
  historyHref?: string;
  onBack: () => void;
}) {
  return (
    <div
      data-assets-controls
      className="hidden min-w-0 shrink-0 items-center gap-2 pb-3 text-xs leading-5 lg:flex"
    >
      <button
        type="button"
        onClick={onBack}
        className="flex shrink-0 items-center gap-1 rounded-xs font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <ChevronLeftIcon aria-hidden="true" className="size-3 text-foreground" />
        {TH.allAssets}
      </button>
      <span aria-hidden="true" className="text-muted-foreground">/</span>
      <h2 title={name} className="min-w-0 truncate text-sm font-semibold text-foreground">{name}</h2>
      <span role="status" className="shrink-0 text-muted-foreground">{total === null ? "" : TH.items(total)}</span>
      {historyHref && (
        <Link
          href={historyHref}
          className="shrink-0 rounded-xs font-medium text-accent-foreground underline underline-offset-2 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {TH.assignmentHistory}
        </Link>
      )}
    </div>
  );
}
