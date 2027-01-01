import type { ComponentType } from "react";
import { cn } from "@/lib/utils";

/** Icon tile at the start of a list row, 24px unless `className` resizes it; `className` also sets its colours. */
export function IconChip({ icon: Icon, className }: { icon: ComponentType<{ className?: string }>; className: string }) {
  return (
    <span className={cn("mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md", className)}>
      <Icon className="h-4 w-4" />
    </span>
  );
}
