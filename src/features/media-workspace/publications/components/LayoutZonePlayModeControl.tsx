"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { classifyApiError } from "@/lib/api/api-error";
import { fetchComposition, setCompositionZones } from "@/features/media-workspace/compositions/services/compositions-api";
import { bindingsFromCompositionZones, toSetZonesPayload, withZonePlayModes } from "@/features/media-workspace/compositions/zone-bindings";
import { fetchAffectedPrograms } from "@/features/media-workspace/publish-changes/publish-changes-api";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../delivery-copy";
import { applyPlaybackPattern } from "../playback-pattern-apply";
import type { ZonePlayback } from "../content-info";
import { lengthText, repeatText } from "../program-text";
import { PlayModeRadios } from "./PlayModeRadios";
import { SharedWriteNote, useSharedWriteConfirm } from "./SharedWriteConfirm";

type PlayMode = ZonePlayback["playMode"];

/** "เล่นแบบไหน" for a Layout Program: every Zone's resolved playback, and a Sequential / Shuffle choice for
 *  the Zones that have content (ADR 0083 §6). One Save writes the Layout's Zone bindings, so it re-counts
 *  the Programs using the Layout and asks first when there are any. */
export function LayoutZonePlayModeControl({
  compositionId,
  zones,
  onLayoutChanged,
}: {
  compositionId: string;
  zones: ZonePlayback[];
  onLayoutChanged?: () => void;
}) {
  const tr = trFor(useAppLocale());
  const [changes, setChanges] = useState<Record<string, PlayMode>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { confirm, dialog } = useSharedWriteConfirm("Layout");
  const sawConflict = useRef(false);

  const modeOf = (zone: ZonePlayback): PlayMode => changes[zone.id] ?? zone.playMode;
  const choose = (zone: ZonePlayback, mode: PlayMode) =>
    setChanges((current) => {
      const next = { ...current };
      if (mode === zone.playMode) delete next[zone.id];
      else next[zone.id] = mode;
      return next;
    });
  const isChanged = Object.keys(changes).length > 0;

  const apply = async () => {
    if (!isChanged || saving) return;
    const id = compositionId;
    const picked = { ...changes };
    setSaving(true);
    setError(null);
    sawConflict.current = false;
    const outcome = await applyPlaybackPattern({
      fetchCount: () => fetchAffectedPrograms("compositions", id).then((affected) => affected.programCount),
      confirm,
      // Re-read at Apply so only the chosen Zones change and the revision is the latest, never the one
      // loaded with the preview: a Layout edited elsewhere meanwhile is not overwritten.
      write: async () => {
        try {
          const detail = await fetchComposition(id);
          const bindings = withZonePlayModes(bindingsFromCompositionZones(detail.zones), picked);
          await setCompositionZones(id, toSetZonesPayload(detail.zones.map((zone) => zone.layout_zone_id), bindings), detail.revision);
        } catch (err) {
          sawConflict.current = classifyApiError(err, tr("บันทึกลำดับการเล่นไม่สำเร็จ ลองอีกครั้ง", "Could not save the play order. Try again.")).kind === "conflict";
          throw err;
        }
      },
    });
    setSaving(false);
    if (outcome.kind === "saved") {
      setChanges({});
      onLayoutChanged?.();
    } else if (outcome.kind === "count-failed") {
      setError(tr("ตรวจสอบ Program ที่ใช้ Layout นี้ไม่สำเร็จ ยังไม่ได้บันทึก ลองอีกครั้ง", "Could not check which Programs use this Layout. Nothing was saved. Try again."));
    } else if (outcome.kind === "save-failed") {
      setError(sawConflict.current ? tr("Layout ถูกแก้ไขจากที่อื่น โหลดข้อมูลใหม่แล้วลองอีกครั้ง", "The Layout was changed somewhere else. The latest version is loaded, so try again.") : tr("บันทึกลำดับการเล่นไม่สำเร็จ ลองอีกครั้ง", "Could not save the play order. Try again."));
      if (sawConflict.current) {
        setChanges({});
        onLayoutChanged?.();
      }
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-3">
        {zones.map((zone) => (
          <li
            key={zone.id}
            className="rounded-xl border border-border p-3 text-sm"
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="min-w-0 truncate font-semibold text-foreground">{zone.name}</span>
              <span className="shrink-0 text-muted-foreground">{zone.seconds > 0 ? lengthText(zone.seconds) : zone.hasContent ? "" : tr("ยังไม่มีสื่อ", "No media yet")}</span>
            </div>
            {zone.hasContent ? (
              <>
                <PlayModeRadios
                  name={`zone-play-mode-${zone.id}`}
                  label={tr(`ลำดับการเล่นของ ${zone.name}`, `Play order of ${zone.name}`)}
                  value={modeOf(zone)}
                  disabled={saving}
                  onChange={(mode) => choose(zone, mode)}
                />
                <p className="text-xs text-muted-foreground">
                  {`${repeatText(zone.repeat, tr)} · ${zone.isMuted ? tr("เสียงปิด", "Sound off") : tr("เสียงเปิด", "Sound on")}`}
                </p>
              </>
            ) : (
              <p className="mt-1 text-xs text-muted-foreground">{tr("ใส่สื่อได้ในหน้า Layout", "Add media on the Layout page")}</p>
            )}
          </li>
        ))}
      </ul>
      {isChanged && <SharedWriteNote subject="Layout" />}
      {error && (
        <p
          role="alert"
          className="text-sm text-error"
        >
          {error}
        </p>
      )}
      {isChanged && (
        <Button
          variant="outline"
          disabled={saving}
          onClick={apply}
        >
          {saving ? tr("กำลังบันทึก…", "Saving…") : tr("บันทึกลง Layout", "Save to the Layout")}
        </Button>
      )}
      {dialog}
    </div>
  );
}
