import { trFor } from "@/features/media-workspace/publications/delivery-copy";
import { useAppLocale } from "@/lib/use-app-locale";
import { Checkbox } from "@/components/ui/lovable/checkbox";

export function GeometryMismatchWarning({
  id,
  warning,
  confirmed,
  onConfirmChange,
}: {
  id: string;
  warning: string;
  confirmed: boolean;
  onConfirmChange: (confirmed: boolean) => void;
}) {
  const tr = trFor(useAppLocale());

  return (
    <div role="alert" className="rounded-lg border border-warning/30 bg-warning-muted p-3 text-sm text-foreground">
      <p className="font-semibold text-warning">{tr("การแสดงผลของ Player ไม่ตรงกับ Channel นี้", "Player display does not match this Channel")}</p>
      <p className="mt-1">{warning}</p>
      <div className="mt-3 flex items-start gap-2">
        <Checkbox
          id={id}
          checked={confirmed}
          onCheckedChange={(value) => onConfirmChange(value === true)}
          className="mt-0.5"
        />
        <label htmlFor={id} className="cursor-pointer">
          {tr("รับทราบว่าไม่ตรงกัน และต้องการทำต่อ", "I understand the mismatch and want to continue.")}
        </label>
      </div>
    </div>
  );
}
