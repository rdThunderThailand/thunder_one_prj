"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/lovable/label";
import { preparePlayerRelease, registerPlayerRelease } from "./actions";
import { thaiError } from "./device-detail";
import { feedProblem } from "./feed-check";
import { ReleaseNote, ReleaseNoteField } from "./release-note";

type Selection = { name: string; version: string; files: { name: string; size: number }[] };
type Draft = { id: string; selection: Selection };

function readForm(form: HTMLFormElement) {
  const fields = new FormData(form);
  const files = fields.getAll("files").filter((item): item is File => item instanceof File && item.size > 0);
  return { fields, files, version: String(fields.get("version") ?? "").trim() };
}

const reasonOf = (cause: unknown) => thaiError(cause instanceof Error ? cause.message : "");

/** ADR 0028 §4 amendment 4 items 1-2: the reason Upload stays disabled, or "" when the files match the vpk feed. */
async function checkFiles(form: HTMLFormElement) {
  const { files, version } = readForm(form);
  if (!version || files.length === 0) return "";
  const feed = files.find((file) => file.name === "releases.windows-x64.json");
  return feedProblem(feed ? await feed.text() : null, version, files) ?? "";
}

/** ADR 0028 §11 item 2: upload in a dialog that cannot be dismissed, and warns before the tab leaves, while files move. */
export function NewReleaseDialog() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  // Outside the form, so choosing other files does not throw the text away.
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    if (!isBusy) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isBusy]);

  function change(next: boolean) {
    if (isBusy) return;
    setIsOpen(next);
    if (!next) {
      setDraft(null);
      setDescription("");
      setStatus("");
      setError("");
      setProblem("");
    }
  }

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    // Re-check here: a late check from an earlier change could have cleared the reason.
    const reason = await checkFiles(form);
    setProblem(reason);
    if (reason) return;
    const { fields, files, version } = readForm(form);
    const selection: Selection = {
      name: String(fields.get("name") ?? ""),
      version,
      files: files.map(({ name, size }) => ({ name, size })),
    };
    setIsBusy(true);
    setError("");
    setStatus("กำลังเตรียมอัปโหลด…");
    try {
      const result = await preparePlayerRelease(selection);
      if ("error" in result) throw new Error(result.error);
      for (const [index, file] of files.entries()) {
        const target = result.data.uploads[index];
        if (!target || target.name !== file.name) throw new Error("เตรียมไฟล์ที่เลือกไม่สำเร็จ ลองอีกครั้ง");
        setStatus(`กำลังอัปโหลด ${index + 1} จาก ${files.length}: ${file.name}`);
        const body = new FormData();
        body.append("cacheControl", "0");
        body.append("", file);
        const response = await fetch(target.url, { method: "PUT", body, headers: { "x-upsert": "false" } });
        if (!response.ok) throw new Error(`อัปโหลด ${file.name} ไม่สำเร็จ ตรวจขนาดไฟล์แล้วลองอีกครั้ง`);
      }
      setDraft({ id: result.data.id, selection });
      setStatus("อัปโหลดไฟล์แล้ว");
    } catch (cause) {
      setError(reasonOf(cause));
      setStatus("");
    } finally {
      setIsBusy(false);
    }
  }

  async function finish() {
    if (!draft) return;
    setIsBusy(true);
    setError("");
    setStatus("กำลังตรวจไฟล์…");
    try {
      const result = await registerPlayerRelease(draft.id, draft.selection, description);
      if ("error" in result) throw new Error(result.error);
      setIsBusy(false);
      change(false);
      router.refresh();
    } catch (cause) {
      setError(reasonOf(cause));
      setStatus("");
      setIsBusy(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={change}>
      <DialogTrigger asChild>
        <Button>เพิ่มเวอร์ชัน</Button>
      </DialogTrigger>
      <DialogContent onInteractOutside={(event) => { if (isBusy) event.preventDefault(); }} onEscapeKeyDown={(event) => { if (isBusy) event.preventDefault(); }}>
        <DialogHeader>
          <DialogTitle>เพิ่มเวอร์ชัน</DialogTitle>
          <DialogDescription>ชุดติดตั้ง Windows x64 ไฟล์ยังไม่เปิดสาธารณะจนกว่าจะกดอนุมัติ</DialogDescription>
        </DialogHeader>
        {draft ? (
          <div className="grid justify-items-start gap-3">
            <p>{draft.selection.name} · {draft.selection.version}</p>
            <ReleaseNote text={description} />
            <ul className="text-sm text-muted-foreground">
              {draft.selection.files.map((file) => <li key={file.name}>{file.name}</li>)}
            </ul>
            <div className="flex flex-wrap gap-3">
              <Button disabled={isBusy} onClick={() => void finish()}>เพิ่มเวอร์ชันนี้</Button>
              <Button variant="outline" disabled={isBusy} onClick={() => { setDraft(null); setStatus(""); setError(""); }}>เลือกไฟล์ใหม่</Button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={upload}
            onChange={(event) => void checkFiles(event.currentTarget).then(setProblem)}
            className="grid justify-items-start gap-3"
          >
            <Label htmlFor="release-name">ชื่อ</Label>
            <Input id="release-name" name="name" maxLength={120} required disabled={isBusy} />
            <Label htmlFor="release-version">เลขเวอร์ชัน</Label>
            <Input id="release-version" name="version" placeholder="1.2.0" maxLength={29} required disabled={isBusy} />
            <ReleaseNoteField id="release-description" value={description} isDisabled={isBusy} onChange={setDescription} />
            <Label htmlFor="release-files">ไฟล์จาก vpk pack (2 ไฟล์)</Label>
            <Input id="release-files" name="files" type="file" multiple required disabled={isBusy} />
            {problem && <p role="alert" className="text-sm text-error">{problem}</p>}
            <Button type="submit" disabled={isBusy || problem !== ""}>อัปโหลดไฟล์</Button>
          </form>
        )}
        {status && <p role="status" className="text-sm text-muted-foreground">{status}</p>}
        {error && <p role="alert" className="text-sm text-error">{error}</p>}
      </DialogContent>
    </Dialog>
  );
}
