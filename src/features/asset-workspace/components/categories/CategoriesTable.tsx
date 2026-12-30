import Link from "next/link";
import { Button } from "@/components/ui/lovable/button";
import { ChevronDownIcon, ChevronRightIcon } from "@/components/ui/icons";
import type { CategoryListQuery, CategoryRow, CategorySortKey } from "../../domain/asset-category";
import { categoryAssetsHref, categoryDetailHref } from "../../domain/category-detail";
import { CategoryIcon } from "./CategoryIcon";
import { CategorySortButton } from "./CategorySortButton";
import { CategoryStatusBadge } from "./CategoryStatusBadge";
import { TH } from "./category-th";

const columns: { key: CategorySortKey; label: string; className?: string; right?: boolean }[] = [
  { key: "name", label: TH.name, className: "pl-5" },
  { key: "parent", label: TH.parent, className: "hidden @min-2xl/categories-results:w-[24%] @min-2xl/categories-results:table-cell" },
  { key: "assets", label: TH.assets, className: "w-20 @min-2xl/categories-results:w-[14%]", right: true },
  { key: "status", label: TH.status, className: "w-23 @min-2xl/categories-results:w-[16%] @min-2xl/categories-results:pl-8" },
];
const focus = "rounded-xs underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring";
const parentLink = `${focus} text-muted-foreground wrap-anywhere hover:text-accent-foreground`;
const cell = "border-b border-border px-3 py-1.5 align-middle";

export function CategoriesTable({ rows, query, parentSort, onSort, onToggle }: {
  rows: CategoryRow[];
  query: CategoryListQuery;
  /** Sorting by parent changes the order. */
  parentSort: boolean;
  onSort: (key: CategorySortKey) => void;
  onToggle: (id: string) => void;
}) {
  return (
    <table className={`w-full table-fixed border-separate border-spacing-0 text-left text-xs leading-relaxed ${rows.length ? "min-w-80" : ""}`}>
      <caption className="sr-only">{TH.caption}</caption>
      <thead
        data-category-controls
        className="sticky top-0 z-10 bg-background text-xs text-muted-foreground"
      >
        <tr>
          {columns.map((column) => {
            const sortable = column.key !== "parent" || parentSort;
            const sorted = query.sort === column.key ? query.direction : null;
            return (
              <th
                key={column.key}
                scope="col"
                className={`h-10 border-b border-border py-1 font-semibold ${column.key === "name" ? "pr-3" : "px-3"} ${column.right ? "text-right" : ""} ${column.className ?? ""}`}
                aria-sort={!sortable ? undefined : sorted ? sorted === "asc" ? "ascending" : "descending" : "none"}
              >
                {sortable ? (
                  <CategorySortButton
                    label={column.label}
                    sorted={sorted}
                    right={column.right}
                    onSort={() => onSort(column.key)}
                  />
                ) : column.label}
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {rows.map(({ category, depth, hasChildren }) => {
          const expanded = query.expanded.includes(category.id);
          const ToggleIcon = expanded ? ChevronDownIcon : ChevronRightIcon;
          return (
            <tr
              key={category.id}
              data-category-id={category.id}
              className={`h-12 scroll-mt-10 transition-colors duration-200 hover:bg-muted/60 focus-within:bg-muted/60 motion-reduce:transition-none ${depth > 0 ? "bg-background" : ""}`}
            >
              <td className={`relative ${cell}`}>
                <div
                  className="flex min-w-0 items-center gap-2"
                  style={{ paddingInlineStart: Math.min(depth, 4) * 24 }}
                >
                  {hasChildren ? (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="size-7 shrink-0 text-foreground hover:bg-accent hover:text-accent-foreground max-sm:size-10"
                      aria-label={expanded ? TH.collapse(category.name) : TH.expand(category.name)}
                      aria-expanded={expanded}
                      onClick={() => onToggle(category.id)}
                    >
                      <ToggleIcon
                        aria-hidden="true"
                        className="size-3"
                      />
                    </Button>
                  ) : (
                    <span
                      aria-hidden="true"
                      className="flex w-7 shrink-0 justify-end max-sm:w-10"
                    >
                      {depth > 0 && <span className="-mt-2 size-2.5 border-b border-l border-input" />}
                    </span>
                  )}
                  <CategoryIcon
                    iconKey={category.iconKey}
                    child={category.parentId !== null}
                    className="size-4 shrink-0 text-foreground max-sm:hidden"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex min-h-7 flex-wrap items-center gap-x-2">
                      <Link
                        href={categoryDetailHref(category.id)}
                        className={`${focus} min-w-0 py-1 wrap-anywhere ${category.parentId ? "" : "font-semibold"} ${category.status === "Inactive" ? "text-t1-gray-500" : "text-accent-foreground"}`}
                      >
                        <span className="sr-only">{TH.depth(depth + 1)}</span>
                        {category.name}
                      </Link>
                      {category.childCount > 0 && (
                        <span className="shrink-0 rounded-pill bg-muted px-2 py-0.5 text-2xs text-muted-foreground">
                          {TH.children(category.childCount)}
                        </span>
                      )}
                    </div>
                    {category.parent && (
                      <p className="text-2xs text-muted-foreground @min-2xl/categories-results:hidden">
                        {`${TH.parent}: `}
                        <Link
                          href={categoryDetailHref(category.parent.id)}
                          className={parentLink}
                        >
                          {category.parent.name}
                        </Link>
                      </p>
                    )}
                  </div>
                </div>
              </td>
              <td className={`hidden @min-2xl/categories-results:table-cell ${cell}`}>
                {category.parent ? (
                  <Link
                    href={categoryDetailHref(category.parent.id)}
                    className={parentLink}
                  >
                    {category.parent.name}
                  </Link>
                ) : (
                  <span className="text-t1-gray-500">—</span>
                )}
              </td>
              <td className={`text-right tabular-nums ${cell}`}>
                {category.assetCount > 0 ? (
                  <Link
                    href={categoryAssetsHref(category.id)}
                    className={`${focus} px-1 py-2 -mr-1 font-semibold text-accent-foreground underline`}
                    aria-label={TH.assetsOf(category.name, category.assetCount)}
                  >
                    {TH.pieces(category.assetCount)}
                  </Link>
                ) : (
                  <span className="text-t1-gray-500">{TH.pieces(0)}</span>
                )}
              </td>
              <td className={`@min-2xl/categories-results:pl-8 ${cell}`}>
                <CategoryStatusBadge
                  status={category.status}
                  className="@max-2xl/categories-results:px-2 @max-2xl/categories-results:py-0.5 @max-2xl/categories-results:text-2xs"
                />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
