"use client";

import { CheckIcon, WarningTriangleIcon, XIcon } from "@/components/ui/icons";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/lovable/popover";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../../publications/delivery-copy";
import { canPlayYouTubeLive, playerCapabilityLines } from "../player-capabilities";
import type { ChannelDevice } from "../types";

/** The Player's version; opens what that Player can and cannot play. */
export function PlayerVersion({ player }: { player: ChannelDevice }) {
  const tr = trFor(useAppLocale());
  const needsUpdate = !canPlayYouTubeLive(player.capabilities);
  return (
    <Popover>
      <PopoverTrigger
        data-testid="player-version"
        className="-my-1.5 inline-flex min-h-8 max-w-full items-center gap-1 rounded-md text-left text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
      >
        <span className="truncate">{player.app_version ?? tr("ไม่ทราบ", "Unknown")}</span>
        {needsUpdate && (
          <>
            <WarningTriangleIcon className="h-3.5 w-3.5 shrink-0 text-warning" />
            <span className="sr-only">{tr("เล่น YouTube live ไม่ได้", "Cannot play YouTube live")}</span>
          </>
        )}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label={tr(`${player.name} เล่นอะไรได้บ้าง`, `What ${player.name} can play`)}
        className="w-64 p-3"
      >
        <p className="truncate text-sm font-semibold text-foreground">{player.name}</p>
        <ul className="mt-2 space-y-1.5 text-sm text-foreground">
          {playerCapabilityLines(player.capabilities, tr).map((line) => (
            <li
              key={line.key}
              className="flex items-start gap-2"
            >
              {line.supported ? (
                <CheckIcon className="mt-1 h-3.5 w-3.5 shrink-0 text-success" />
              ) : (
                <XIcon className="mt-1 h-3.5 w-3.5 shrink-0 text-error" />
              )}
              <span className="sr-only">{line.supported ? tr("เล่นได้:", "Can play:") : tr("เล่นไม่ได้:", "Cannot play:")}</span>
              <span>{line.label}</span>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
