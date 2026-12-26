"use client";

import { useState, type FormEvent, type RefObject } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/lovable/label";
import { describePlayerRelease, renamePlayerRelease } from "./actions";
import { thaiError } from "./device-detail";
import type { Release } from "./fleet";
import { ReleaseNoteField } from "./release-note";

export type EditableField = "name" | "description";

const TEXT = {
  name: { title: "เปลี่ยนชื่อเวอร์ชัน", detail: "เปลี่ยนเฉพาะชื่อ เลขเวอร์ชันและไฟล์ยังเหมือนเดิม" },
  description: { title: "รายละเอียดของเวอร์ชัน", detail: "ถ้าไม่ต้องการรายละเอียดแล้ว ลบข้อความทั้งหมดแล้วบันทึก" },
};

/** Changes the name (ADR 0028 §11 amendment 2 item 3) or the note (ADR 0145 decision 7) in any status. Mount it to open it. */
export function ReleaseEditDialog({ release, field, openedFrom, onClose }: {
  release: Release;
  field: EditableField;
  /** Gets the focus back: the menu item that opened this is gone by then. */
  openedFrom: RefObject<HTMLElement | null>;
  onClose: () => void;
}) {
  const router = useRouter();
  const [text, setText] = useState((field === "name" ? release.display_name : release.description) ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const inputId = `${field}-${release.id}`;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    const result = await (field === "name" ? renamePlayerRelease : describePlayerRelease)(release.id, text);
    setIsSaving(false);
    if ("error" in result) {
      setError(thaiError(result.error));
      return;
    }
    onClose();
    router.refresh();
  }

  return (
    <Dialog open onOpenChange={() => { if (!isSaving) onClose(); }}>
      <DialogContent
        // Typing continues after the note instead of in front of it.
        onOpenAutoFocus={(event) => (event.currentTarget as HTMLElement).querySelector("textarea")?.setSelectionRange(text.length, text.length)}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          openedFrom.current?.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>{TEXT[field].title} {release.version}</DialogTitle>
          <DialogDescription>{TEXT[field].detail}</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="grid justify-items-start gap-3">
          {field === "name" ? (
            <>
              <Label htmlFor={inputId}>ชื่อ</Label>
              <Input
                id={inputId}
                value={text}
                maxLength={120}
                required
                disabled={isSaving}
                onChange={(event) => setText(event.target.value)}
              />
            </>
          ) : (
            <ReleaseNoteField id={inputId} value={text} isDisabled={isSaving} onChange={setText} />
          )}
          <Button type="submit" disabled={isSaving}>{isSaving ? "กำลังบันทึก…" : "บันทึก"}</Button>
        </form>
        {error && <p role="alert" className="text-sm text-error">{error}</p>}
      </DialogContent>
    </Dialog>
  );
}
