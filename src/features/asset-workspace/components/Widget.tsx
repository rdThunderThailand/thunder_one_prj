import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { ChevronRightIcon } from "@/components/ui/icons";

/** Card with a title and, on the right, a "view all" link or a control of its own (`action`). */
export function Widget({
  title,
  viewAll,
  viewAllLabel = "View all",
  action,
  children,
}: {
  title: string;
  viewAll?: string;
  viewAllLabel?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card className="flex flex-col p-4">
      <div className={`mb-3 flex justify-between gap-2 ${action ? "items-center" : "items-baseline"}`}>
        <h2 className="text-sm font-bold text-foreground">{title}</h2>
        {action}
        {viewAll && (
          <Link
            href={viewAll}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            {viewAllLabel}
            <ChevronRightIcon className="h-3 w-3" />
          </Link>
        )}
      </div>
      {children}
    </Card>
  );
}
