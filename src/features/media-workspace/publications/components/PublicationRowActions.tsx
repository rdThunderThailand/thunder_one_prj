"use client";

import { Fragment } from "react";
import Link from "next/link";
import {
  ScheduleIcon as CalendarCog,
  EyeIcon as Eye,
  EditIcon as FilePenLine,
  type Icon,
  MoreIcon,
} from "@/components/ui/icons";
import { Button, buttonVariants } from "@/components/ui/Button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/lovable/dropdown-menu";
import type { AppLocale } from "@/lib/app-locale";
import { cn } from "@/lib/utils";
import { trFor } from "../delivery-copy";
import { detailCopy } from "../detail-copy";
import { menuActionsFor, rowActionsFor, type RowAction } from "../publication-list-display";
import type { PublicationListItem } from "../types";

/** The same words as the buttons on Detail. */
const labelsFor = (locale: AppLocale): Record<RowAction, string> => {
  const tr = trFor(locale);
  const { edit, duplicate, end, delete: remove } = detailCopy(locale);
  return {
    edit: tr("แก้ไข Draft", "Edit Draft"),
    open: edit,
    view: tr("ดูรายละเอียด", "View details"),
    duplicate,
    delete: remove,
    end,
  };
};

const DESTRUCTIVE: RowAction[] = ["delete", "end"];

/** QA 2026-10-08 #8: the primary action is an icon, one per kind of edit, named by tooltip + aria-label. */
const PRIMARY_ICONS: Partial<Record<RowAction, Icon>> = {
  edit: FilePenLine,
  open: CalendarCog,
  view: Eye,
};

// Open lands on the Edit page, View on Detail. Draft Edit resumes the wizard, where a Draft's content,
// targets and schedule are still set and where it is published.
function hrefFor(action: RowAction, id: string): string | null {
  switch (action) {
    case "edit":
      return `/media-workspace/program/create?id=${id}`;
    case "open":
      return `/media-workspace/program/${id}/edit`;
    case "view":
      return `/media-workspace/program/${id}`;
    default:
      return null;
  }
}

export function PublicationRowActions({
  item,
  locale,
  busy,
  onAction,
}: {
  item: PublicationListItem;
  locale: AppLocale;
  busy: boolean;
  /** Only the actions that need a request or a confirm: duplicate, delete, end. */
  onAction: (action: "duplicate" | "delete" | "end", item: PublicationListItem) => void;
}) {
  const [primary] = rowActionsFor(item.display_status);
  const primaryHref = hrefFor(primary, item.id);
  const PrimaryIcon = PRIMARY_ICONS[primary];
  const labels = labelsFor(locale);

  return (
    <div className="flex items-center justify-end gap-1">
      {primaryHref && PrimaryIcon && (
        <Link
          href={primaryHref}
          title={labels[primary]}
          aria-label={`${labels[primary]}: ${item.name}`}
          className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "h-8 w-8 text-muted-foreground hover:text-primary")}
        >
          <PrimaryIcon className="h-4 w-4" />
        </Link>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            disabled={busy}
            aria-label={`${trFor(locale)("ตัวเลือกอื่น", "More actions")}: ${item.name}`}
          >
            <MoreIcon className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {menuActionsFor(item.display_status).map((action) => {
            const href = hrefFor(action, item.id);
            const isDestructive = DESTRUCTIVE.includes(action);
            const menuItem = href ? (
              <DropdownMenuItem
                key={action}
                asChild
              >
                <Link href={href}>{labels[action]}</Link>
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem
                key={action}
                className={isDestructive ? "text-error focus:text-error" : undefined}
                onSelect={() => onAction(action as "duplicate" | "delete" | "end", item)}
              >
                {labels[action]}
              </DropdownMenuItem>
            );
            return isDestructive ? (
              <Fragment key={action}>
                <DropdownMenuSeparator />
                {menuItem}
              </Fragment>
            ) : (
              menuItem
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
