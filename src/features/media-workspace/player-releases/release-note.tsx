import { Label } from "@/components/ui/lovable/label";
import { Textarea } from "@/components/ui/lovable/textarea";
import { cn } from "@/lib/utils";

/** The same limit as Core (Thunder_Core ADR 0043 decision 1). */
const MAX_LENGTH = 500;

/** What our team wrote about a version (ADR 0145 decision 7). Nothing when nobody wrote anything. */
export function ReleaseNote({ text, className }: { text: string | null | undefined; className?: string }) {
  if (!text) return null;
  return <p className={cn("max-w-prose text-sm break-words whitespace-pre-line text-muted-foreground", className)}>{text}</p>;
}

/** The count shows when a pasted text was cut at the limit. */
export function ReleaseNoteField({ id, value, isDisabled, onChange }: {
  id: string;
  value: string;
  isDisabled: boolean;
  onChange: (text: string) => void;
}) {
  return (
    <div className="grid w-full gap-2">
      <Label htmlFor={id}>รายละเอียด (ไม่บังคับ)</Label>
      <Textarea
        id={id}
        value={value}
        rows={4}
        maxLength={MAX_LENGTH}
        disabled={isDisabled}
        aria-describedby={`${id}-hint`}
        onChange={(event) => onChange(event.target.value)}
      />
      <p id={`${id}-hint`} className="flex justify-between gap-3 text-xs text-muted-foreground">
        <span>เวอร์ชันนี้แก้หรือเพิ่มอะไร เห็นเฉพาะทีมเรา ไม่ส่งไปที่เครื่อง</span>
        <span>{value.length}/{MAX_LENGTH}</span>
      </p>
    </div>
  );
}
