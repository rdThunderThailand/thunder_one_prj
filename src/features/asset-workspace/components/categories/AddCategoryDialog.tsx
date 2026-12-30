import Link from "next/link";
import { Button } from "@/components/ui/lovable/button";
import type { AssetCategory } from "../../domain/asset-category";
import { activeCategoryParents } from "../../domain/category-form";
import { useCategoryCreate } from "../../hooks/use-category-create";
import type { useCategoryListData } from "../../hooks/use-category-list-data";
import { AddCategoryLoading } from "./AddCategoryLoading";
import { CategoryFields } from "./CategoryFields";
import { CategoryFormDialog } from "./CategoryFormDialog";
import { TH } from "./category-th";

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
  const busy = flow.phase === "submitting" || flow.phase === "success";
  const { failure } = flow;
  const status = list.error?.status ?? failure?.status;
  const uncertain = flow.phase === "uncertain";
  const available = list.data !== null && status !== 401 && status !== 403;
  const notice = uncertain
    ? "ยังยืนยันไม่ได้ว่าบันทึกสำเร็จ กรุณาตรวจสอบรายการหมวดหมู่ก่อนลองใหม่"
    : status === 401
      ? "เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง"
      : status === 403
        ? "คุณไม่มีสิทธิ์เพิ่มหมวดหมู่ หรือองค์กรที่ใช้งานเปลี่ยนไป"
        : list.error
          ? "โหลดหมวดหมู่หลักไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"
          : failure && (flow.fields.code || !Object.values(flow.fields).some(Boolean))
            ? "เพิ่มหมวดหมู่ไม่สำเร็จ ข้อมูลที่กรอกไว้ยังอยู่ กรุณาลองใหม่อีกครั้ง"
            : null;

  async function submit() {
    if (!available) return false;
    const created = await flow.submit();
    if (created) onCreated(created);
    return created !== null;
  }

  return (
    <CategoryFormDialog
      title="เพิ่มหมวดหมู่ทรัพย์สิน"
      busy={busy}
      notice={notice}
      noticeAction={status === 401 ? (
        <Link className="font-medium underline underline-offset-2" href="/login">เข้าสู่ระบบ</Link>
      ) : list.error && status !== 403 && (
        <Button type="button" variant="outline" size="sm" onClick={list.retry}>{TH.retry}</Button>
      )}
      onSubmit={submit}
      onClose={onClose}
      onRestoreFocus={onRestoreFocus}
      footer={uncertain ? (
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
    >
      {list.pending && !available && <AddCategoryLoading />}
      {list.data && (
        <CategoryFields
          flow={flow}
          namePlaceholder="เช่น จอ LED แบบพกพา"
          parents={activeCategoryParents(list.data)}
        />
      )}
    </CategoryFormDialog>
  );
}
