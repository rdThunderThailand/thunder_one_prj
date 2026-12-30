import type { Ref, RefObject } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/lovable/button";
import type { AssetCategoryDetail, CategoryStatus } from "../../domain/asset-category";
import { categoryDetailHref } from "../../domain/category-detail";
import { CategoryIcon } from "./CategoryIcon";
import { CategoryStatusActions } from "./CategoryStatusActions";
import { CategoryStatusBadge } from "./CategoryStatusBadge";
import { TH, TH_DETAIL } from "./category-th";

export function CategoryDetailHeader({ category, busy, sending, editButton, feedback, onEdit, onStatus }: {
  category: AssetCategoryDetail;
  busy: boolean;
  sending: boolean;
  editButton: Ref<HTMLButtonElement>;
  feedback: RefObject<HTMLElement | null>;
  onEdit: () => void;
  onStatus: (status: CategoryStatus) => Promise<boolean>;
}) {
  return (
    <Card className="flex flex-wrap items-center gap-3 px-5 py-3">
      <span
        aria-hidden="true"
        className="grid size-11 shrink-0 place-items-center rounded-control bg-accent text-foreground"
      >
        <CategoryIcon
          iconKey={category.iconKey}
          child={category.parentId !== null}
          className="size-5"
        />
      </span>
      <div className="min-w-0 flex-1 basis-60">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="min-w-0 text-base font-bold wrap-anywhere">{category.name}</h1>
          <CategoryStatusBadge status={category.status} />
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
          <span className="wrap-anywhere">
            {`${TH.parent}: `}
            {category.parent ? (
              <Link
                href={categoryDetailHref(category.parent.id)}
                className="rounded-xs text-accent-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
              >
                {category.parent.name}
              </Link>
            ) : TH_DETAIL.topLevel}
          </span>
          <span aria-hidden="true">·</span>
          <span>{`${TH_DETAIL.serialRule}: ${TH_DETAIL.serial(category.isSerialRequired)}`}</span>
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Button
          ref={editButton}
          type="button"
          variant="primary"
          className="h-10 px-4 text-xs"
          aria-haspopup="dialog"
          disabled={sending}
          onClick={onEdit}
        >
          {TH_DETAIL.edit}
        </Button>
        <CategoryStatusActions
          category={category}
          busy={busy}
          sending={sending}
          feedback={feedback}
          onChange={onStatus}
        />
      </div>
    </Card>
  );
}
