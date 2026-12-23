import type { ComponentType } from "react";

/** 24px icon tile at the start of a list row; `className` sets its colours. */
export function IconChip({ icon: Icon, className }: { icon: ComponentType<{ className?: string }>; className: string }) {
  return (
    <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${className}`}>
      <Icon className="h-3 w-3" />
    </span>
  );
}
