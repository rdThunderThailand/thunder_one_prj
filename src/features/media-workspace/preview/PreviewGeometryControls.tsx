"use client";

import type { deviceFit } from "@/features/media-workspace/layouts/geometry";
import type { GeometryOption } from "./preview-geometry";

/** The shape selector and its advice. Advisory only, never a block (ADR 0055). */
export function PreviewGeometryControls({ options, selectedId, fit, frameAspectRatio, aspectRatio, isPanel, onSelect }: {
  options: GeometryOption[];
  selectedId: string | undefined;
  fit: ReturnType<typeof deviceFit>;
  frameAspectRatio: string;
  aspectRatio: string;
  isPanel: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="mb-3 space-y-2">
      <label className={`flex flex-wrap items-center gap-2 text-xs ${isPanel ? "text-muted-foreground" : "text-primary-foreground/70"}`}>
        <span>Preview shape</span>
        <select
          value={selectedId ?? ""}
          onChange={(event) => onSelect(event.target.value)}
          className="min-w-0 max-w-full rounded-md border border-border bg-card px-2 py-1 text-xs text-foreground"
        >
          {options.map((option) => (
            <option key={option.id} value={option.id}>{option.label}</option>
          ))}
        </select>
        <span>· frame {frameAspectRatio}</span>
      </label>
      {fit === "unknown" && (
        <p className="rounded-md border border-warning/30 bg-warning-muted px-2.5 py-2 text-xs text-warning" role="status">
          These targets report no screen geometry. Previewing at {frameAspectRatio} from the Layout instead.
        </p>
      )}
      {(fit === "orientation-mismatch" || fit === "aspect-mismatch") && (
        <p className="rounded-md border border-warning/30 bg-warning-muted px-2.5 py-2 text-xs text-warning" role="status">
          This target is a different shape from the Layout ({aspectRatio}). Zones stretch to fill it — check the framing before publishing.
        </p>
      )}
    </div>
  );
}
