import type { ReactNode } from "react";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../delivery-copy";

interface FieldWrapperProps {
  label: string;
  required?: boolean;
  optional?: boolean;
  error?: string;
  children: ReactNode;
}

export function FieldWrapper({ label, required, optional, error, children }: FieldWrapperProps) {
  const tr = trFor(useAppLocale());
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-muted-foreground">
        {label} {required && <span className="text-error">*</span>}
        {optional && <span className="text-muted-foreground">{tr("(ไม่บังคับ)", "(Optional)")}</span>}
      </label>
      {children}
      {error && <p className="text-xs font-medium text-error">{error}</p>}
    </div>
  );
}
