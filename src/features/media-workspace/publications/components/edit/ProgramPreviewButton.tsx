"use client";

import { useState } from "react";
import { useAppLocale } from "@/lib/use-app-locale";
import { Button } from "@/components/ui/Button";
import { PlaybackPreviewModal } from "@/features/media-workspace/preview/PlaybackPreviewModal";
import { trFor } from "../../delivery-copy";
import type { ProgramContent } from "../../program-edit";
import { loadProgramStage } from "./load-program-stage";

/** Loads the Program's stage on first click, so opening the Edit page costs no preview fetch. */
export function ProgramPreviewButton({
  content,
  label,
  size,
}: {
  content: ProgramContent;
  label?: string;
  size?: "sm";
}) {
  const tr = trFor(useAppLocale());
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState<Awaited<ReturnType<typeof loadProgramStage>> | null>(null);

  const show = () => {
    if (loaded) return setOpen(true);
    setLoading(true);
    setFailed(false);
    loadProgramStage(content)
      .then((stage) => {
        setLoaded(stage);
        setOpen(true);
      })
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  };

  return (
    <>
      <Button
        variant="outline"
        size={size}
        disabled={loading}
        onClick={show}
        title={failed ? tr("โหลดตัวอย่างไม่สำเร็จ กดเพื่อลองอีกครั้ง", "Preview failed to load — click to retry") : undefined}
      >
        {loading ? tr("กำลังโหลด…", "Loading…") : failed ? tr("ลองดูตัวอย่างอีกครั้ง", "Retry preview") : (label ?? tr("ดูตัวอย่าง", "Preview"))}
      </Button>
      {loaded && (
        <PlaybackPreviewModal
          open={open}
          onClose={() => setOpen(false)}
          zones={loaded.preview.zones}
          assets={loaded.assets}
          aspectRatio={loaded.preview.aspectRatio}
          referenceResolution={loaded.preview.referenceResolution}
          background={loaded.preview.background}
          layoutName={loaded.preview.contentName}
        />
      )}
    </>
  );
}
