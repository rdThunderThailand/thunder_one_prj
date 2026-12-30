import { useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import type { CategoryChild } from "../../domain/asset-category";
import { categoryAssetsHref, categoryChildrenView, categoryDetailHref, type ChildSort } from "../../domain/category-detail";
import { CategoriesPagination } from "./CategoriesPagination";
import { CategoryIcon } from "./CategoryIcon";
import { CategorySortButton } from "./CategorySortButton";
import { CategoryStatusBadge } from "./CategoryStatusBadge";
import { TH, TH_DETAIL } from "./category-th";

const PAGE_SIZE = 10;
const link = "rounded-xs underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring";
const head = "h-10 border-y border-border py-1 font-semibold";
const cell = "border-b border-border py-1.5";
const wide = "hidden @min-2xl/categories-results:table-cell";

export function CategoryChildrenSection({ categories }: { categories: CategoryChild[] }) {
  const [query, setQuery] = useState({ page: 1, pageSize: PAGE_SIZE, sort: "default" as ChildSort, direction: "asc" as "asc" | "desc" });
  const view = categoryChildrenView(categories, query);

  function heading(key: Exclude<ChildSort, "default">, label: string, className: string, right = false) {
    const sorted = query.sort === key ? query.direction : null;
    return (
      <th
        scope="col"
        className={`${head} ${className}`}
        aria-sort={sorted ? sorted === "asc" ? "ascending" : "descending" : "none"}
      >
        <CategorySortButton
          label={label}
          sorted={sorted}
          right={right}
          onSort={() => setQuery((previous) => ({ ...previous, page: 1, sort: key, direction: sorted === "asc" ? "desc" : "asc" }))}
        />
      </th>
    );
  }

  return (
    <Card
      role="region"
      aria-labelledby="category-children-title"
      className="@container/categories-results min-w-0 overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-5 py-3">
        <h2
          id="category-children-title"
          className="text-sm font-semibold"
        >
          {TH_DETAIL.children(categories.length)}
        </h2>
        {categories.length > 0 && <p className="text-2xs text-muted-foreground">{TH_DETAIL.childrenHint}</p>}
      </div>
      {categories.length === 0 ? (
        <p className="border-t border-border px-5 py-8 text-center text-xs text-muted-foreground">{TH_DETAIL.noChildren}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-80 table-fixed border-separate border-spacing-0 text-left text-xs leading-relaxed">
            <caption className="sr-only">{TH_DETAIL.childrenCaption}</caption>
            <thead className="bg-background text-muted-foreground">
              <tr>
                {heading("name", TH_DETAIL.childName, "pr-3 pl-5")}
                <th
                  scope="col"
                  className={`${head} ${wide} w-[22%] px-3`}
                >
                  {TH_DETAIL.serialRule}
                </th>
                {heading("assets", TH.assets, "w-26 px-3 text-right @min-2xl/categories-results:w-[14%]", true)}
                {heading("status", TH.status, "w-26 px-3 @min-2xl/categories-results:w-[16%] @min-2xl/categories-results:pl-8")}
              </tr>
            </thead>
            <tbody className="[&>tr:last-child>td]:border-b-0">
              {view.rows.map((child) => (
                <tr
                  key={child.id}
                  className="h-12 transition-colors hover:bg-muted/60 focus-within:bg-muted/60 motion-reduce:transition-none"
                >
                  <td className={`${cell} pr-3 pl-5`}>
                    <div className="flex min-w-0 items-center gap-2">
                      <CategoryIcon
                        iconKey={child.iconKey}
                        child
                        className="size-4 shrink-0"
                      />
                      <div className="min-w-0">
                        <Link
                          href={categoryDetailHref(child.id)}
                          className={`${link} py-1 font-semibold wrap-anywhere ${child.status === "Inactive" ? "text-t1-gray-500" : "text-accent-foreground"}`}
                        >
                          {child.name}
                        </Link>
                        <p className="text-2xs text-muted-foreground @min-2xl/categories-results:hidden">
                          {`${TH_DETAIL.serialRule}: ${TH_DETAIL.serial(child.isSerialRequired)}`}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className={`${cell} ${wide} px-3 text-muted-foreground`}>{TH_DETAIL.serial(child.isSerialRequired)}</td>
                  <td className={`${cell} px-3 text-right tabular-nums`}>
                    {child.assetCount > 0 ? (
                      <Link
                        href={categoryAssetsHref(child.id)}
                        className={`${link} px-1 py-2 -mr-1 font-semibold text-accent-foreground underline`}
                        aria-label={TH.assetsOf(child.name, child.assetCount)}
                      >
                        {TH_DETAIL.items(child.assetCount)}
                      </Link>
                    ) : <span className="text-t1-gray-500">{TH_DETAIL.items(0)}</span>}
                  </td>
                  <td className={`${cell} px-3 @min-2xl/categories-results:pl-8`}>
                    <CategoryStatusBadge status={child.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {view.total > PAGE_SIZE && (
        <CategoriesPagination
          page={view.page}
          pageSize={query.pageSize}
          total={view.total}
          totalPages={view.totalPages}
          rows={view.rows.length}
          onPage={(page) => setQuery((previous) => ({ ...previous, page }))}
          onPageSize={(pageSize) => setQuery((previous) => ({ ...previous, pageSize, page: 1 }))}
        />
      )}
    </Card>
  );
}
