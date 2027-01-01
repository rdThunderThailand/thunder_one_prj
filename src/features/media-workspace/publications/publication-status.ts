import type { PublicationDetail, PublicationListItem } from "./types";

/** อดีต: จบตามเวลาแล้ว หรือถูกยกเลิก (ADR 0015). */
export function isPastPublication(item: { status: string; effective_status?: string }): boolean {
  return item.effective_status === "ended" || item.status === "cancelled";
}

type RoundState = Pick<PublicationListItem, "display_status" | "next_airing_at"> & Pick<PublicationDetail, "playback_window">;

/** Core keeps a Program "scheduled" until its end date passes, even once its last round is over; the next round
 *  is then null (undefined means unknown). Such a Program has ended.
 *  shortcut: Core's badge filter and counts still count it as Scheduled; drop this once Core's
 *  `publication_display_status` reads a null next round as ended. */
export function withEndedWhenNoRoundLeft<T extends RoundState>(program: T): T {
  const next = program.playback_window ? program.playback_window.next_opens_at : program.next_airing_at;
  return program.display_status === "scheduled" && next === null ? { ...program, display_status: "ended" } : program;
}
