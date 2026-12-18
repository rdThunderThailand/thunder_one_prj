import type { ScheduleConflict } from "./types/index.ts";

/** What a screen does while this Program and another one overlap (ADR 0068). */
export type OverlapKind = "loses" | "latest-only" | "shares" | "wins";

// `effect` follows its subject: "จอ", or the screens it happens on when that is not all of them.
const COPY: Record<Exclude<OverlapKind, "loses">, { effect: string; fix: string }> = {
  "latest-only": {
    effect: "จะเล่นเฉพาะ Program ที่เผยแพร่ล่าสุด เพราะ Layout เล่นสลับกับ Program อื่นไม่ได้",
    fix: "ถ้าอยากให้ได้เล่นทั้งคู่ ให้เปลี่ยนเวลา",
  },
  shares: {
    effect: "จะเล่นสลับกัน เพราะความสำคัญเท่ากัน",
    fix: "ถ้าไม่อยากให้สลับกัน ให้เปลี่ยนเวลาหรือเพิ่มความสำคัญ",
  },
  wins: {
    effect: "จะเล่น Program นี้แทน เพราะความสำคัญสูงกว่า",
    fix: "ถ้าอยากให้อีก Program ได้เล่นด้วย ให้เปลี่ยนเวลาหรือลดความสำคัญ",
  },
};

export const LOSES_FIX = "ถ้าอยากให้ Program นี้ได้เล่น ให้เปลี่ยนเวลาหรือเพิ่มความสำคัญ";

export const OVERLAP_ORDER: OverlapKind[] = ["loses", "latest-only", "shares", "wins"];

export type OverlapGroup = {
  kind: OverlapKind;
  conflicts: ScheduleConflict[];
  /** The screens it happens on; null when that is every picked screen, or not known. */
  place: string | null;
  /** The more important Programs, named only when the group also lists Programs that do not play either. */
  by: string | null;
};

/** When this Program does not play: all of its time, the same hours every day, or neither is certain. */
export type LostTime = { isAll: boolean; hours: string | null };
export const NO_TIME: LostTime = { isAll: false, hours: null };

/** Core still lists a Program that ended by itself: its stored status stays "active". */
export const hasEnded = ({ ends_at }: Pick<ScheduleConflict, "ends_at">, now: Date = new Date()): boolean =>
  ends_at !== null && Date.parse(ends_at) <= now.getTime();

export function overlapKind(conflict: ScheduleConflict): OverlapKind {
  if (conflict.would_be_suppressed) return "loses";
  if (conflict.would_suppress) return "wins";
  return conflict.blocks ? "latest-only" : "shares";
}

export function overlapEffect({ kind, place, by }: Pick<OverlapGroup, "kind" | "place" | "by">, time: LostTime): string {
  if (kind !== "loses") return `${place ? `${place} ` : "จอ"}${COPY[kind].effect}`;
  const because = `เพราะ${by ? ` ${by}` : "อีก Program"} ความสำคัญสูงกว่า`;
  const where = place ? `บน ${place} ` : "";
  if (time.isAll && !place) return `Program นี้จะไม่ได้เล่นเลย ${because}`;
  if (time.hours && !time.isAll) return `${time.hours} Program นี้จะไม่ได้เล่น${where || " "}${because}`;
  return `Program นี้จะไม่ได้เล่น${where}ช่วงที่เวลาทับกัน ${because}`;
}

export const overlapFix = (kind: OverlapKind) => (kind === "loses" ? LOSES_FIX : COPY[kind].fix);

const NAMES_SHOWN = 3;

export function shortNames(names: readonly string[], unit: string): string {
  const more = names.length > NAMES_SHOWN ? ` และอีก ${names.length - NAMES_SHOWN} ${unit}` : "";
  return `${names.slice(0, NAMES_SHOWN).join(", ")}${more}`;
}
