type SizedZone = { playlist_id: string | null; width: number; height: number; position: number };

/** Zones that can give a Layout Program its cover, best first. Same rule as Core's `publication_cover`
 *  (ADR 0092): the largest Zone whose Playlist has items; ties go to the lower position. */
export function zonesByCoverOrder<Zone extends SizedZone>(zones: Zone[]): (Zone & { playlist_id: string })[] {
  return zones
    .filter((zone): zone is Zone & { playlist_id: string } => zone.playlist_id !== null)
    .sort((a, b) => b.width * b.height - a.width * a.height || a.position - b.position);
}
