"use client";

import { useState } from "react";
import { ClockIcon } from "@/components/ui/icons";
import { Checkbox } from "@/components/ui/lovable/checkbox";
import { DatePickerField } from "../../publications/components/edit/schedule/DatePickerField";
import { TimeField } from "../../publications/components/edit/schedule/schedule-field-parts";
import { defaultRemoveAt, formatRemoveFull, formatRemoveShort, futureRemoveAt, removeAtParts, todayBangkok } from "../remove-on";

/** The item's Remove on time (ADR 0139, UI spec §1): same pattern as "Set end date" in the schedule form.
 *  `onChange(undefined)` clears it. Key it by the item so a rejected time does not follow the selection. */
export function RemoveOnField({ removeAt, onChange }: { removeAt: string | undefined; onChange: (removeAt: string | undefined) => void }) {
  const [hasPastError, setHasPastError] = useState(false);
  // Picked once per mount: a stale minimum is harmless, `futureRemoveAt` re-checks on every change.
  const [today] = useState(() => todayBangkok(Date.now()));
  const parts = removeAt ? removeAtParts(removeAt) : null;

  const pick = (date: string, time: string) => {
    const iso = futureRemoveAt(date, time, Date.now());
    setHasPastError(iso === null);
    if (iso) onChange(iso);
  };

  return (
    <div className="flex flex-col gap-3">
      <label className="flex items-center gap-2 text-sm text-foreground">
        <Checkbox
          checked={!!removeAt}
          onCheckedChange={(checked) => {
            setHasPastError(false);
            onChange(checked === true ? defaultRemoveAt(Date.now()) : undefined);
          }}
        />
        Remove on a set date
      </label>
      {parts && (
        <div className="flex flex-col gap-3">
          <DatePickerField
            id="playlist-item-remove-on-date"
            label="Date"
            min={today}
            value={parts.date}
            onChange={(date) => pick(date, parts.time)}
          />
          <TimeField
            id="playlist-item-remove-on-time"
            label="Time"
            value={parts.time}
            onChange={(time) => pick(parts.date, time)}
          />
          {hasPastError && (
            <p
              role="status"
              className="text-xs text-error"
            >
              เวลานี้ผ่านไปแล้ว ยังใช้เวลาเดิมอยู่
            </p>
          )}
          <p className="text-xs text-muted-foreground">เวลาไทย (GMT+7) · ไฟล์ยังอยู่ใน Media Library</p>
        </div>
      )}
    </div>
  );
}

/** One line under a Playlist item: clock and `31 Dec, 18:00`. Neutral on purpose, a planned removal is not a problem. */
export function RemoveOnLine({ removeAt }: { removeAt: string }) {
  // The year only shows when it is not this one, so reading the clock once per row is enough.
  const [now] = useState(() => Date.now());
  const full = `Remove on ${formatRemoveFull(removeAt)}`;
  return (
    <span
      title={full}
      className="flex items-center gap-1 text-ui text-muted-foreground"
    >
      <ClockIcon className="h-3 w-3" />
      <span aria-hidden="true">{formatRemoveShort(removeAt, now)}</span>
      <span className="sr-only">{full}</span>
    </span>
  );
}
