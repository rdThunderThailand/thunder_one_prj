import type { ReactNode } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { profileHref } from "../../domain/assignment-assign";
import { assignmentEventKey } from "../../domain/assignment-history";
import type { AssignmentHistoryEvent } from "../../services/asset-assignments-contract";
import { EVENT_TONE, TH_EVENT, TH_HISTORY, thEventTime } from "./history-th";

// The design's column widths at 1440, as shares of the table.
const COLUMNS = [
  { label: "วันที่และเวลา", width: "w-[15.2%]" },
  { label: "ทรัพย์สิน", width: "" },
  { label: "รายการ", width: "w-[9.5%]" },
  { label: "จาก", width: "w-[13%]" },
  { label: "ไปยัง", width: "w-[13%]" },
  { label: "สถานที่", width: "w-[16.4%]" },
  { label: "ดำเนินการโดย", width: "w-[12.2%]" },
];
const cell = "h-10.75 border-t border-border pr-3 align-middle first:pl-4 last:pr-4";

function HistoryTable({ dimmed = false, children }: { dimmed?: boolean; children: ReactNode }) {
  return (
    <table className={`w-full min-w-4xl table-fixed border-separate border-spacing-0 text-left text-2xs leading-4.5 ${dimmed ? "opacity-60" : ""}`}>
      <caption className="sr-only">{TH_HISTORY.caption}</caption>
      <thead className="sticky top-0 z-10 bg-muted text-muted-foreground">
        <tr>
          {COLUMNS.map((column) => (
            <th key={column.label} scope="col" className={`h-8 pr-3 font-semibold first:pl-4 last:pr-4 ${column.width}`}>
              {column.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  );
}

/** `none`: what an event without this person or place shows. */
function Name({ of, none = "—" }: { of: { name: string | null } | null; none?: string }) {
  const name = of ? of.name || TH_HISTORY.unnamed : none;
  return <span title={of ? name : undefined} className="block truncate">{name}</span>;
}

export function AssetsHistoryTable({ rows, pending }: { rows: AssignmentHistoryEvent[]; pending: boolean }) {
  return (
    <HistoryTable dimmed={pending}>
      {rows.map((event) => {
        const name = event.asset.name || TH_HISTORY.unnamed;
        return (
          <tr key={assignmentEventKey(event)} className="hover:bg-muted">
            <td className={cell}>
              <time dateTime={event.at} className="block truncate tabular-nums">{thEventTime(event.at)}</time>
            </td>
            <td className={cell}>
              <Link
                href={profileHref(event.asset.id, false)}
                title={name}
                className="block truncate rounded-xs text-xs leading-5 font-semibold text-foreground hover:text-accent-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                {name}
              </Link>
              <span className="block truncate text-muted-foreground">{event.asset.assetTag || "—"}</span>
            </td>
            <td className={cell}>
              <Badge color={EVENT_TONE[event.action]} variant="pill" className="leading-4.5 font-semibold whitespace-nowrap">
                {TH_EVENT[event.action]}
              </Badge>
            </td>
            <td className={cell}>
              <Name of={event.from} />
            </td>
            <td className={cell}>
              <Name of={event.to} />
            </td>
            <td className={cell}>
              <Name of={event.location} />
            </td>
            <td className={cell}>
              <Name of={event.performedBy} none={TH_HISTORY.system} />
            </td>
          </tr>
        );
      })}
    </HistoryTable>
  );
}

export function AssetsHistoryTableLoading() {
  return (
    <HistoryTable>
      {Array.from({ length: 20 }, (_, row) => (
        <tr key={row}>
          {COLUMNS.map((column) => (
            <td key={column.label} className={cell}>
              <Skeleton className="h-3 w-3/4 motion-reduce:animate-none" />
            </td>
          ))}
        </tr>
      ))}
    </HistoryTable>
  );
}
