export interface PlayerCapabilityLine {
  key: string;
  label: string;
  supported: boolean;
}

/** Core ADR 0020 §8: the publish gate takes only a literal `true`, so this does too. */
export function canPlayYouTubeLive(capabilities: Record<string, unknown> | undefined): boolean {
  return capabilities?.web_v1 === true;
}

/** What a Player can and cannot play, in words. Zones and Video wall appear only when the Player
 *  reported them: an absent key blocks no publish, so it must not read as "cannot". YouTube live
 *  is always listed, because there an absent key does block. Keys unknown to this build are skipped. */
export function playerCapabilityLines(capabilities: Record<string, unknown> | undefined): PlayerCapabilityLine[] {
  const { multi_zone_v1: multiZone, video_wall_v1: videoWall, max_video_zones: videoZones } = capabilities ?? {};
  const lines: PlayerCapabilityLine[] = [];
  if (typeof multiZone === "boolean") {
    const limit = multiZone && typeof videoZones === "number" ? ` (วิดีโอได้ ${videoZones} Zone)` : "";
    lines.push({ key: "multi_zone_v1", label: `หลาย Zone${limit}`, supported: multiZone });
  }
  if (typeof videoWall === "boolean") {
    lines.push({ key: "video_wall_v1", label: "Video wall", supported: videoWall });
  }
  const youTubeLive = canPlayYouTubeLive(capabilities);
  lines.push({
    key: "web_v1",
    label: youTubeLive ? "YouTube live" : "YouTube live — ต้องอัปเดต player",
    supported: youTubeLive,
  });
  return lines;
}
