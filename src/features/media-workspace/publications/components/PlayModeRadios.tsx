import type { PlayMode } from "@/features/media-workspace/playlists/types";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../delivery-copy";

const OPTIONS: { value: PlayMode; label: readonly [th: string, en: string] }[] = [
  { value: "sequential", label: ["เล่นตามลำดับ", "In order"] },
  { value: "shuffle", label: ["สุ่มลำดับ", "Shuffle"] },
];

export function PlayModeRadios({
  name,
  label,
  value,
  disabled,
  onChange,
}: {
  name: string;
  /** Names the group for screen readers. */
  label: string;
  value: PlayMode;
  disabled: boolean;
  onChange: (mode: PlayMode) => void;
}) {
  const tr = trFor(useAppLocale());
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex flex-wrap gap-x-4"
    >
      {OPTIONS.map((option) => (
        <label
          key={option.value}
          className="flex min-h-8 cursor-pointer items-center gap-2 text-sm text-foreground"
        >
          <input
            type="radio"
            name={name}
            className="h-4 w-4 accent-primary"
            checked={value === option.value}
            disabled={disabled}
            onChange={() => onChange(option.value)}
          />
          {tr(...option.label)}
        </label>
      ))}
    </div>
  );
}
