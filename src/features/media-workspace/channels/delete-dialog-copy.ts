import type { ChannelDeleteMode, ChannelDetail } from "./types/index.ts";
import type { Tr } from "../../../lib/shell-tr.ts";

const english: Tr = (_, en) => en;

/**
 * The delete dialog's advisory lines before "This can't be undone." (ADR 0122 rule 20). Core decides
 * the mode when Delete is confirmed, so this only says what is likely. `null` detail (still loading,
 * or the read failed) gets the no-history text.
 */
export function deleteDialogLines(
  detail: Pick<ChannelDetail, "draft_programs" | "has_history"> | null,
  playerName: string | null,
  tr: Tr = english,
): string[] {
  const lines = playerName ? [tr(`${playerName} จะว่างให้ Channel อื่นใช้`, `${playerName} becomes available for another Channel.`)] : [];
  if (!detail?.has_history) return lines;
  if (detail.draft_programs.length > 0) {
    const names = detail.draft_programs.map((program) => program.name).join(", ");
    lines.push(tr(`Program ฉบับร่างเหล่านี้จะไม่มี Channel นี้แล้ว: ${names}`, `These Draft Programs lose this Channel: ${names}.`));
  }
  lines.push(tr("Program ที่ผ่านมาและ Playback Proof ยังเก็บชื่อไว้ พร้อมบอกว่าลบแล้ว", "Past Programs and Playback Proof keep its name, marked deleted."));
  return lines;
}

/** The success toast follows the mode Core returned; a Core that sends none gets the phase-1 text. */
export function deleteSuccessMessage(mode: ChannelDeleteMode | undefined, playerName: string | null, tr: Tr = english): string {
  const base = playerName
    ? tr(`ลบ Channel แล้ว ${playerName} ว่างแล้ว`, `Channel deleted — ${playerName} is free`)
    : tr("ลบ Channel แล้ว", "Channel deleted");
  return mode === "tombstoned" ? tr(`${base} ประวัติยังเก็บไว้`, `${base}. Its history is kept.`) : base;
}
