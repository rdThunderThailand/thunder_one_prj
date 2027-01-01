"use client";

import { useState } from "react";
import { useAppLocale } from "@/lib/use-app-locale";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/Dialog";
import { setPlaylistPlayMode } from "@/features/media-workspace/playlists";
import { trFor } from "../../delivery-copy";
import { DEFAULT_TIMEZONE, utcToZonedParts } from "../../schedule";
import {
  applyPreset,
  draftToSchedule,
  presetOf,
  scheduleToDraft,
  validateDraftNow,
  type ScheduleDraft,
} from "../../schedule-preset";
import type { PublicationSchedule } from "../../types";
import { PlaybackPatternField, type PatternChoice } from "./schedule/PlaybackPatternField";
import { SchedulePresetList } from "./schedule/SchedulePresetList";
import { ScheduleConfigFields } from "./schedule/ScheduleConfigFields";
import { SchedulePreviewPane } from "./schedule/SchedulePreviewPane";

export function EditScheduleModal({
  schedule,
  initialDraft,
  playlistId,
  hidePlaybackPattern = false,
  showDateRangeCalendar = false,
  isStartLocked = false,
  programName,
  onClose,
  onApply,
}: {
  schedule: PublicationSchedule | null;
  /** The Create wizard's own draft; takes the place of `schedule` so an invalid draft keeps its values. */
  initialDraft?: ScheduleDraft;
  /** The bound Playlist; null for a Layout / media Program (Playback Pattern disabled). */
  playlistId: string | null;
  /** The wizard changes the Playlist's pattern in its own How to Play box (ADR 0083). */
  hidePlaybackPattern?: boolean;
  /** Edit page only; the Create wizard retains its current date fields. */
  showDateRangeCalendar?: boolean;
  /** Edit page of a Live / Publishing Program: only the end stays editable (ADR 0090). */
  isStartLocked?: boolean;
  programName: string;
  onClose: () => void;
  onApply: (schedule: PublicationSchedule) => void;
}) {
  const tr = trFor(useAppLocale());
  const timezone = initialDraft?.timezone || schedule?.timezone || DEFAULT_TIMEZONE;
  const [today] = useState(() => utcToZonedParts(new Date().toISOString(), timezone).date);
  const [draft, setDraft] = useState<ScheduleDraft>(() => initialDraft ?? scheduleToDraft(schedule, today, timezone));
  const [pattern, setPattern] = useState<PatternChoice | null>(null);
  const [busy, setBusy] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);

  const preset = presetOf(draft);
  const errors = validateDraftNow(draft, isStartLocked, tr);
  const hasErrors = Object.keys(errors).length > 0;
  const update = (change: Partial<ScheduleDraft>) => setDraft((current) => ({ ...current, ...change }));

  const apply = async () => {
    setApplyError(null);
    if (!hidePlaybackPattern && playlistId && pattern && pattern.selected !== pattern.original) {
      setBusy(true);
      try {
        await setPlaylistPlayMode(playlistId, pattern.selected);
      } catch {
        setBusy(false);
        return setApplyError(
          tr(
            "บันทึกรูปแบบการเล่นของ Playlist ไม่สำเร็จ ยังไม่ได้ใช้เวลาที่ตั้ง ลองอีกครั้ง",
            "Could not save the Playlist's playback pattern. The schedule was not applied — try again.",
          ),
        );
      }
      setBusy(false);
    }
    onApply(draftToSchedule(draft));
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && !busy && onClose()}
    >
      <DialogContent className="max-h-[92vh] max-w-6xl gap-0 overflow-y-auto p-0">
        <DialogHeader className="border-b border-border px-6 py-4">
          <DialogTitle>{tr("แก้ไขเวลา", "Edit Schedule")}</DialogTitle>
          <DialogDescription>{tr("กำหนดช่วงเวลาออกอากาศของ Program นี้", "Set when this Program airs")}</DialogDescription>
        </DialogHeader>
        <div className="grid lg:grid-cols-[14rem_minmax(0,1fr)_22rem]">
          <fieldset
            disabled={isStartLocked}
            className="contents"
          >
            <SchedulePresetList
              value={preset}
              className="border-b border-border p-4 lg:border-b-0 lg:border-r"
              onSelect={(next) => setDraft(applyPreset(draft, next, today))}
            />
          </fieldset>
          <div className="flex flex-col gap-6 border-b border-border p-5 lg:border-b-0 lg:border-r">
            <p className="text-sm font-semibold text-foreground">{tr("ตั้งค่าเวลาเล่น", "Schedule Configuration")}</p>
            {isStartLocked && (
              <p className="rounded-lg bg-info-muted px-3 py-2 text-xs text-info">
                {tr(
                  "Program นี้กำลังออกอากาศ — แก้ได้เฉพาะวันและเวลาสิ้นสุด ถ้าต้องการเปลี่ยนรูปแบบให้สร้าง Program ใหม่",
                  "This Program is on air. Only the end date and time can change. To change the pattern, create a new Program.",
                )}
              </p>
            )}
            <ScheduleConfigFields
              draft={draft}
              errors={errors}
              today={today}
              isDateRange={preset === "date-range"}
              showDateRangeCalendar={showDateRangeCalendar}
              isStartLocked={isStartLocked}
              onChange={update}
            />
            {!hidePlaybackPattern && (
              <PlaybackPatternField
                playlistId={playlistId}
                choice={pattern}
                onChange={setPattern}
              />
            )}
          </div>
          <div className="p-5">
            <SchedulePreviewPane
              draft={draft}
              today={today}
              programName={programName}
            />
          </div>
        </div>
        <DialogFooter className="items-center border-t border-border px-6 py-4">
          {applyError && (
            <p
              role="alert"
              className="mr-auto text-sm text-error"
            >
              {applyError}
            </p>
          )}
          <Button
            variant="outline"
            disabled={busy}
            onClick={onClose}
          >
            {tr("ยกเลิก", "Cancel")}
          </Button>
          <Button
            disabled={hasErrors || busy}
            onClick={apply}
          >
            {busy ? tr("กำลังบันทึก…", "Saving…") : tr("ใช้เวลาที่ตั้ง", "Apply Schedule")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
