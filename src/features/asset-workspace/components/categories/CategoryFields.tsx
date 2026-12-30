import { Textarea } from "@/components/ui/lovable/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/lovable/select";
import { cn } from "@/lib/utils";
import type { CategoryStatus } from "../../domain/asset-category";
import { characterCount, type CategoryDraft, type CategoryField, type CategoryFormErrors } from "../../domain/category-form";
import { RegistrationField, RegistrationTextField } from "../register-asset/RegistrationFields";
import { CategoryIconPicker } from "./CategoryIconPicker";

const serialOptions = [
  { value: false, label: "ไม่บังคับ" },
  { value: true, label: "บังคับกรอกซีเรียล" },
];

interface CategoryFormFlow {
  draft: CategoryDraft;
  fields: CategoryFormErrors;
  failure: { code: string } | null;
  locked: boolean;
  patch: (changes: Partial<CategoryDraft>) => void;
  blur: (field: CategoryField) => void;
}

/** The fields of Add and Edit Category. */
export function CategoryFields({ flow, namePlaceholder, parents, parentsPending = false, parentName, parentHint }: {
  flow: CategoryFormFlow;
  namePlaceholder: string;
  parents: readonly { id: string; label: string; status: CategoryStatus }[];
  parentsPending?: boolean;
  /** Name of the chosen parent when the options do not have it. */
  parentName?: string;
  parentHint?: string;
}) {
  const { draft, fields, failure, patch, blur, locked } = flow;
  const nameError = fields.name && (failure?.code === "DUPLICATE_NAME"
    ? "ชื่อหมวดหมู่นี้มีอยู่แล้วในระบบ กรุณาระบุชื่ออื่น"
    : draft.name.trim() ? "กรุณาระบุชื่อหมวดหมู่ไม่เกิน 255 ตัวอักษร" : "กรุณาระบุชื่อหมวดหมู่");
  const parentError = fields.parentId && (failure?.code === "HIERARCHY_LOOP"
    ? "เลือกหมวดหมู่นี้หรือหมวดหมู่ย่อยเป็นหมวดหมู่หลักไม่ได้"
    : "หมวดหมู่หลักนี้ไม่พร้อมใช้งาน กรุณาเลือกหมวดหมู่อื่น");
  const descriptionError = fields.description && "กรุณาระบุคำอธิบายไม่เกิน 500 ตัวอักษร";

  return (
    <fieldset disabled={locked} className="min-w-0 space-y-4">
      <RegistrationTextField
        name="category-name"
        label="ชื่อหมวดหมู่"
        required
        value={draft.name}
        error={nameError}
        placeholder={namePlaceholder}
        autoComplete="off"
        className="h-9 aria-invalid:bg-error-muted"
        onChange={(event) => patch({ name: event.target.value })}
        onBlur={() => blur("name")}
      />
      <RegistrationField name="category-parent" label="หมวดหมู่หลัก (ไม่บังคับ)" hint={parentHint} error={parentError}>
        <Select
          value={draft.parentId || "top-level"}
          disabled={locked || parentsPending}
          onValueChange={(value) => patch({ parentId: value === "top-level" ? "" : value })}
        >
          <SelectTrigger
            id="registration-category-parent"
            className="h-9 w-full min-w-0 [&>span]:truncate"
            aria-invalid={Boolean(parentError)}
            aria-describedby={[
              parentHint ? "registration-category-parent-hint" : "",
              parentError ? "registration-category-parent-error" : "",
            ].filter(Boolean).join(" ") || undefined}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="top-level">ไม่มี (เป็นหมวดหมู่หลัก)</SelectItem>
            {draft.parentId && !parents.some((parent) => parent.id === draft.parentId) && (
              <SelectItem value={draft.parentId} disabled>{parentName ?? "หมวดหมู่ที่เลือกไม่พร้อมใช้งาน"}</SelectItem>
            )}
            {parents.map((parent) => (
              <SelectItem key={parent.id} value={parent.id} disabled={parent.status === "Inactive"} className="wrap-anywhere">
                {parent.label}{parent.status === "Inactive" && " (ปิดใช้งาน)"}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </RegistrationField>
      <CategoryIconPicker
        value={draft.iconKey}
        onChange={(iconKey) => patch({ iconKey })}
        disabled={locked}
        error={fields.iconKey && "กรุณาเลือกไอคอนอื่น"}
      />
      <fieldset className="min-w-0" aria-describedby="category-serial-hint">
        <legend className="mb-1 text-xs font-medium text-foreground">กฎเลขซีเรียล</legend>
        <div className="grid grid-cols-2 gap-2">
          {serialOptions.map(({ value, label }) => (
            <label
              key={label}
              className={cn(
                "flex min-w-0 cursor-pointer items-center gap-2 rounded-md border px-2.5 py-2 text-xs",
                draft.isSerialRequired === value ? "border-primary bg-accent text-accent-foreground" : "border-input hover:bg-muted",
              )}
            >
              <input
                type="radio"
                name="category-serial"
                className="size-4 shrink-0 accent-primary"
                checked={draft.isSerialRequired === value}
                aria-describedby="category-serial-hint"
                onChange={() => patch({ isSerialRequired: value })}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
        <p id="category-serial-hint" className="mt-1.5 text-xs text-muted-foreground">
          {fields.isSerialRequired
            ? "กรุณาเลือกกฎเลขซีเรียล"
            : "กำหนดว่าต้องระบุ Serial Number เมื่อลงทะเบียนทรัพย์สินในหมวดนี้หรือไม่"}
        </p>
      </fieldset>
      <RegistrationField name="category-description" label="คำอธิบาย (ไม่บังคับ)" error={descriptionError}>
        <Textarea
          id="registration-category-description"
          value={draft.description}
          rows={3}
          placeholder="ระบุรายละเอียดหรือขอบเขตทรัพย์สินในหมวดหมู่นี้..."
          className="min-h-20 resize-y"
          aria-invalid={Boolean(descriptionError)}
          aria-describedby={`category-description-count${descriptionError ? " registration-category-description-error" : ""}`}
          onChange={(event) => patch({ description: event.target.value })}
          onBlur={() => blur("description")}
        />
        <p id="category-description-count" className="text-right text-xs tabular-nums text-muted-foreground">
          {characterCount(draft.description.trim())}/500 ตัวอักษร
        </p>
      </RegistrationField>
    </fieldset>
  );
}
