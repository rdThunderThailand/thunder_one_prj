import Link from "next/link";
import { useRef, type FormEvent } from "react";
import { Button } from "@/components/ui/lovable/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/lovable/dialog";
import { XIcon } from "@/components/ui/icons";
import type { AssetCategory } from "../../domain/asset-category";
import { useCategoryCreate } from "../../hooks/use-category-create";
import type { useCategoryListData } from "../../hooks/use-category-list-data";
import { AddCategoryFields } from "./AddCategoryFields";
import { AddCategoryLoading } from "./AddCategoryLoading";

export function AddCategoryDialog({ context, list, onClose, onCreated, onRestoreFocus, refreshList, onCheckList }: {
  context: string;
  list: ReturnType<typeof useCategoryListData>;
  onClose: () => void;
  onCreated: (category: AssetCategory) => void;
  onRestoreFocus: () => void;
  refreshList: () => void;
  onCheckList: (name: string) => void;
}) {
  const flow = useCategoryCreate(context, refreshList);
  const body = useRef<HTMLDivElement>(null);
  const error = useRef<HTMLParagraphElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const busy = flow.phase === "submitting" || flow.phase === "success";
  const { failure } = flow;
  const status = list.error?.status ?? failure?.status;
  const uncertain = flow.phase === "uncertain";
  const available = list.data !== null && status !== 401 && status !== 403;
  const failureText = uncertain
    ? "ยังยืนยันไม่ได้ว่าบันทึกสำเร็จ กรุณาตรวจสอบรายการหมวดหมู่ก่อนลองใหม่"
    : status === 401
      ? "เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง"
      : status === 403
        ? "คุณไม่มีสิทธิ์เพิ่มหมวดหมู่ หรือองค์กรที่ใช้งานเปลี่ยนไป"
        : list.error
          ? "โหลดหมวดหมู่หลักไม่สำเร็จ กรุณาลองอีกครั้ง"
          : failure && (flow.fields.code || !Object.values(flow.fields).some(Boolean))
            ? "เพิ่มหมวดหมู่ไม่สำเร็จ ข้อมูลที่กรอกไว้ยังอยู่ กรุณาลองอีกครั้ง"
            : null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!available) return;
    const created = await flow.submit();
    if (created) {
      onCreated(created);
      return;
    }
    requestAnimationFrame(() => {
      const target = body.current?.querySelector<HTMLElement>('[aria-invalid="true"]:not(:disabled)');
      (error.current ?? target)?.focus();
    });
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="flex max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-[34rem] flex-col gap-0 overflow-hidden rounded-xl bg-card p-0 motion-reduce:animate-none"
        overlayClassName="motion-reduce:animate-none"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (body.current?.querySelector("input") ?? title.current)?.focus();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          onRestoreFocus();
        }}
        onEscapeKeyDown={(event) => { if (busy) event.preventDefault(); }}
        onPointerDownOutside={(event) => event.preventDefault()}
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-3">
          <DialogTitle ref={title} tabIndex={-1} className="text-base leading-snug">
            เพิ่มหมวดหมู่ทรัพย์สิน
          </DialogTitle>
          <Button type="button" size="icon-sm" variant="ghost" aria-label="ปิด" disabled={busy} onClick={onClose}>
            <XIcon aria-hidden="true" className="size-4" />
          </Button>
        </header>
        <form noValidate onSubmit={submit} aria-busy={busy} className="flex min-h-0 flex-col">
          <div ref={body} className="min-h-0 space-y-3 overflow-y-auto overscroll-contain px-5 py-4">
            {failureText && (
              <div className="space-y-2 rounded-control border border-error/30 bg-error-muted p-3 text-sm text-error">
                <p ref={error} role="alert" tabIndex={-1}>{failureText}</p>
                {status === 401 && (
                  <Link className="font-medium underline underline-offset-2" href="/login">เข้าสู่ระบบ</Link>
                )}
                {list.error && status !== 401 && status !== 403 && (
                  <Button type="button" variant="outline" size="sm" onClick={list.retry}>ลองอีกครั้ง</Button>
                )}
              </div>
            )}
            {list.pending && !available && <AddCategoryLoading />}
            {list.data && <AddCategoryFields flow={flow} categories={list.data} />}
          </div>
          <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-border bg-muted/40 px-5 py-3">
            {uncertain ? (
              <Button type="button" variant="primary" onClick={() => onCheckList(flow.draft.name)}>
                ตรวจสอบรายการหมวดหมู่
              </Button>
            ) : (
              <>
                <Button type="button" variant="outline" disabled={busy} onClick={onClose}>ยกเลิก</Button>
                <Button type="submit" variant="primary" disabled={flow.locked || !available}>
                  {busy ? "กำลังเพิ่มหมวดหมู่…" : "เพิ่มหมวดหมู่"}
                </Button>
              </>
            )}
          </footer>
        </form>
      </DialogContent>
    </Dialog>
  );
}
