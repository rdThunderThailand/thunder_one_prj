import { Button } from "@/components/ui/lovable/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/lovable/select";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";
import { ASSET_PAGE_SIZES } from "../../services/assets-list-query";
import type { AssetListData } from "../../services/assets-list-types";

const EN = {
  range: (start: number, end: number, total: number) => `${start}–${end} of ${total.toLocaleString("en-GB")} assets`,
  pageSize: "Assets per page",
  perPage: "per page",
  nav: "Asset pagination",
  topNav: "Top asset pagination",
  page: (page: number) => `Page ${page}`,
  previous: "Previous page",
  next: "Next page",
};
export type AssetsPaginationText = typeof EN;

interface AssetsPaginationProps {
  data: AssetListData;
  pending: boolean;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
  compact?: boolean;
  text?: AssetsPaginationText;
  /** Assets page: the range on the left, worded previous and next buttons on the right. */
  wide?: boolean;
  /** Page sizes to choose from; an empty list hides the control. */
  sizes?: readonly number[];
}

function visiblePages(page: number, total: number) {
  const pages = new Set([1, total, page - 1, page, page + 1]);
  return [...pages].filter((value) => value > 0 && value <= total).sort((a, b) => a - b);
}

export function AssetsPagination({ data, pending, onPage, onPageSize, compact = false, text = EN, wide = false, sizes = ASSET_PAGE_SIZES }: AssetsPaginationProps) {
  const { page, pageSize, total, totalPages, rows } = data;
  const pages = visiblePages(page, totalPages);
  const start = rows.length ? (page - 1) * pageSize + 1 : 0;
  const end = rows.length ? Math.min(start + rows.length - 1, total) : 0;

  const range = <span className="text-xs tabular-nums text-muted-foreground">{text.range(start, end, total)}</span>;
  const step = wide ? "text-xs max-sm:h-10" : "max-sm:size-10";

  return (
    <div className={`flex flex-wrap items-center gap-3 ${compact ? "justify-end" : "justify-between"}`}>
      {wide && !sizes.length && range}
      {!compact && sizes.length > 0 && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {wide && <span className="mr-2">{range}</span>}
          <Select value={String(pageSize)} disabled={pending} onValueChange={(value) => onPageSize(Number(value))}>
            <SelectTrigger aria-label={text.pageSize} className={`h-8 w-20 text-xs max-sm:h-10 ${wide ? "border-border" : ""}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Array.from(new Set([...sizes, pageSize])).sort((a, b) => a - b).map((size) => (
                <SelectItem key={size} value={String(size)}>{size}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {text.perPage}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {!wide && range}
        <nav aria-label={compact ? text.topNav : text.nav} className="flex items-center gap-1">
          <Button
            variant="ghost"
            size={wide ? "sm" : "icon-sm"}
            className={step}
            aria-label={text.previous}
            disabled={pending || page <= 1}
            onClick={() => onPage(page - 1)}
          >
            <ChevronLeftIcon className="size-3" />
            {wide && text.previous}
          </Button>
          {pages.map((value, index) => (
            <span key={value} className={`hidden items-center gap-1 ${compact ? "" : "@min-2xl/assets-results:inline-flex"}`}>
              {index > 0 && value - pages[index - 1] > 1 && <span className="px-1 text-muted-foreground">…</span>}
              <Button
                variant={value !== page ? "ghost" : wide ? "outline" : "secondary"}
                size={wide ? "icon" : "icon-sm"}
                className={wide ? "text-xs" : value === page ? "bg-accent text-accent-foreground" : undefined}
                aria-label={text.page(value)}
                aria-current={value === page ? "page" : undefined}
                disabled={pending}
                onClick={() => onPage(value)}
              >
                {value}
              </Button>
            </span>
          ))}
          <span className={`text-xs tabular-nums ${compact ? "" : "@min-2xl/assets-results:hidden"}`}>
            {page} / {Math.max(totalPages, 1)}
          </span>
          <Button
            variant="ghost"
            size={wide ? "sm" : "icon-sm"}
            className={step}
            aria-label={text.next}
            disabled={pending || page >= totalPages}
            onClick={() => onPage(page + 1)}
          >
            {wide && text.next}
            <ChevronRightIcon className="size-3" />
          </Button>
        </nav>
      </div>
    </div>
  );
}
