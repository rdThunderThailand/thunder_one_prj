import { Textarea } from "@/components/ui/lovable/textarea";
import { ASSIGN_REASON_MAX } from "../../domain/assignment-assign";

/** PO "Reason / Note": one field, saved to Core `reason` (max 500). `required`: why it is needed, shown while it is empty. */
export function ReasonField({ id, value, onChange, placeholder, required }: {
  id: string; value: string; onChange: (value: string) => void; placeholder: string; required?: string;
}) {
  return (
    <div className="space-y-1">
      <label
        htmlFor={id}
        className="text-xs font-medium text-foreground"
      >
        {required ? (
          <>
            Reason / Note <span aria-hidden="true" className="text-error">*</span>
          </>
        ) : "Reason / Note (optional)"}
      </label>
      <Textarea
        id={id}
        rows={3}
        maxLength={ASSIGN_REASON_MAX}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={required ? `${id}-help ${id}-count` : `${id}-count`}
        aria-required={required ? true : undefined}
      />
      {required && <p id={`${id}-help`} className="text-2xs text-muted-foreground">{value.trim() ? null : required}</p>}
      <p
        id={`${id}-count`}
        className="text-right text-2xs text-muted-foreground"
      >
        {value.length}/{ASSIGN_REASON_MAX}
      </p>
    </div>
  );
}
