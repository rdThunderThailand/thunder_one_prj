"use client";

import type { ReactNode } from "react";
import { ChevronDownIcon, ChevronUpIcon, MinusIcon, PlusIcon } from "@/components/ui/icons";
import { Input } from "@/components/ui/Input";
import { Checkbox } from "@/components/ui/lovable/checkbox";
import { MAX_ADD_QUANTITY, parseCount, type AddPlacementDraft } from "../add-placement";
import { RemoveOnField } from "./RemoveOnField";

/** Add Item's Advanced section: off = one copy at the end, on = choose the spot, the number of copies and
 *  one Remove on time for everything added. Capped at half the drawer so the media list keeps room to scroll. */
export function AddItemPlacement({
  titles,
  pickedCount,
  draft,
  onDraft,
}: {
  /** The Playlist's rows, in order. */
  titles: string[];
  pickedCount: number;
  /** null = Advanced is off. */
  draft: AddPlacementDraft | null;
  onDraft: (draft: AddPlacementDraft | null) => void;
}) {
  const end = titles.length + 1;
  return (
    <div className="flex max-h-1/2 shrink-0 flex-col gap-2.5 overflow-y-auto border-t border-border bg-surface-subtle px-4 py-3">
      <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-foreground">
        <Checkbox
          checked={draft !== null}
          onCheckedChange={(checked) => onDraft(checked === true ? { position: String(end), quantity: "1" } : null)}
        />
        Advanced: ลำดับ จำนวน และเวลานำออก
      </label>
      {draft && <PlacementFields titles={titles} pickedCount={pickedCount} draft={draft} onDraft={onDraft} />}
    </div>
  );
}

function PlacementFields({
  titles,
  pickedCount,
  draft,
  onDraft,
}: {
  titles: string[];
  pickedCount: number;
  draft: AddPlacementDraft;
  onDraft: (draft: AddPlacementDraft) => void;
}) {
  const end = titles.length + 1;
  const position = parseCount(draft.position, end);
  const quantity = parseCount(draft.quantity, MAX_ADD_QUANTITY);
  const total = pickedCount * (quantity ?? 0);
  const positionHint = position === end ? `ต่อท้าย (ใส่ได้ 1–${end})` : `ใส่ได้ 1–${end}`;

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <NumberField
          id="add-item-position"
          label="ลำดับใน Playlist"
          value={draft.position}
          max={end}
          hint={positionHint}
          error={position === null ? `ใส่ได้เฉพาะ 1 ถึง ${end}` : null}
          less={{ label: "ขึ้นไปลำดับก่อนหน้า", icon: <ChevronUpIcon className="h-4 w-4" /> }}
          more={{ label: "ลงไปลำดับถัดไป", icon: <ChevronDownIcon className="h-4 w-4" /> }}
          onChange={(value) => onDraft({ ...draft, position: value })}
        />
        <NumberField
          id="add-item-quantity"
          label="จำนวนรายการ (Quantity)"
          value={draft.quantity}
          max={MAX_ADD_QUANTITY}
          hint="จำนวนซ้ำต่อ 1 สื่อ"
          error={quantity === null ? `ใส่ได้เฉพาะ 1 ถึง ${MAX_ADD_QUANTITY}` : null}
          less={{ label: "ลดจำนวน", icon: <MinusIcon className="h-4 w-4" /> }}
          more={{ label: "เพิ่มจำนวน", icon: <PlusIcon className="h-4 w-4" /> }}
          onChange={(value) => onDraft({ ...draft, quantity: value })}
        />
      </div>
      {position !== null && (
        <div aria-live="polite" className="flex flex-col gap-1">
          <p className="text-xs text-muted-foreground">
            {total === 0
              ? "สื่อที่เลือกจะอยู่ตรงนี้"
              : `จะเพิ่ม ${total} รายการ ที่ลำดับ ${position}${total > 1 ? `–${position + total - 1}` : ""}`}
            {pickedCount > 1 && (quantity ?? 1) > 1 && " เรียงสลับกันตามลำดับที่เลือก"}
          </p>
          <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs">
            <Neighbour side="หลัง" title={titles[position - 2]} number={position - 1} none="(เป็นรายการแรกสุด)" />
            <Neighbour
              side="ก่อน"
              title={titles[position - 1]}
              number={position}
              none="(เป็นรายการท้ายสุด)"
              note={total > 0 ? `→ เลื่อนเป็น #${position + total}` : undefined}
            />
          </div>
        </div>
      )}
      <div className="border-t border-border pt-3">
        <RemoveOnField
          batchCount={total}
          removeAt={draft.removeAt}
          onChange={(removeAt) => onDraft({ ...draft, removeAt })}
        />
      </div>
    </>
  );
}

/** The row right above or below the spot; no `title` = the spot is at that end of the Playlist. */
function Neighbour({ side, title, number, none, note }: { side: string; title?: string; number: number; none: string; note?: string }) {
  return (
    <p className="flex gap-2">
      <span className="w-7 shrink-0 text-muted-foreground">{side}</span>
      <span className="truncate font-semibold text-foreground">{title === undefined ? "ไม่มี" : `#${number} ${title}`}</span>
      <span className="shrink-0 text-muted-foreground">{title === undefined ? none : note}</span>
    </p>
  );
}

type StepButton = { label: string; icon: ReactNode };

function NumberField({
  id,
  label,
  value,
  max,
  hint,
  error,
  less,
  more,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  max: number;
  hint: string;
  error: string | null;
  less: StepButton;
  more: StepButton;
  onChange: (value: string) => void;
}) {
  const step = (by: number) => onChange(String(Math.min(max, Math.max(1, (Number.parseInt(value, 10) || 1) + by))));
  const buttonClass =
    "grid h-full w-9 shrink-0 place-items-center text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:bg-muted focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40";
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="text-xs font-medium text-foreground">
        {label}
      </label>
      <div
        className={`flex h-10 items-center overflow-hidden rounded-lg border bg-card focus-within:ring-2 ${
          error ? "border-error focus-within:ring-error/30" : "border-border focus-within:border-primary focus-within:ring-primary/30"
        }`}
      >
        <button type="button" aria-label={less.label} title={less.label} disabled={value === "1"} onClick={() => step(-1)} className={buttonClass}>
          {less.icon}
        </button>
        <Input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          value={value}
          onChange={(event) => onChange(event.target.value.trim())}
          aria-invalid={error !== null}
          aria-describedby={`${id}-hint`}
          className="h-full min-w-0 rounded-none border-0 bg-transparent px-0 text-center font-semibold focus:ring-0"
        />
        <button type="button" aria-label={more.label} title={more.label} disabled={value === String(max)} onClick={() => step(1)} className={buttonClass}>
          {more.icon}
        </button>
      </div>
      <p id={`${id}-hint`} className={`text-xs ${error ? "text-error" : "text-muted-foreground"}`}>
        {error ?? hint}
      </p>
    </div>
  );
}
