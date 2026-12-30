import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/lovable/button";
import { ChevronDownIcon, ChevronRightIcon, ChevronUpIcon } from "@/components/ui/icons";
import type { CategoryListQuery, CategoryRow, CategorySortKey } from "../../domain/asset-category";
import { categoryAssetsHref, categoryDetailHref } from "../../domain/category-detail";
import { CATEGORY_STATUS_TONE } from "../../domain/status-tone";
import { CategoryIcon } from "./CategoryIcon";
import { TH, TH_CATEGORY_STATUS } from "./category-th";

const columns: { key: CategorySortKey; label: string; className?: string; right?: boolean }[] = [
  { key: "name", label: TH.name, className: "pl-5" },
  { key: "parent", label: TH.parent, className: "hidden @min-2xl/categories-results:w-[24%] @min-2xl/categories-results:table-cell" },
  { key: "assets", label: TH.assets, className: "w-24 @min-2xl/categories-results:w-[14%]", right: true },
  { key: "status", label: TH.status, className: "w-28 @min-2xl/categories-results:w-[16%] @min-2xl/categories-results:pl-8" },
];
const focus = "rounded-xs underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring";
const parentLink = `${focus} text-muted-foreground wrap-anywhere hover:text-accent-foreground`;
const cell = "border-b border-border px-3 py-1.5 align-middle";

export function CategoriesTable({ rows, query, onSort, onToggle }: {
  rows: CategoryRow[];
  query: CategoryListQuery;
  onSort: (key: CategorySortKey) => void;
  onToggle: (id: string) => void;
}) {
  return (
    <table className="w-full min-w-96 table-fixed border-separate border-spacing-0 text-left text-xs leading-relaxed">
      <caption className="sr-only">{TH.caption}</caption>
      <thead
        data-category-controls
        className="sticky top-0 z-10 bg-background text-xs text-muted-foreground"
      >
        <tr>
          {columns.map((column) => {
            const ascending = query.sort === column.key && query.direction === "asc";
            const SortIcon = ascending ? ChevronUpIcon : ChevronDownIcon;
            return (
              <th
                key={column.key}
                scope="col"
                className={`h-10 border-b border-border py-1 font-semibold ${column.key === "name" ? "pr-3" : "px-3"} ${column.right ? "text-right" : ""} ${column.className ?? ""}`}
                aria-sort={query.sort === column.key ? ascending ? "ascending" : "descending" : "none"}
              >
                <Button
                  variant="ghost"
                  size="sm"
                  className="group/sort relative h-8 max-w-full px-0 text-xs font-semibold text-muted-foreground"
                  aria-label={TH.sortBy(column.label, !ascending)}
                  onClick={() => onSort(column.key)}
                >
                  <span className={`whitespace-normal ${column.right ? "text-right" : "text-left"}`}>{column.label}</span>
                  {/* Outside the text, so a hidden arrow leaves no gap and the heading lines up with its column. */}
                  {query.sort === column.key ? (
                    <SortIcon
                      aria-hidden="true"
                      className="absolute left-full ml-1 size-3 text-accent-foreground"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="absolute left-full ml-1 flex flex-col -space-y-1 opacity-0 group-hover/sort:opacity-100 group-focus-visible/sort:opacity-100"
                    >
                      <ChevronUpIcon className="size-2.5" />
                      <ChevronDownIcon className="size-2.5" />
                    </span>
                  )}
                </Button>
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
              className={`h-12 transition-colors duration-200 hover:bg-muted/60 focus-within:bg-muted/60 motion-reduce:transition-none ${depth > 0 ? "bg-background" : ""}`}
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
                        <span className="shrink-0 rounded-pill bg-muted px-2 py-0.5 text-2xs text-t1-gray-500">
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
                    className={`${focus} font-semibold text-accent-foreground underline`}
                    aria-label={TH.assetsOf(category.name, category.assetCount)}
                  >
                    {TH.pieces(category.assetCount)}
                  </Link>
                ) : (
                  <span className="text-t1-gray-500">{TH.pieces(0)}</span>
                )}
              </td>
              <td className={`@min-2xl/categories-results:pl-8 ${cell}`}>
                <Badge
                  color={CATEGORY_STATUS_TONE[category.status]}
                  variant="pill"
                  className="rounded-md @min-2xl/categories-results:px-2.5 @min-2xl/categories-results:py-1 @min-2xl/categories-results:text-xs"
                >
                  {TH_CATEGORY_STATUS[category.status]}
                </Badge>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
