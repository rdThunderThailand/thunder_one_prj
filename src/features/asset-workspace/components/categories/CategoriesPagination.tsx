import { Button } from "@/components/ui/lovable/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/lovable/select";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";
import { CATEGORY_PAGE_SIZES } from "../../domain/asset-category";
import { TH } from "./category-th";

/** Categories' pager; the detail page's tables reuse it so all read alike. */
export function CategoriesPagination({ page, pageSize, total, totalPages, rows, onPage, onPageSize,
  unit = "รายการ", note, sizes = CATEGORY_PAGE_SIZES }: {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  rows: number;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
  unit?: string;
  /** Shown after the range. */
  note?: string;
  sizes?: readonly number[];
}) {
  const pages = [...new Set([1, page - 1, page, page + 1, totalPages])]
    .filter((value) => value >= 1 && value <= totalPages).sort((left, right) => left - right);
  const start = rows ? (page - 1) * pageSize + 1 : 0;

  return (
    <footer
      data-category-controls
      className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border bg-card px-4 py-3 text-xs"
    >
      <p
        role="status"
        className="tabular-nums text-muted-foreground"
      >
        {TH.range(start, rows ? start + rows - 1 : 0, total, unit)}
        {note && ` ${note}`}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Select
          value={String(pageSize)}
          onValueChange={(value) => onPageSize(Number(value))}
        >
          <SelectTrigger
            aria-label={TH.pageSize}
            className="h-8 w-24 text-xs max-sm:h-10"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Array.from(new Set([...sizes, pageSize])).sort((left, right) => left - right).map((size) => (
              <SelectItem
                key={size}
                value={String(size)}
              >
                {TH.perPage(size)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <nav
          aria-label={TH.pages}
          className="flex items-center gap-1"
        >
          <Button
            variant="ghost"
            size="sm"
            className="text-xs max-sm:h-10"
            disabled={page <= 1}
            onClick={() => onPage(page - 1)}
          >
            <ChevronLeftIcon
              aria-hidden="true"
              className="size-3"
            />
            {TH.previous}
          </Button>
          {pages.map((value, index) => (
            <span
              key={value}
              className="hidden items-center gap-1 @min-2xl/categories-results:inline-flex"
            >
              {index > 0 && value - pages[index - 1] > 1 && (
                <span
                  aria-hidden="true"
                  className="px-1 text-muted-foreground"
                >
                  …
                </span>
              )}
              <Button
                variant={value === page ? "outline" : "ghost"}
                size="icon"
                className="text-xs"
                aria-label={TH.page(value)}
                aria-current={value === page ? "page" : undefined}
                onClick={() => onPage(value)}
              >
                {value}
              </Button>
            </span>
          ))}
          <span className="tabular-nums @min-2xl/categories-results:hidden">
            {page} / {totalPages}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="text-xs max-sm:h-10"
            disabled={page >= totalPages}
            onClick={() => onPage(page + 1)}
          >
            {TH.next}
            <ChevronRightIcon
              aria-hidden="true"
              className="size-3"
            />
          </Button>
        </nav>
      </div>
    </footer>
  );
}
