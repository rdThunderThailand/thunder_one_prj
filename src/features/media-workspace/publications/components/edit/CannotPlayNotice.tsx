import { Button } from "@/components/ui/Button";
import type { Tr } from "../../delivery-copy";

/** Publish is off because a targeted Channel cannot play this Program's YouTube live. Modelled on `ProblemTargetsNotice`. */
export function CannotPlayNotice({ reason, onFix, tr }: { reason: string; onFix: () => void; tr: Tr }) {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg bg-warning-muted px-4 py-3 text-sm text-warning"
    >
      <span className="min-w-0 wrap-anywhere">{reason}</span>
      <Button
        variant="outline"
        size="sm"
        onClick={onFix}
      >
        {tr("ไปเลือกจอ", "Choose screens")}
      </Button>
    </div>
  );
}
