import { SpeakerOffIcon, SpeakerOnIcon } from "@/components/ui/icons";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../delivery-copy";

/** The Audio checkbox of a YouTube live Program: ticked = the screen plays its sound. */
export function ProgramSoundField({ isMuted, disabled, onChange }: { isMuted: boolean; disabled?: boolean; onChange: (isMuted: boolean) => void }) {
  const tr = trFor(useAppLocale());
  const Icon = isMuted ? SpeakerOffIcon : SpeakerOnIcon;
  return (
    <div>
      <label className={`flex items-center gap-2 text-sm text-foreground ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}>
        <input
          type="checkbox"
          checked={!isMuted}
          disabled={disabled}
          onChange={(event) => onChange(!event.target.checked)}
          className="h-4 w-4 accent-primary"
        />
        {tr("เสียง", "Audio")}
        <Icon className={`h-4 w-4 ${isMuted ? "text-muted-foreground" : "text-primary"}`} />
      </label>
      <p className="mt-1 text-xs text-muted-foreground">{isMuted ? tr("จอเล่นแบบปิดเสียง", "Screens play muted") : tr("จอเล่นแบบมีเสียง", "Screens play with sound")}</p>
    </div>
  );
}
