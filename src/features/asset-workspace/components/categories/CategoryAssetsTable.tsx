import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import type { AssetCondition } from "../../domain/asset-condition";
import { CONDITION_TONE } from "../../domain/status-tone";
import type { AssetListRow } from "../../services/assets-list-types";
import { AssetsStatusValue } from "../assets-list/AssetsRowDetails";
import { TH as TH_ASSETS, TH_CONDITION, thCustodian } from "../assets-list/assets-th";
import { CategoryThumbnail } from "../CategoryThumbnail";
import { TH_STATUS } from "../overview/overview-th";
import { TH_ASSETS_TAB } from "./category-th";

const cell = "border-b border-border px-2 py-1.5 align-middle @min-4xl/assets-results:px-3 wrap-anywhere";
const wide = "hidden @min-4xl/assets-results:table-cell";

/** The Assets page shows no condition, so its Thai label lives here; the look follows its status labels. */
function Condition({ value }: { value: string | null }) {
  if (!value || !Object.hasOwn(TH_CONDITION, value)) return <span className="text-muted-foreground">{value || "—"}</span>;
  return (
    <Badge
      color={CONDITION_TONE[value as AssetCondition]}
      variant="pill"
      className="h-5.5 font-semibold whitespace-nowrap"
    >
      {TH_CONDITION[value as AssetCondition]}
    </Badge>
  );
}

function Custodian({ row }: { row: AssetListRow }) {
  return <span className={row.custody ? "" : "text-muted-foreground"}>{thCustodian(row)}</span>;
}

export function CategoryAssetsTable({ rows }: { rows: AssetListRow[] }) {
  return (
    <table className="w-full min-w-80 table-fixed border-separate border-spacing-0 text-left text-ui">
      <caption className="sr-only">{TH_ASSETS_TAB.caption}</caption>
      <thead
        data-category-controls
        className="sticky top-0 z-10 bg-background text-muted-foreground [&_th]:h-9 [&_th]:border-b [&_th]:border-border [&_th]:px-2 @min-4xl/assets-results:[&_th]:px-3 [&_th]:font-semibold [&_th:first-child]:pl-4 @min-4xl/assets-results:[&_th:first-child]:pl-5"
      >
        <tr>
          <th scope="col">{TH_ASSETS.asset}</th>
          <th scope="col" className="w-22 @min-4xl/assets-results:w-[12%]">Asset Tag</th>
          <th scope="col" className={`${wide} w-[16%]`}>{TH_ASSETS.location}</th>
          <th scope="col" className={`${wide} w-[14%]`}>{TH_ASSETS.custodian}</th>
          <th scope="col" className="w-24 @min-4xl/assets-results:w-[12%]">{TH_ASSETS.status}</th>
          <th scope="col" className={`${wide} w-[12%]`}>{TH_ASSETS.condition}</th>
        </tr>
      </thead>
      <tbody className="[&>tr:last-child>td]:border-b-0">
        {rows.map((row) => (
          <tr
            key={row.id}
            className="h-13 transition-colors hover:bg-muted/60 focus-within:bg-muted/60 motion-reduce:transition-none"
          >
            <td className={`${cell} pl-4 @min-4xl/assets-results:pl-5`}>
              <div className="flex min-w-0 items-center gap-2.5">
                <CategoryThumbnail
                  iconKey={row.category_icon}
                  iconClassName="size-4"
                />
                <div className="min-w-0">
                  <Link
                    href={`/asset-workspace/assets/${encodeURIComponent(row.id)}`}
                    className="rounded-xs text-xs font-semibold underline-offset-4 hover:text-accent-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    {row.name || TH_ASSETS.unnamed}
                  </Link>
                  <p className="text-2xs text-muted-foreground">{row.category_name ?? "—"}</p>
                </div>
              </div>
              <dl className="mt-1 space-y-1 text-muted-foreground @min-4xl/assets-results:hidden">
                <div>
                  <dt className="inline">{`${TH_ASSETS.location}: `}</dt>
                  <dd className="inline">{row.location_name || "—"}</dd>
                </div>
                <div>
                  <dt className="inline">{`${TH_ASSETS.custodian}: `}</dt>
                  <dd className="inline">{thCustodian(row)}</dd>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <dt>{`${TH_ASSETS.condition}:`}</dt>
                  <dd>
                    <Condition value={row.condition} />
                  </dd>
                </div>
              </dl>
            </td>
            <td className={`${cell} tabular-nums text-muted-foreground`}>{row.asset_code}</td>
            <td className={`${cell} ${wide}`}>{row.location_name || "—"}</td>
            <td className={`${cell} ${wide}`}>
              <Custodian row={row} />
            </td>
            <td className={cell}>
              <AssetsStatusValue
                value={row.status}
                text={TH_STATUS}
              />
            </td>
            <td className={`${cell} ${wide}`}>
              <Condition value={row.condition} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
