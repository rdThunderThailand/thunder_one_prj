"use client";

import { useAppLocale } from "@/lib/use-app-locale";
import { trFor, type Tr } from "../../../delivery-copy";
import type { SchedulePreset } from "../../../schedule-preset";

// ADR 0082 §2: the same eight presets in the wizard and here; every stored shape maps onto one.
const presets = (tr: Tr): { id: SchedulePreset; label: string; hint: string }[] => [
  { id: "everyday", label: tr("ทุกวัน", "Every day"), hint: tr("ออกอากาศทุกวัน", "Airs every day") },
  { id: "weekdays", label: tr("วันธรรมดา", "Weekdays"), hint: tr("จันทร์ - ศุกร์", "Mon - Fri") },
  { id: "weekends", label: tr("วันหยุดสุดสัปดาห์", "Weekends"), hint: tr("เสาร์ - อาทิตย์", "Sat - Sun") },
  { id: "date-range", label: tr("ช่วงวันที่", "Date range"), hint: tr("กำหนดช่วงวันที่", "Set a date range") },
  { id: "custom-days", label: tr("กำหนดวันเอง", "Custom days"), hint: tr("เลือกวันเอง", "Pick your own days") },
  { id: "monthly", label: tr("รายเดือน", "Monthly"), hint: tr("วันเดิมทุกเดือน", "Same days every month") },
  { id: "one-time", label: tr("ครั้งเดียวเท่านั้น", "One-time only"), hint: tr("ออกอากาศครั้งเดียว", "Airs once") },
  { id: "continuous", label: tr("ต่อเนื่อง", "Continuous"), hint: tr("ออกอากาศต่อเนื่องไม่หยุด", "Airs without stopping") },
];

function PresetRow({ label, hint, isOn, onClick }: { label: string; hint: string; isOn: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isOn}
      onClick={onClick}
      className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left disabled:cursor-not-allowed disabled:opacity-50 ${
        isOn ? "border-primary bg-primary/5" : "border-border hover:bg-muted"
      }`}
    >
      <span className={`h-4 w-4 shrink-0 rounded-full border-2 ${isOn ? "border-[5px] border-primary" : "border-border"}`} />
      <span>
        <span className="block text-sm font-medium text-foreground">{label}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </span>
    </button>
  );
}

export function SchedulePresetList({
  value,
  className,
  onSelect,
}: {
  value: SchedulePreset | null;
  className?: string;
  onSelect: (preset: SchedulePreset) => void;
}) {
  const tr = trFor(useAppLocale());
  return (
    <div
      role="radiogroup"
      aria-label={tr("รูปแบบเวลา", "Schedule Preset")}
      className={`flex flex-col gap-2 ${className ?? ""}`}
    >
      <p className="text-sm font-semibold text-foreground">{tr("รูปแบบเวลา", "Schedule Preset")}</p>
      {presets(tr).map((p) => (
        <PresetRow
          key={p.id}
          label={p.label}
          hint={p.hint}
          isOn={value === p.id}
          onClick={() => onSelect(p.id)}
        />
      ))}
    </div>
  );
}
