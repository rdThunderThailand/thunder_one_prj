"use client";

import type { ReactNode } from "react";
import type { AppLocale } from "@/lib/app-locale";
import { Card } from "@/components/ui/Card";
import { formatDuration } from "@/features/media-workspace/playlists";
import { deletedTargetLabel } from "../../channels/channel-logic";
import { dateTime, detailCopy, scheduleLines, targetSummary, type DetailCopy } from "../detail-copy";
import { publicationTypeLabel } from "../mock-data";
import { WEEKDAYS } from "../schedule";
import type { PublicationDetail } from "../types";
import { ContentPicture } from "./edit/ProgramContentThumb";
import type { ContentSummary } from "./edit/use-content-summary";

function Block({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-t border-border pt-3 first:border-t-0 first:pt-0">
      <p className="text-xs text-muted-foreground">{label}</p>
      {children}
    </div>
  );
}

/** The Program's own name and what kind of thing it plays, under the picture. */
function contentLines(detail: PublicationDetail, summary: ContentSummary | null, copy: DetailCopy): { name: string; kind: string } {
  const type = detail.publication_type;
  const isMedia = type !== "playlist" && type !== "composition";
  const own = type === "composition" ? detail.composition?.name : detail.playlist?.name;
  const name = (isMedia ? (summary?.kind === "asset" ? summary.asset?.title : null) : own) ?? detail.name;
  if (summary?.kind === "layout") return { name, kind: ["Layout", summary.aspectRatio].join(" · ") };
  const extras = summary?.kind === "asset" && summary.itemCount ? [copy.rail.items(summary.itemCount), summary.durationSeconds ? formatDuration(summary.durationSeconds) : null] : [];
  return { name, kind: [publicationTypeLabel(type), ...extras].filter(Boolean).join(" · ") };
}

/** What plays, when and where, then the technical fields folded away (ADR 0138 decision 1). */
export function DetailSummaryRail({
  detail,
  summary,
  tz,
  locale,
}: {
  detail: PublicationDetail;
  summary: ContentSummary | null;
  tz: string;
  locale: AppLocale;
}) {
  const copy = detailCopy(locale);
  const content = contentLines(detail, summary, copy);
  const schedule = detail.schedule ? scheduleLines(detail.schedule, locale, detail.content_ends_at) : null;
  // Every day already says it; the days are listed only when some are left out.
  const weekdays = schedule && schedule.days.length < 7 ? WEEKDAYS.filter((day) => schedule.days.includes(day.value)).map((day) => day.label).join(", ") : "";
  const targets = detail.publication_targets ?? [];
  const field = (label: string, value: ReactNode) => (
    <div key={label}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-foreground">{value}</dd>
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-3 p-5">
        <ContentPicture
          summary={summary}
          name={content.name}
          className="w-full"
        />
        <Block label={copy.rail.what}>
          <p className="break-words text-sm font-semibold text-foreground">{content.name}</p>
          <p className="text-xs text-muted-foreground">{content.kind}</p>
        </Block>
        <Block label={copy.rail.when}>
          {schedule ? (
            <>
              <p className="text-sm font-semibold text-foreground">{[schedule.main, weekdays].filter(Boolean).join(" · ")}</p>
              <p className="text-xs text-muted-foreground">{schedule.range}</p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">{copy.rail.noSchedule}</p>
          )}
        </Block>
        <Block label={copy.rail.where}>
          <p className="text-sm font-semibold text-foreground">{targetSummary(targets) || copy.rail.noTargets}</p>
        </Block>
      </Card>

      <Card className="p-5">
        <details>
          <summary className="cursor-pointer text-base font-extrabold text-foreground">{copy.rail.more}</summary>
          <dl className="mt-4 grid grid-cols-1 gap-3">
            {field(copy.fields.type, publicationTypeLabel(detail.publication_type))}
            {field(copy.fields.priority, detail.priority)}
            {field("Program ID", detail.id)}
            {field(copy.fields.campaign, detail.campaign_id ?? "—")}
            {field(copy.fields.tags, detail.tags.length > 0 ? detail.tags.join(", ") : "—")}
            {field(copy.fields.timezone, detail.schedule?.timezone ?? "—")}
            {field(copy.fields.created, dateTime(detail.created_at, tz, locale))}
            {field(copy.fields.activated, dateTime(detail.activated_at, tz, locale))}
            {field(copy.fields.publishedBy, detail.published_by?.display_name ?? copy.fields.unknownPublisher)}
            {detail.created_by && detail.created_by.id !== detail.published_by?.id
              ? field(copy.fields.createdBy, detail.created_by.display_name)
              : null}
            {targets.length > 0 &&
              field(
                copy.rail.where,
                <ul>
                  {targets.map((target, index) => (
                    <li key={`${target.target_type}${target.channel_id ?? target.group_id ?? target.device_id ?? index}`}>
                      {target.name
                        ? deletedTargetLabel(target.name, target.target_type !== "device" && target.deleted)
                        : (target.device_id ?? target.channel_id ?? "—")}
                    </li>
                  ))}
                </ul>,
              )}
          </dl>
        </details>
      </Card>
    </div>
  );
}
