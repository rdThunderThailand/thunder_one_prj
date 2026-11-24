import { Badge } from "@/components/ui/Badge";
import type { LifecycleStatus } from "../types";

const VARIANT = {
  DRAFT: "neutral",
  "IN REVIEW": "warning",
  APPROVED: "info",
  PUBLISHED: "success",
  ARCHIVED: "outline",
} as const satisfies Record<LifecycleStatus, "neutral" | "warning" | "info" | "success" | "outline">;

/** One lifecycle state, same colours everywhere in the Help preview. Only PUBLISHED is ever shown to readers. */
export function HelpStatusBadge({ status }: { status: LifecycleStatus }) {
  return <Badge variant={VARIANT[status]}>{status}</Badge>;
}
