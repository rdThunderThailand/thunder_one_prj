import { CheckIcon } from "@/components/ui/icons";
import { Tag } from "@/components/ui/Tag";

const MODE_TITLE = {
  synchronized: "กลุ่มซิงค์: จอในกลุ่มเล่นตรงจังหวะกัน",
  independent: "กลุ่มแยกเล่น: จอในกลุ่มเล่นของใครของมัน",
} as const;

/** A Group's playback mode as a Tag; `label` overrides the text (Channels rows: name + "· Sync"). */
export function GroupModeTag({ mode, label }: { mode: keyof typeof MODE_TITLE; label: string }) {
  return (
    <Tag
      title={MODE_TITLE[mode]}
      className="max-w-32 shrink-0 truncate"
    >
      {label}
    </Tag>
  );
}

/** The wizard's checkbox look (ticked, or "mixed" for some members). Inside a button it is a display span. */
export function PickBox({ checked, title }: { checked: boolean | "mixed"; title?: string }) {
  return (
    <span
      title={title}
      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 ${
        checked ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"
      }`}
    >
      {checked === "mixed" ? <span className="h-0.5 w-2 rounded bg-primary-foreground" /> : checked && <CheckIcon className="h-3 w-3" />}
    </span>
  );
}
