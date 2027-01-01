"use client";

import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/Dialog";
import { CameraIcon, ExpandIcon } from "@/components/ui/icons";
import type { Tr } from "@/lib/shell-tr";
import { cn } from "@/lib/utils";
import type { Capture } from "./capture";
import type { Ask } from "./use-channel-captures";

export const askProblem = (ask: Ask | undefined, tr: Tr): string | null => {
  if (ask?.phase === "no-answer") return tr("Player ไม่ตอบ", "The Player did not answer");
  if (ask?.phase === "failed") return tr("ขอภาพไม่สำเร็จ ลองอีกครั้ง", "Could not ask for a picture. Try again");
  return null;
};

export function CaptureRequestButton({ ask, isEnabled, onRequest, tr }: {
  ask: Ask | undefined;
  isEnabled: boolean;
  onRequest: () => void;
  tr: Tr;
}) {
  const isAsking = ask?.phase === "asking";
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={!isEnabled || isAsking || ask?.isCooling}
      onClick={onRequest}
    >
      <CameraIcon />
      {isAsking ? tr("กำลังขอภาพ…", "Asking…") : tr("ขอภาพใหม่", "New picture")}
    </Button>
  );
}

/** The picture, which opens larger, or a grey box saying why there is none. `className` sets the size. */
export function CaptureImage({ capture, emptyText, className, tr }: {
  capture: Capture | null;
  emptyText: string;
  className: string;
  tr: Tr;
}) {
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  const url = capture?.image_url;

  if (!url || url === brokenUrl) {
    return (
      <div className={cn("flex items-center justify-center rounded-lg bg-muted p-1 text-center text-2xs text-muted-foreground", className)}>
        {url ? tr("ยังไม่มีภาพ", "No picture yet") : emptyText}
      </div>
    );
  }
  const alt = tr("ภาพจาก Player", "Picture from the Player");
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label={tr("ขยายภาพจาก Player", "Enlarge the picture from the Player")}
          className={cn("relative block overflow-hidden rounded-lg bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", className)}
        >
          <Image
            src={url}
            alt={alt}
            fill
            unoptimized
            className="object-contain"
            onError={() => setBrokenUrl(url)}
          />
          <span className="absolute bottom-1 right-1 rounded bg-overlay p-0.5 text-primary-foreground">
            <ExpandIcon className="h-3 w-3" />
          </span>
        </button>
      </DialogTrigger>
      <DialogContent
        className="max-w-4xl"
        aria-describedby={undefined}
      >
        <DialogTitle>{alt}</DialogTitle>
        <div className="relative h-[70vh]">
          <Image
            src={url}
            alt={alt}
            fill
            unoptimized
            className="object-contain"
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
