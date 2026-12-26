"use client";

import { useState } from "react";
import { Checkbox } from "@/components/ui/lovable/checkbox";
import type { MediaAsset } from "@/types/domain";
import { clipLengthNote, hasCustomDuration, hasUnknownLength } from "../duration";
import type { DraftItem } from "../types";
import { Field } from "./form";

/** How long the item stays on screen. A video follows its clip until Custom is ticked; `onChange(null)` goes back
 *  to the file's own length. Key it by the item so the tick does not follow the selection. */
export function DurationField({
  item,
  asset,
  isVideo,
  onChange,
}: {
  item: DraftItem;
  asset: MediaAsset | undefined;
  isVideo: boolean;
  onChange: (durationSeconds: number | null) => void;
}) {
  // Keeps the field open while the typed number is empty or equals the clip's length.
  const [isOpen, setIsOpen] = useState(false);
  const isUnknown = hasUnknownLength(item, asset);
  const ownLength = asset?.duration_seconds ?? null;
  // A video not loaded yet follows its clip; one whose length is not known has nothing to follow.
  const canFollowClip = isVideo && (!asset || ownLength !== null);
  const isCustom = isOpen || hasCustomDuration(item, asset);
  const isLocked = canFollowClip && !isCustom;

  return (
    <Field label="Duration">
      <div className="flex items-center gap-3">
        <div className="relative min-w-0 flex-1">
          <input
            type="number"
            min={1}
            step={1}
            aria-label="Duration"
            disabled={isLocked}
            value={(isLocked ? ownLength : null) ?? item.durationSeconds ?? ""}
            placeholder={ownLength === null ? undefined : String(ownLength)}
            onChange={(e) => {
              setIsOpen(true);
              onChange(e.target.value === "" ? null : Math.max(1, Math.floor(Number(e.target.value))));
            }}
            aria-invalid={isUnknown || undefined}
            className="h-9 w-full rounded-lg border border-border pl-3 pr-10 text-xs outline-none focus:border-ring disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground aria-invalid:border-error"
          />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">sec</span>
        </div>
        {canFollowClip && (
          <label className="flex shrink-0 items-center gap-2 text-xs text-foreground">
            <Checkbox
              checked={isCustom}
              disabled={!asset}
              aria-label="Custom Duration"
              onCheckedChange={(checked) => {
                setIsOpen(checked === true);
                onChange(checked === true ? (item.durationSeconds ?? ownLength) : null);
              }}
            />
            Custom
          </label>
        )}
      </div>
      {isUnknown && (
        <p className="text-xs text-error">
          {isVideo
            ? "ระบบไม่รู้ความยาวคลิปนี้ ใส่จำนวนวินาทีที่ต้องการให้เล่นก่อนเผยแพร่"
            : "ใส่จำนวนวินาทีที่ต้องการให้แสดงก่อนเผยแพร่"}
        </p>
      )}
      {isVideo && ownLength !== null && (
        <p className="text-xs text-muted-foreground">{clipLengthNote(item.durationSeconds, ownLength)}</p>
      )}
      {!isVideo && item.durationSeconds === null && ownLength !== null && (
        <p className="text-xs text-muted-foreground">{`ถ้าไม่ใส่ จะแสดง ${ownLength} วินาที`}</p>
      )}
    </Field>
  );
}
