"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/Dialog";
import { canvasDraftErrors, canvasRequestFor, draftFromCanvas, type ScreenCanvas } from "../channels/canvas-output";
import { CanvasOutputFields } from "../channels/components/CanvasOutputSection";
import { setDeviceCanvasOutput } from "./actions";
import type { FleetDevice } from "./device-state";

/** Sets where one device draws its Canvas, from All devices. Same picker as the Channel editor, without a Canvas size. */
export function CanvasOutputDialog({ device, canvas }: { device: FleetDevice; canvas: ScreenCanvas }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState(() => draftFromCanvas(canvas));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const errors = canvasDraftErrors(draft);
  const hasErrors = Object.keys(errors).length > 0;

  const openChange = (next: boolean) => {
    if (isSaving) return;
    if (next) {
      setDraft(draftFromCanvas(canvas));
      setError(null);
    }
    setIsOpen(next);
  };

  async function save() {
    setIsSaving(true);
    setError(null);
    const result = await setDeviceCanvasOutput(device.id, device.tenant_id, canvasRequestFor(canvas, draft));
    setIsSaving(false);
    if ("error" in result) {
      setError(result.error);
      return;
    }
    setIsOpen(false);
    router.refresh();
  }

  return (
    <Dialog open={isOpen} onOpenChange={openChange}>
      <DialogTrigger asChild>
        <button type="button" className="cursor-pointer text-xs text-primary underline underline-offset-2 hover:text-foreground">
          Change
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Canvas output · {device.name}</DialogTitle>
          <DialogDescription>
            Choose which display of this Player the Canvas starts on.
          </DialogDescription>
        </DialogHeader>
        <CanvasOutputFields
          canvas={canvas}
          draft={draft}
          errors={errors}
          isNewPlayer={false}
          canvasSize={null}
          disabled={isSaving}
          onChange={setDraft}
        />
        {error && <p role="alert" className="text-sm text-error">{error}</p>}
        <DialogFooter>
          <Button variant="outline" disabled={isSaving} onClick={() => openChange(false)}>Cancel</Button>
          <Button disabled={isSaving || hasErrors} onClick={() => void save()}>{isSaving ? "Saving…" : "Save"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
