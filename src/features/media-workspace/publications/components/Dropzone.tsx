"use client";

import type { DragEvent, RefObject } from "react";
import { UploadIcon } from "@/components/ui/icons";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../delivery-copy";
import { MAX_UPLOAD_SIZE_LABEL, UPLOAD_ACCEPT_ATTR, uploadAcceptLabel } from "../upload-limits";

export function Dropzone({
  fileInputRef,
  onFileSelected,
  disabled,
  progress,
  error,
}: {
  fileInputRef: RefObject<HTMLInputElement | null>;
  onFileSelected: (file: File) => void;
  disabled: boolean;
  progress: number | null;
  error: string | null;
}) {
  const tr = trFor(useAppLocale());
  const selectFile = (file: File | undefined) => file && !disabled && onFileSelected(file);
  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    selectFile(event.dataTransfer.files[0]);
  };

  return (
    <div
      onDragOver={(event) => event.preventDefault()}
      onDrop={onDrop}
      className="flex min-h-28 flex-col items-center justify-center rounded-xl border border-dashed border-success/30 bg-success-muted p-3 text-center"
    >
      <span className="mb-1.5 grid h-9 w-9 place-items-center rounded-full bg-card text-success shadow-sm ring-1 ring-success/30"><UploadIcon className="h-5 w-5" /></span>
      <p className="text-sm font-semibold text-foreground">{tr("ลากและวางไฟล์ที่นี่ หรือ", "Drag and drop a file here, or")}</p>
      <input
        ref={fileInputRef}
        type="file"
        accept={UPLOAD_ACCEPT_ATTR}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          selectFile(file);
        }}
      />
      <button type="button" onClick={() => fileInputRef.current?.click()} disabled={disabled} className="mt-3 rounded-lg border border-success/30 bg-card px-4 py-2 text-sm font-medium text-success hover:bg-success-muted disabled:opacity-50">
        {progress === null ? tr("อัปโหลดไฟล์จากเครื่อง", "Upload from this computer") : tr(`กำลังอัปโหลด ${progress}%`, `Uploading ${progress}%`)}
      </button>
      <p className={`mt-3 text-xs ${error ? "text-error" : "text-muted-foreground"}`}>{error ?? `${uploadAcceptLabel(tr)} · ${tr(`สูงสุด ${MAX_UPLOAD_SIZE_LABEL} ต่อไฟล์`, `up to ${MAX_UPLOAD_SIZE_LABEL} per file`)}`}</p>
    </div>
  );
}
