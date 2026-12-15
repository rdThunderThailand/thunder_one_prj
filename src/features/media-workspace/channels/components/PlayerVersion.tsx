"use client";

import { CheckIcon, WarningTriangleIcon, XIcon } from "@/components/ui/icons";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/lovable/popover";
import { canPlayYouTubeLive, playerCapabilityLines } from "../player-capabilities";
import type { ChannelDevice } from "../types";

/** The Player's version; opens what that Player can and cannot play. */
export function PlayerVersion({ player }: { player: ChannelDevice }) {
  const needsUpdate = !canPlayYouTubeLive(player.capabilities);
  return (
    <Popover>
      <PopoverTrigger
        data-testid="player-version"
        className="-my-1.5 inline-flex min-h-8 max-w-full items-center gap-1 rounded-md text-left text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
      >
        <span className="truncate">{player.app_version ?? "ไม่ทราบ"}</span>
        {needsUpdate && (
          <>
            <WarningTriangleIcon className="h-3.5 w-3.5 shrink-0 text-warning" />
            <span className="sr-only">เล่น YouTube live ไม่ได้</span>
          </>
        )}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label={`${player.name} เล่นอะไรได้บ้าง`}
        className="w-64 p-3"
      >
        <p className="truncate text-sm font-semibold text-foreground">{player.name}</p>
        <ul className="mt-2 space-y-1.5 text-sm text-foreground">
          {playerCapabilityLines(player.capabilities).map((line) => (
            <li
              key={line.key}
              className="flex items-start gap-2"
            >
              {line.supported ? (
                <CheckIcon className="mt-1 h-3.5 w-3.5 shrink-0 text-success" />
              ) : (
                <XIcon className="mt-1 h-3.5 w-3.5 shrink-0 text-error" />
              )}
              <span className="sr-only">{line.supported ? "เล่นได้:" : "เล่นไม่ได้:"}</span>
              <span>{line.label}</span>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
