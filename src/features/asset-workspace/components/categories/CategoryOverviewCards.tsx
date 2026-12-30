import type { ReactNode } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import type { AssetCategoryDetail } from "../../domain/asset-category";
import { categoryAssetsHref, categoryDetailHref } from "../../domain/category-detail";
import { CategoryStatusBadge } from "./CategoryStatusBadge";
import { TH, TH_DETAIL } from "./category-th";

const box = "block rounded-control border border-border bg-background px-3.5 py-3";

function Field({ label, wide = false, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={`min-w-0 space-y-1.5 ${wide ? "@min-md/category-information:col-span-2" : ""}`}>
      <dt className="text-2xs text-muted-foreground">{label}</dt>
      <dd className="text-xs whitespace-pre-wrap wrap-anywhere">{children}</dd>
    </div>
  );
}

export function CategoryOverviewCards({ category }: { category: AssetCategoryDetail }) {
  return (
    <div className="grid items-stretch gap-3 @min-3xl/category-detail:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <Card
        role="region"
        aria-labelledby="category-information-title"
        className="@container/category-information min-w-0 p-5"
      >
        <h2
          id="category-information-title"
          className="text-sm font-semibold"
        >
          {TH_DETAIL.information}
        </h2>
        <dl className="mt-4 grid gap-x-6 gap-y-4 @min-md/category-information:grid-cols-2">
          <Field label={TH.name}>
            <span className="font-semibold">{category.name}</span>
          </Field>
          <Field label={TH.parent}>
            {category.parent ? (
              <Link
                href={categoryDetailHref(category.parent.id)}
                className="rounded-xs text-accent-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
              >
                {category.parent.name}
              </Link>
            ) : <span className="text-muted-foreground">{TH_DETAIL.noParent}</span>}
          </Field>
          <Field label={TH_DETAIL.serialNumberRule}>
            <Badge
              color={category.isSerialRequired ? "blue" : "zinc"}
              variant="pill"
              className="rounded-md px-2.5 py-1 text-xs"
            >
              {TH_DETAIL.serial(category.isSerialRequired)}
            </Badge>
          </Field>
          <Field label={TH.status}>
            <CategoryStatusBadge status={category.status} />
          </Field>
          <Field
            label={TH_DETAIL.description}
            wide
          >
            {category.description || "—"}
          </Field>
        </dl>
      </Card>
      <Card
        role="region"
        aria-labelledby="category-counts-title"
        className="min-w-0 space-y-3 p-5"
      >
        <h2
          id="category-counts-title"
          className="text-sm font-semibold"
        >
          {TH_DETAIL.counts}
        </h2>
        <div className={box}>
          <p className="text-2xs text-muted-foreground">{TH_DETAIL.childCategories}</p>
          <p className="mt-1 text-lg font-bold tabular-nums">{TH_DETAIL.childCount(category.childCount)}</p>
        </div>
        <Link
          href={categoryAssetsHref(category.id)}
          aria-label={TH.assetsOf(category.name, category.assetCount)}
          className={`${box} transition-colors hover:border-accent-foreground/40 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none`}
        >
          <span className="block text-2xs text-muted-foreground">{TH_DETAIL.assetsHere}</span>
          <span className="mt-1 flex flex-wrap items-center justify-between gap-x-3 text-accent-foreground">
            <span className="text-lg font-bold tabular-nums underline underline-offset-4">{TH_DETAIL.items(category.assetCount)}</span>
            <span className="text-xs">{TH_DETAIL.viewList}</span>
          </span>
        </Link>
      </Card>
    </div>
  );
}
