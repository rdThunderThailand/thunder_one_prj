"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Tag } from "@/components/ui/Tag";
import { MediaThumb } from "@/components/ui/MediaThumb";
import type { AppLocale } from "@/lib/app-locale";
import { cn } from "@/lib/utils";
import { trFor } from "../delivery-copy";
import { TONE_DOT, TONE_TEXT } from "../delivery-tone";
import { contentView, deliveryView, scheduleView } from "../publication-list-display";
import { mediaStatus } from "../../media-status";
import type { PublicationListItem } from "../types";
import { PublicationRowActions } from "./PublicationRowActions";

/** Left out on narrow screens so the row actions stay in view; Detail names the creator too. */
const CREATOR_CELL = "hidden min-[1400px]:table-cell";

const headers = (locale: AppLocale): string[] => {
  const tr = trFor(locale);
  return [
    "Program",
    tr("สถานะ", "Status"),
    tr("บนจอตอนนี้", "On screens now"),
    tr("เล่นเมื่อไหร่", "When"),
    tr("แก้ไขล่าสุด", "Last updated"),
  ];
};

function formatUpdatedAt(iso?: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return `${date.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })} ${date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
}

export function PublicationsTable({
  rows,
  locale,
  busyId,
  onAction,
}: {
  rows: PublicationListItem[];
  locale: AppLocale;
  busyId: string | null;
  onAction: (action: "duplicate" | "delete" | "end", item: PublicationListItem) => void;
}) {
  const now = new Date();
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-2xs">
        <thead>
          <tr className="border-b border-border text-2xs font-bold uppercase tracking-[0.06em] text-muted-foreground">
            {headers(locale).map((header) => (
              <th
                key={header}
                className="px-3 py-2"
              >
                {header}
              </th>
            ))}
            <th className={cn("px-3 py-2", CREATOR_CELL)}>{trFor(locale)("สร้างโดย", "Created by")}</th>
            <th className="px-3 py-2 text-right">{trFor(locale)("จัดการ", "Actions")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((item) => {
            const content = contentView(item, locale);
            const schedule = scheduleView(item, locale);
            const delivery = deliveryView(item, locale, now);
            return (
              <tr
                key={item.id}
                className="border-b border-border last:border-0 hover:bg-muted"
              >
                <td className="max-w-72 px-3 py-2.5">
                  <div className="flex items-center gap-3">
                    {item.thumbnail_url ? (
                      <MediaThumb
                        url={item.thumbnail_url}
                        alt=""
                        className="h-11 w-16"
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="h-11 w-16 shrink-0 rounded bg-muted"
                      />
                    )}
                    <div className="min-w-0">
                      <Link
                        href={`/media-workspace/program/${item.id}`}
                        className="block truncate text-ui font-semibold text-foreground hover:text-primary"
                      >
                        {item.name}
                      </Link>
                      <p className="flex text-2xs text-muted-foreground">
                        {content.name && <span className="truncate">{content.name}</span>}
                        <span className="shrink-0 whitespace-pre">{content.name ? ` · ${content.kind}` : content.kind}</span>
                      </p>
                      {item.tags.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {item.tags.map((tag) => (
                            <Tag
                              key={tag}
                              className="rounded-full px-1.5 py-0 text-2xs font-medium"
                            >
                              {tag}
                            </Tag>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-3 py-2.5">
                  {item.display_status && (
                    <Badge
                      variant="pill"
                      color={mediaStatus(item.display_status).color}
                      className="px-2 py-0 text-2xs"
                    >
                      {mediaStatus(item.display_status).label}
                    </Badge>
                  )}
                </td>
                <td className="min-w-52 max-w-72 px-3 py-2.5">
                  <div className="flex gap-2">
                    <span
                      aria-hidden="true"
                      className={cn("mt-1 h-2 w-2 shrink-0 rounded-full", TONE_DOT[delivery.tone])}
                    />
                    <div className="min-w-0">
                      <p className={cn("text-ui font-semibold", TONE_TEXT[delivery.tone])}>{delivery.title}</p>
                      {delivery.detail && <p className="text-2xs text-muted-foreground">{delivery.detail}</p>}
                    </div>
                  </div>
                </td>
                <td className="whitespace-nowrap px-3 py-2.5">
                  <p className="text-foreground">{schedule.range}</p>
                  {schedule.note && <p className="text-2xs text-muted-foreground">{schedule.note}</p>}
                </td>
                <td className="px-3 py-2.5 text-muted-foreground">
                  {formatUpdatedAt(item.updated_at ?? item.created_at)}
                </td>
                <td className={cn("max-w-32 truncate px-3 py-2.5 text-muted-foreground", CREATOR_CELL)}>{item.created_by?.display_name ?? "—"}</td>
                <td className="whitespace-nowrap px-3 py-2.5">
                  <PublicationRowActions
                    item={item}
                    locale={locale}
                    busy={busyId === item.id}
                    onAction={onAction}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
