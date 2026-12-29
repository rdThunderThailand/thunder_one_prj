"use client";

import { useState } from "react";
import type { AppLocale } from "@/lib/app-locale";
import { Card } from "@/components/ui/Card";
import { SearchIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { useChannelCaptures } from "../../channel-captures/use-channel-captures";
import type { ProgramFile, ProofIndex } from "../delivery-files";
import {
  filterScreens,
  LONG_SCREEN_LIST,
  sortScreens,
  type ScreenContext,
  type ScreenFilter,
  type ScreenRow,
} from "../delivery-progress";
import { detailCopy } from "../detail-copy";
import { ScreenRowItem } from "./ScreenRowItem";

/** Every screen of the Program, problems first. Past `LONG_SCREEN_LIST` it gets a search box and a filter. */
export function DeliveryScreens({
  rows,
  known,
  proof,
  ctx,
  tz,
  locale,
  now,
  retryingId,
  onRetry,
}: {
  rows: ScreenRow[];
  known: ProgramFile[] | null;
  proof: ProofIndex | null;
  ctx: ScreenContext;
  tz: string;
  locale: AppLocale;
  now: Date;
  retryingId: string | null;
  onRetry: (deviceId: string) => void;
}) {
  const copy = detailCopy(locale);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ScreenFilter>("all");
  const isLong = rows.length > LONG_SCREEN_LIST;
  const shown = sortScreens(isLong ? filterScreens(rows, query, filter) : rows);
  const { entries, asks, request } = useChannelCaptures(
    rows.flatMap((row) => row.channelId ?? []),
    {
      isEnded: ctx.isEnded,
      programId: rows[0]?.programId,
      playingIds: rows.flatMap((row) => (row.code === "playing" && row.channelId ? [row.channelId] : [])),
    },
  );

  return (
    <Card className="p-5">
      <h2 className="mb-3 text-base font-extrabold text-foreground">{copy.allScreens(rows.length)}</h2>
      {isLong && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <label className="flex min-w-48 flex-1 items-center gap-2 rounded-lg border border-border bg-muted px-3 py-2 text-sm">
            <SearchIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={copy.searchScreens}
              aria-label={copy.searchScreens}
              className="w-full bg-transparent text-foreground outline-none placeholder:text-muted-foreground"
            />
          </label>
          <div className="flex flex-wrap gap-1">
            {(Object.keys(copy.filters) as ScreenFilter[]).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                  filter === value ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-border/60",
                )}
              >
                {copy.filters[value]} {filterScreens(rows, "", value).length}
              </button>
            ))}
          </div>
        </div>
      )}
      <ul>
        {shown.map((row) => (
          <ScreenRowItem
            key={row.target.device_id}
            row={row}
            known={known}
            proof={proof}
            ctx={ctx}
            tz={tz}
            locale={locale}
            now={now}
            isRetrying={retryingId === row.target.device_id}
            onRetry={onRetry}
            captureEntry={row.channelId ? entries.get(row.channelId) : undefined}
            ask={row.channelId ? asks.get(row.channelId) : undefined}
            onCapture={request}
          />
        ))}
      </ul>
      {shown.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">{rows.length === 0 ? copy.noScreens : copy.noMatch}</p>}
    </Card>
  );
}
