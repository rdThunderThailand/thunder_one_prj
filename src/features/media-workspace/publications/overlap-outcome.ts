import { thai, type Tr } from "./delivery-copy.ts";
import type { ScheduleConflict } from "./types/index.ts";

/** What a screen does while this Program and another one overlap (ADR 0068). */
export type OverlapKind = "loses" | "latest-only" | "shares" | "wins";

type Pair = readonly [th: string, en: string];

// `effect` follows its subject: "จอ" / "The screens", or the screens it happens on when that is not all of them.
const COPY: Record<Exclude<OverlapKind, "loses">, { effect: Pair; fix: Pair }> = {
  "latest-only": {
    effect: [
      "จะเล่นเฉพาะ Program ที่เผยแพร่ล่าสุด เพราะ Layout เล่นสลับกับ Program อื่นไม่ได้",
      "will play only the Program published last, because a Layout cannot take turns with another Program.",
    ],
    fix: ["ถ้าอยากให้ได้เล่นทั้งคู่ ให้เปลี่ยนเวลา", "To play both, change the time."],
  },
  shares: {
    effect: ["จะเล่นสลับกัน เพราะความสำคัญเท่ากัน", "will take turns, because the priority is the same."],
    fix: ["ถ้าไม่อยากให้สลับกัน ให้เปลี่ยนเวลาหรือเพิ่มความสำคัญ", "To avoid taking turns, change the time or raise the priority."],
  },
  wins: {
    effect: ["จะเล่น Program นี้แทน เพราะความสำคัญสูงกว่า", "will play this Program instead, because its priority is higher."],
    fix: ["ถ้าอยากให้อีก Program ได้เล่นด้วย ให้เปลี่ยนเวลาหรือลดความสำคัญ", "To let the other Program play too, change the time or lower the priority."],
  },
};

export const LOSES_FIX: Pair = [
  "ถ้าอยากให้ Program นี้ได้เล่น ให้เปลี่ยนเวลาหรือเพิ่มความสำคัญ",
  "To let this Program play, change its time or raise its priority.",
];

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

export function overlapEffect({ kind, place, by }: Pick<OverlapGroup, "kind" | "place" | "by">, time: LostTime, tr: Tr = thai): string {
  if (kind !== "loses") {
    const [th, en] = COPY[kind].effect;
    return tr(`${place ? `${place} ` : "จอ"}${th}`, `${place ?? "The screens"} ${en}`);
  }
  const because = tr(
    `เพราะ${by ? ` ${by}` : "อีก Program"} ความสำคัญสูงกว่า`,
    by ? `because of ${by} (higher priority).` : "because another Program has a higher priority.",
  );
  const where = place ? tr(`บน ${place} `, ` on ${place}`) : "";
  if (time.isAll && !place) return `${tr("Program นี้จะไม่ได้เล่นเลย", "This Program will not play at all,")} ${because}`;
  if (time.hours && !time.isAll) {
    return tr(`${time.hours} Program นี้จะไม่ได้เล่น${where || " "}${because}`, `${time.hours}: this Program will not play${where}, ${because}`);
  }
  return tr(`Program นี้จะไม่ได้เล่น${where}ช่วงที่เวลาทับกัน ${because}`, `This Program will not play${where} while the times overlap, ${because}`);
}

export const overlapFix = (kind: OverlapKind, tr: Tr = thai): string => tr(...(kind === "loses" ? LOSES_FIX : COPY[kind].fix));

const NAMES_SHOWN = 3;

/** `unit` is the Thai counter; English needs none ("A, B, C and 2 more"). */
export function shortNames(names: readonly string[], unit: string, tr: Tr = thai): string {
  const rest = names.length - NAMES_SHOWN;
  const more = rest > 0 ? tr(` และอีก ${rest} ${unit}`, ` and ${rest} more`) : "";
  return `${names.slice(0, NAMES_SHOWN).join(", ")}${more}`;
}
