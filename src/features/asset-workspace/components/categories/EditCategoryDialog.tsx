import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/lovable/button";
import type { AssetCategoryDetail } from "../../domain/asset-category";
import { categoryEditParents } from "../../domain/category-edit";
import { useCategoryEdit } from "../../hooks/use-category-edit";
import { useCategoryListData } from "../../hooks/use-category-list-data";
import { CategoryFields } from "./CategoryFields";
import { CategoryFormDialog } from "./CategoryFormDialog";
import { TH } from "./category-th";

export function EditCategoryDialog({ context, category: opened, onClose, onLoaded, onSaved, onCheckLatest, onRestoreFocus }: {
  context: string;
  category: AssetCategoryDetail;
  onClose: () => void;
  /** The latest category was read again after someone else changed it. */
  onLoaded: (category: AssetCategoryDetail) => void;
  onSaved: (category: AssetCategoryDetail) => void;
  onCheckLatest: () => void;
  onRestoreFocus: () => void;
}) {
  const list = useCategoryListData(context);
  const flow = useCategoryEdit(context, opened, list.retry);
  // Reading the parents again keeps the options on screen, so the field with the error can take the focus.
  const [categories, setCategories] = useState(list.data);
  if (list.data && list.data !== categories) setCategories(list.data);
  const { category, draft, failure, phase } = flow;
  const busy = phase === "sending" || phase === "success";
  const status = list.error?.status ?? failure?.status;
  const uncertain = phase === "uncertain";
  const ready = categories !== null && !list.error && status !== 401 && status !== 403;
  const notice = uncertain
    ? "ยังยืนยันไม่ได้ว่าบันทึกสำเร็จ กรุณาตรวจสอบข้อมูลล่าสุดก่อนลองใหม่"
    : status === 401
      ? "เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง"
      : status === 403
        ? "คุณไม่มีสิทธิ์แก้ไขหมวดหมู่ หรือองค์กรที่ใช้งานเปลี่ยนไป"
        : flow.stale
          ? flow.reloadFailed
            ? "โหลดข้อมูลล่าสุดไม่สำเร็จ ข้อมูลที่กรอกไว้ยังอยู่ กรุณาลองใหม่อีกครั้ง"
            : "มีผู้อื่นแก้ไขหมวดหมู่นี้แล้ว ข้อมูลที่กรอกไว้ยังอยู่"
          : list.error
            ? "โหลดหมวดหมู่หลักไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"
            : failure && !Object.values(flow.fields).some(Boolean)
              ? "บันทึกไม่สำเร็จ ข้อมูลที่กรอกไว้ยังอยู่ กรุณาลองใหม่อีกครั้ง"
              : null;

  async function submit() {
    if (!ready) return false;
    const saved = await flow.submit();
    if (saved) onSaved(saved);
    return saved !== null;
  }

  async function reload() {
    const latest = await flow.reload();
    if (latest) onLoaded(latest);
  }

  let noticeAction;
  if (status === 401) {
    noticeAction = <Link className="font-medium underline underline-offset-2" href="/login">เข้าสู่ระบบ</Link>;
  } else if (flow.stale) {
    noticeAction = (
      <Button type="button" variant="outline" size="sm" disabled={flow.locked} onClick={reload}>
        {phase === "reloading" ? "กำลังโหลดข้อมูลล่าสุด…" : "โหลดข้อมูลล่าสุด"}
      </Button>
    );
  } else if (list.error && status !== 403) {
    noticeAction = <Button type="button" variant="outline" size="sm" onClick={list.retry}>{TH.retry}</Button>;
  }

  return (
    <CategoryFormDialog
      title="แก้ไขหมวดหมู่"
      busy={busy}
      notice={notice}
      noticeAction={noticeAction}
      onSubmit={submit}
      onClose={onClose}
      onRestoreFocus={onRestoreFocus}
      footer={uncertain ? (
        <Button type="button" variant="primary" onClick={onCheckLatest}>ตรวจสอบข้อมูลล่าสุด</Button>
      ) : (
        <>
          <Button type="button" variant="outline" disabled={busy} onClick={onClose}>ยกเลิก</Button>
          <Button type="submit" variant="primary" disabled={!flow.canSave || !ready}>
            {busy ? "กำลังบันทึก…" : "บันทึกการเปลี่ยนแปลง"}
          </Button>
        </>
      )}
    >
      <CategoryFields
        flow={flow}
        namePlaceholder="ระบุชื่อหมวดหมู่..."
        parents={categoryEditParents(categories ?? [], category, draft.parentId)}
        parentsPending={categories === null}
        parentName={category.parent?.id === draft.parentId ? category.parent.name : undefined}
        parentHint="ระบบจะไม่แสดงหมวดหมู่นี้และหมวดย่อยในรายการ เพื่อป้องกันการอ้างอิงวนซ้ำ"
      />
    </CategoryFormDialog>
  );
}
