"use client";

import { useState } from "react";
import { TransferIcon } from "@/components/ui/icons";
import { trFor } from "@/features/media-workspace/publications/delivery-copy";
import { DISPLAY_RESOLUTIONS, isDisplayResolution } from "@/lib/display-resolution";
import { useAppLocale } from "@/lib/use-app-locale";
import { resolutionError, screenSizeFor, withAutoMappedScreens, type CreateChannelDraft } from "../create-wizard-state";
import type { ChannelPlayerCandidate } from "../player-candidates";

const PRESET_NAME: Record<(typeof DISPLAY_RESOLUTIONS)[number]["value"], [th: string, en: string]> = {
  "1920x1080": ["Full HD", "Full HD"],
  "1080x1920": ["Full HD แนวตั้ง", "Full HD portrait"],
  "3840x2160": ["4K", "4K"],
  "1280x720": ["HD", "HD"],
};

/** The Resolution select plus width × height when the operator sets their own size. */
export function ResolutionField({
  draft,
  player,
  allowNotSet = false,
  fieldClasses,
  onChange,
}: {
  draft: CreateChannelDraft;
  player: Pick<ChannelPlayerCandidate, "resolution"> | null;
  /** "Not set" is offered only while the saved Channel has no resolution. */
  allowNotSet?: boolean;
  fieldClasses: string;
  onChange: (next: CreateChannelDraft) => void;
}) {
  const tr = trFor(useAppLocale());
  const multi = draft.displayMode === "multi";
  const size = screenSizeFor(draft);
  // Kept apart from the value: typing a size that equals a preset must not close the fields.
  const [customOpen, setCustomOpen] = useState(false);
  const custom = customOpen || (size !== "" && !isDisplayResolution(size));
  const [width = "", height = ""] = size.split("x");
  const error = resolutionError(draft);
  const playerSize = multi ? null : player?.resolution;

  const setSize = (screenResolution: string) => onChange(withAutoMappedScreens({ ...draft, screenResolution }));
  const setCustomSize = (nextWidth: string, nextHeight: string) => {
    setCustomOpen(true);
    setSize(`${nextWidth}x${nextHeight}`);
  };
  const digits = (value: string) => value.replace(/\D/g, "").slice(0, 5);

  return (
    <div className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-muted-foreground">
      <label htmlFor="channel-resolution">
        {multi ? tr("ความละเอียดต่อจอ", "Screen Resolution") : tr("ความละเอียด", "Resolution")}
      </label>
      <select
        id="channel-resolution"
        value={custom ? "custom" : size}
        onChange={(event) => {
          const picked = event.target.value;
          setCustomOpen(picked === "custom");
          setSize(picked === "custom" ? size || "x" : picked);
        }}
        className={fieldClasses}
      >
        {allowNotSet && !multi && <option value="">{tr("ยังไม่ได้ตั้ง", "Not set")}</option>}
        {DISPLAY_RESOLUTIONS.map((preset) => (
          <option key={preset.value} value={preset.value}>
            {`${preset.width} × ${preset.height} (${tr(...PRESET_NAME[preset.value])})`}
          </option>
        ))}
        <option value="custom">{tr("กำหนดเอง…", "Custom…")}</option>
      </select>

      {custom && (
        <>
          <div className="mt-1.5 flex items-end gap-2">
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs">
              {tr("กว้าง (px)", "Width (px)")}
              <input
                inputMode="numeric"
                value={width}
                onChange={(event) => setCustomSize(digits(event.target.value), height)}
                aria-invalid={error === "range" || error === "total"}
                aria-describedby="channel-resolution-error"
                className={fieldClasses}
              />
            </label>
            <span aria-hidden="true" className="pb-2.5">×</span>
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs">
              {tr("สูง (px)", "Height (px)")}
              <input
                inputMode="numeric"
                value={height}
                onChange={(event) => setCustomSize(width, digits(event.target.value))}
                aria-invalid={error === "range" || error === "total"}
                aria-describedby="channel-resolution-error"
                className={fieldClasses}
              />
            </label>
            <button
              type="button"
              onClick={() => setCustomSize(height, width)}
              aria-label={tr("สลับกว้างกับสูง", "Swap width and height")}
              title={tr("สลับกว้างกับสูง", "Swap width and height")}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              <TransferIcon className="h-4 w-4" />
            </button>
          </div>
          <p id="channel-resolution-error" aria-live="polite" className="text-xs text-error empty:hidden">
            {error === "range" && tr("กว้างและสูงต้องอยู่ระหว่าง 10–99999", "Width and height must each be 10–99999.")}
            {error === "total" && tr("ความละเอียดรวมต้องไม่เกิน 99999 ต่อด้าน", "Total resolution must be 99999 or less per side.")}
          </p>
          {playerSize && playerSize !== size && (
            <button
              type="button"
              onClick={() => setSize(playerSize)}
              className="min-h-8 self-start rounded text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              {`${tr("ใช้ความละเอียดจาก Player", "Use Player size")}: ${playerSize.replace("x", " × ")}`}
            </button>
          )}
        </>
      )}
    </div>
  );
}

/** Total Resolution's text: the canvas, "Not set", or a dash while a custom size is unfinished. */
export function TotalResolution({ draft, canvas }: { draft: CreateChannelDraft; canvas: string }) {
  const tr = trFor(useAppLocale());
  if (canvas) return canvas.replace("x", " × ");
  return screenSizeFor(draft) === "" ? tr("ยังไม่ได้ตั้ง", "Not set") : "—";
}
