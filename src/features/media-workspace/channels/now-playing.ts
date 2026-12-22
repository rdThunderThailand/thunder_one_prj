import type { NowNextOccurrence, NowNextRow } from "../publications/now-next.ts";
import { occurrenceStatus } from "../publications/now-next-view.ts";
import type { Tr } from "../../../lib/shell-tr.ts";
import type { ChannelListItem } from "./types";

const english: Tr = (_, en) => en;

/** Only "channel" rows carry a Channel id; a `null` value means the Channel is in the response
 *  but nothing is airing right now — distinct from a Channel absent from `rows` entirely. */
export function indexNowNextByChannel(
  rows: readonly NowNextRow[],
): Map<string, NowNextOccurrence | null> {
  const index = new Map<string, NowNextOccurrence | null>();
  for (const row of rows) {
    if (row.row_type === "channel" && row.channel) {
      index.set(row.channel.id, row.current);
    }
  }
  return index;
}

/** The Player status Now & Next just read, laid over the Channel list, so the tiles, table and panel stay as
 *  fresh as the playback beside them. A Channel that is not in the response keeps what the list said. */
export function withLiveHealth(channels: readonly ChannelListItem[], rows: readonly NowNextRow[]): ChannelListItem[] {
  const devices = new Map(rows.flatMap((row) => (row.channel ? [[row.channel.id, row.devices] as const] : [])));
  return channels.map((channel) => {
    const device = devices.get(channel.id)?.find((candidate) => candidate.id === channel.player?.id);
    if (!device || !channel.player) return channel;
    const health = device.status_level;
    return { ...channel, health, player: { ...channel.player, health, last_heartbeat_at: device.last_heartbeat_at } };
  });
}

/** D1's Now Playing name. A `merged_loop` with more than one Publication reads as
 *  "<first> +N more" in the table; the detail panel lists every name on its own (ADR 0065). */
export function nowPlayingName(occurrence: NowNextOccurrence | null | undefined): string {
  if (!occurrence || occurrence.publications.length === 0) return "–";
  const [first, ...rest] = occurrence.publications;
  const firstName = first!.content_name ?? first!.name;
  return rest.length === 0 ? firstName : `${firstName} +${rest.length} more`;
}

export function nowPlayingThumbnail(occurrence: NowNextOccurrence | null | undefined): string | null {
  return occurrence?.publications[0]?.thumbnail_url ?? null;
}

/** The detail panel lists every airing Publication name on its own line (ADR 0065), unlike the
 *  table's collapsed "<first> +N more". */
export function nowPlayingAllNames(occurrence: NowNextOccurrence | null | undefined): string[] {
  return occurrence?.publications.map((publication) => publication.content_name ?? publication.name) ?? [];
}

/** "12:00 – 14:00" in the Now & Next display timezone — matches `NowNextPage`'s own `formatTime`. */
export function nowPlayingWindow(
  occurrence: NowNextOccurrence | null | undefined,
  timezone: string,
): string | null {
  if (!occurrence) return null;
  const format = (iso: string) =>
    new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: timezone }).format(
      new Date(iso),
    );
  return occurrence.closes_at
    ? `${format(occurrence.opens_at)} – ${format(occurrence.closes_at)}`
    : format(occurrence.opens_at);
}

/** "Scheduled" or "Playback stale" when no screen confirms it plays now, e.g. an offline one; null when it is
 *  confirmed. Same words as Now & Next (ADR 0084 §3). */
export function nowPlayingUnconfirmed(occurrence: NowNextOccurrence | null | undefined): string | null {
  if (!occurrence || occurrence.publications.length === 0) return null;
  const { label } = occurrenceStatus(occurrence);
  return label === "Live" ? null : label;
}

/** "1h 20m" / "20m" / "1h" — mirrors `formatChannelLastSeen`'s rounding style. */
export function durationLabel(seconds: number, tr: Tr = english): string {
  const totalMinutes = Math.max(0, Math.round(seconds / 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const hoursText = tr(`${hours} ชม.`, `${hours}h`);
  const minutesText = tr(`${minutes} นาที`, `${minutes}m`);
  if (hours === 0) return minutesText;
  return minutes === 0 ? hoursText : `${hoursText} ${minutesText}`;
}

export function nowPlayingRemaining(occurrence: NowNextOccurrence | null | undefined, tr: Tr = english): string | null {
  if (!occurrence || occurrence.remaining_seconds === null) return null;
  const left = durationLabel(occurrence.remaining_seconds, tr);
  return tr(`เหลือ ${left}`, `${left} left`);
}
