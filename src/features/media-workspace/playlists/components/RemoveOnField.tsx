"use client";

import { useState } from "react";
import { ClockIcon } from "@/components/ui/icons";
import { Checkbox } from "@/components/ui/lovable/checkbox";
import { DatePickerField } from "../../publications/components/edit/schedule/DatePickerField";
import { TimeField } from "../../publications/components/edit/schedule/schedule-field-parts";
import { defaultRemoveAt, formatRemoveFull, formatRemoveShort, futureRemoveAt, removeAtParts, todayBangkok } from "../remove-on";

/** The item's Remove on time (ADR 0139, UI spec §1): same pattern as "Set end date" in the schedule form.
 *  `onChange(undefined)` clears it. Key it by the item so a rejected time does not follow the selection. */
export function RemoveOnField({
  removeAt,
  batchCount,
  onChange,
}: {
  removeAt: string | undefined;
  /** Add Item only: how many rows get this one time. */
  batchCount?: number;
  onChange: (removeAt: string | undefined) => void;
}) {
  const isBatch = batchCount !== undefined;
  // Both places can be on the page at once.
  const id = isBatch ? "add-item-remove-on" : "playlist-item-remove-on";
  // A pick that is already past stays in the fields, so the hour can be changed before the minute. It is
  // dropped as soon as the saved time moves under it (undo, reload).
  const [pastPick, setPastPick] = useState<{ date: string; time: string; saved: string } | null>(null);
  // Picked once per mount: a stale minimum is harmless, `futureRemoveAt` re-checks on every change.
  const [now] = useState(() => Date.now());
  const rejected = pastPick && pastPick.saved === removeAt ? pastPick : null;
  const parts = rejected ?? (removeAt ? removeAtParts(removeAt) : null);

  const pick = (date: string, time: string) => {
    const iso = futureRemoveAt(date, time, Date.now());
    setPastPick(iso === null && removeAt ? { date, time, saved: removeAt } : null);
    if (iso) onChange(iso);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-sm text-foreground">
          <Checkbox
            checked={!!removeAt}
            onCheckedChange={(checked) => {
              setPastPick(null);
              onChange(checked === true ? defaultRemoveAt(Date.now()) : undefined);
            }}
          />
          Remove on a set date
        </label>
        {isBatch && <span className="text-xs text-muted-foreground">ใช้กับทุกรายการในชุดนี้</span>}
      </div>
      {removeAt && parts && (
        <div className="flex flex-col gap-3">
          <div className={isBatch ? "grid grid-cols-2 gap-3" : "flex flex-col gap-3"}>
            <DatePickerField
              id={`${id}-date`}
              label="Date"
              min={todayBangkok(now)}
              value={parts.date}
              onChange={(date) => pick(date, parts.time)}
            />
            <TimeField
              id={`${id}-time`}
              label="Time"
              value={parts.time}
              onChange={(time) => pick(parts.date, time)}
            />
          </div>
          {rejected && (
            <p
              role="status"
              className="text-xs text-error"
            >
              {`เวลานี้ผ่านไปแล้ว ถ้าไม่เปลี่ยน จะใช้ ${formatRemoveFull(removeAt)} ตามเดิม`}
            </p>
          )}
          <div className="text-xs text-muted-foreground">
            {isBatch && (
              <p
                aria-live="polite"
                className="font-semibold text-foreground"
              >
                {batchSubject(batchCount)} {formatRemoveShort(removeAt, now)}
              </p>
            )}
            <p>
              เวลาไทย (GMT+7)
              {isBatch ? " · " : <br />}
              ออกจาก Playlist นี้เท่านั้น ไฟล์ไม่ถูกลบ
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function batchSubject(count: number): string {
  if (count === 0) return "สื่อที่เลือกจะออกพร้อมกัน";
  return count === 1 ? "รายการนี้จะออก" : `ทั้ง ${count} รายการจะออกพร้อมกัน`;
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
