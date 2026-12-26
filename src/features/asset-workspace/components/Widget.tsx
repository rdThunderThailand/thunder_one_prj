import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { ChevronRightIcon } from "@/components/ui/icons";

/** Overview v4 sizes: `chart` (12px inset) and `list` (8px inset) share the 11px title; without `density` the card is as in Reports. */
const DENSITY = {
  default: { card: "p-4", header: "mb-3", title: "text-sm", link: "text-xs", icon: "h-4 w-4", Chevron: ChevronRightIcon },
  chart: { card: "px-3.5 py-3", header: "mb-2.5 min-h-5", title: "text-ui leading-5", link: "text-2xs leading-4.5", icon: "h-3 w-3", Chevron: ChevronRight },
  list: { card: "p-2", header: "mb-1.5 min-h-5", title: "text-ui leading-5", link: "text-2xs leading-4.5", icon: "h-3 w-3", Chevron: ChevronRight },
};

/** Card with a title and, on the right, a "view all" link or a control of its own (`action`). */
export function Widget({
  title,
  viewAll,
  viewAllLabel = "View all",
  action,
  density = "default",
  children,
}: {
  title: string;
  viewAll?: string;
  viewAllLabel?: string;
  action?: ReactNode;
  density?: keyof typeof DENSITY;
  children: ReactNode;
}) {
  const size = DENSITY[density];
  return (
    <Card className={`flex flex-col ${size.card}`}>
      <div className={`${size.header} flex justify-between gap-2 ${action ? "items-center" : "items-baseline"}`}>
        <h2 className={`${size.title} font-bold text-foreground`}>{title}</h2>
        {action}
        {viewAll && (
          <Link
            href={viewAll}
            className={`inline-flex items-center gap-1 font-semibold text-primary hover:underline ${size.link}`}
          >
            {viewAllLabel}
            <size.Chevron className={size.icon} />
          </Link>
        )}
      </div>
      {children}
    </Card>
  );
}
