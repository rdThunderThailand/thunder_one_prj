import { CheckIcon, MinusIcon, XIcon } from "@/components/ui/icons";
import type { SupportLine } from "./device-detail";

const SUPPORT = {
  yes: { Icon: CheckIcon, tone: "text-success", word: "รองรับ" },
  no: { Icon: XIcon, tone: "text-error", word: "ไม่รองรับ" },
  some: { Icon: MinusIcon, tone: "text-warning", word: "รองรับบางเครื่อง" },
} as const;

/** What the devices on a version reported about one feature. `isNamed` shows the feature's name; without it, the answer alone. */
export function SupportMark({ line, isNamed = false }: { line: SupportLine; isNamed?: boolean }) {
  const { Icon, tone, word } = SUPPORT[line.state];
  const answer = line.note ?? word;
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon className={`h-3.5 w-3.5 shrink-0 ${tone}`} aria-hidden />
      {isNamed ? (
        <>
          <span>{line.label}</span>
          <span className={line.note ? "text-muted-foreground" : "sr-only"}>{answer}</span>
        </>
      ) : answer}
    </span>
  );
}
