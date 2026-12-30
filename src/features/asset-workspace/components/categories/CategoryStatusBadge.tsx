import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import type { CategoryStatus } from "../../domain/asset-category";
import { CATEGORY_STATUS_TONE } from "../../domain/status-tone";
import { TH_CATEGORY_STATUS } from "./category-th";

export function CategoryStatusBadge({ status, className }: { status: CategoryStatus; className?: string }) {
  return (
    <Badge
      color={CATEGORY_STATUS_TONE[status]}
      variant="pill"
      className={cn("rounded-md px-2.5 py-1 text-xs whitespace-nowrap", className)}
    >
      {TH_CATEGORY_STATUS[status]}
    </Badge>
  );
}
