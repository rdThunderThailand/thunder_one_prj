"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatMonth, monthStart } from "../domain/calendar-dates";
import { CalButton } from "./parts";

export function MonthHeader({
  month,
  today,
  onChange,
}: {
  month: string;
  today: string;
  onChange: (month: string) => void;
}) {
  return (
    <div className="flex h-12 items-center gap-1 pb-1.5 pl-4 pr-2 pt-2.5">
      <h2 className="figma-collapse flex-1" aria-live="polite">
        {formatMonth(month)}
      </h2>
      <CalButton variant="ghost" onClick={() => onChange(today)}>
        วันนี้
      </CalButton>
      <CalButton
        variant="ghost"
        size="icon"
        aria-label="เดือนก่อนหน้า"
        onClick={() => onChange(monthStart(month, -1))}
      >
        <ChevronLeft size={16} strokeWidth={2} aria-hidden />
      </CalButton>
      <CalButton
        variant="ghost"
        size="icon"
        aria-label="เดือนถัดไป"
        onClick={() => onChange(monthStart(month, 1))}
      >
        <ChevronRight size={16} strokeWidth={2} aria-hidden />
      </CalButton>
    </div>
  );
}
