import type { ScheduleConflict } from "./types/index.ts";

/** What a screen does while this Program and another one overlap (ADR 0068). */
export type OverlapKind = "loses" | "latest-only" | "shares" | "wins";

const COPY: Record<OverlapKind, { effect: string; fix: string }> = {
  loses: {
    effect: "Program นี้จะไม่ได้เล่นช่วงที่เวลาทับกัน เพราะอีก Program ความสำคัญสูงกว่า",
    fix: "ถ้าอยากให้ Program นี้ได้เล่น ให้เปลี่ยนเวลาหรือเพิ่มความสำคัญ",
  },
  "latest-only": {
    effect: "จอจะเล่นเฉพาะ Program ที่เผยแพร่ล่าสุด เพราะ Layout เล่นสลับกับ Program อื่นไม่ได้",
    fix: "ถ้าอยากให้ได้เล่นทั้งคู่ ให้เปลี่ยนเวลา",
  },
  shares: {
    effect: "จอจะเล่นสลับกัน เพราะความสำคัญเท่ากัน",
    fix: "ถ้าไม่อยากให้สลับกัน ให้เปลี่ยนเวลาหรือเพิ่มความสำคัญ",
  },
  wins: {
    effect: "จอจะเล่น Program นี้แทน เพราะความสำคัญสูงกว่า",
    fix: "ถ้าอยากให้อีก Program ได้เล่นด้วย ให้เปลี่ยนเวลาหรือลดความสำคัญ",
  },
};

const ORDER: OverlapKind[] = ["loses", "latest-only", "shares", "wins"];

export type OverlapGroup = { kind: OverlapKind; effect: string; fix: string; conflicts: ScheduleConflict[] };

export function overlapKind(conflict: ScheduleConflict): OverlapKind {
  if (conflict.would_be_suppressed) return "loses";
  if (conflict.would_suppress) return "wins";
  return conflict.blocks ? "latest-only" : "shares";
}

export const overlapEffect = (kind: OverlapKind) => COPY[kind].effect;

/** The overlaps grouped by what the screen will do, the one that stops this Program first. */
export function overlapGroups(conflicts: readonly ScheduleConflict[]): OverlapGroup[] {
  return ORDER.flatMap((kind) => {
    const members = conflicts.filter((conflict) => overlapKind(conflict) === kind);
    return members.length > 0 ? [{ kind, ...COPY[kind], conflicts: members }] : [];
  });
}
