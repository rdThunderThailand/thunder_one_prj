"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { PlusIcon, SettingsIcon, XIcon } from "@/components/ui/icons";
import { trFor } from "../delivery-copy";
import type { Tag } from "../types";
import { type PublicationTypeId } from "../mock-data";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";
import { useAppLocale } from "@/lib/use-app-locale";
import { PUBLICATION_LIMITS } from "@/config/limits";
import { stripHtmlTags } from "../sanitize";
import { FieldWrapper } from "./basic-info-fields";
import { validateBasicInfo } from "../step-validation";

export interface BasicInfoState {
  publicationType: PublicationTypeId;
  name: string;
  description: string;
  priorityId: string;
  tags: string[];
}

export interface BasicInfoFormProps {
  workspaceTags?: Tag[];
  showErrors?: boolean;
}

/** Prepare Content — Publication fields. Content type is chosen on Frame 1; every field here
 *  describes the Publication, never the selected Asset (ADR 0072 §4). */
export function BasicInfoForm({ workspaceTags = [], showErrors = false }: BasicInfoFormProps) {
  const tr = trFor(useAppLocale());
  const basicInfo = usePublicationDraftStore((s) => s.basicInfo);
  const setBasicInfo = usePublicationDraftStore((s) => s.setBasicInfo);
  const { name, description, tags } = basicInfo;

  const [tagDraft, setTagDraft] = useState("");
  const [addingTag, setAddingTag] = useState(false);

  const patch = (next: Partial<BasicInfoState>) => setBasicInfo({ ...basicInfo, ...next });

  const addTag = () => {
    const value = tagDraft.trim();
    if (value && !tags.includes(value)) patch({ tags: [...tags, value] });
    setTagDraft("");
    setAddingTag(false);
  };

  const removeTag = (tag: string) => patch({ tags: tags.filter((t) => t !== tag) });

  const isDescriptionOverLimit = description.length > PUBLICATION_LIMITS.descriptionMaxLength;
  // Recompute on every render so a field's error disappears the instant it becomes valid.
  const fieldErrors = showErrors ? validateBasicInfo(basicInfo, tr) : {};

  return (
    <Card className="p-5">
      <div className="mb-5 flex items-start gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent text-primary"><SettingsIcon className="h-4 w-4" /></span>
        <div>
          <h2 className="text-base font-semibold text-foreground">{tr("ตั้งค่าพื้นฐาน", "Basic settings")}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{tr("ข้อมูลพื้นฐานของ Program", "The basic details of this Program")}</p>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <FieldWrapper label={tr("ชื่อ Program", "Program name")} required error={fieldErrors.name}>
          <div className="relative">
            <input
              placeholder={tr("เช่น Summer Promotion", "e.g. Summer Promotion")}
              maxLength={PUBLICATION_LIMITS.nameMaxLength}
              value={name}
              onChange={(e) => patch({ name: e.target.value })}
              aria-invalid={!!fieldErrors.name}
              className={`w-full rounded-lg border ${fieldErrors.name ? "border-error" : "border-border"} py-2.5 pl-3.5 pr-16 text-sm text-foreground outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/30`}
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
              {name.length}/{PUBLICATION_LIMITS.nameMaxLength}
            </span>
          </div>
        </FieldWrapper>

        <FieldWrapper label={tr("คำอธิบาย", "Description")} optional>
          <div className="relative">
            <textarea
              placeholder={tr("เพิ่มคำอธิบายเกี่ยวกับ Program นี้…", "Describe this Program…")}
              rows={5}
              value={description}
              onChange={(e) => patch({ description: e.target.value })}
              onPaste={(e) => {
                e.preventDefault();
                const pasted = e.clipboardData.getData("text");
                const sanitized = stripHtmlTags(pasted);
                const start = e.currentTarget.selectionStart ?? 0;
                const end = e.currentTarget.selectionEnd ?? 0;
                patch({ description: description.slice(0, start) + sanitized + description.slice(end) });
              }}
              aria-invalid={isDescriptionOverLimit}
              className="w-full resize-none rounded-lg border border-border py-2.5 pl-3.5 pr-3.5 text-sm text-foreground outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/30"
            />
            <span
              className={`pointer-events-none absolute bottom-2 right-3 text-xs ${
                isDescriptionOverLimit ? "font-medium text-error" : "text-muted-foreground"
              }`}
            >
              {description.length}/{PUBLICATION_LIMITS.descriptionMaxLength}
            </span>
          </div>
          {isDescriptionOverLimit && (
            <p className="text-xs font-medium text-error">
              {tr(
                `คำอธิบายยาวเกิน ${PUBLICATION_LIMITS.descriptionMaxLength} ตัวอักษร`,
                `The description is longer than ${PUBLICATION_LIMITS.descriptionMaxLength} characters`,
              )}
            </p>
          )}
        </FieldWrapper>

        <FieldWrapper label={tr("แท็ก", "Tags")} optional>
          <div className="flex flex-wrap items-center gap-2">
            {tags.map((tag) => (
              <span
                key={tag}
                className="flex items-center gap-1.5 rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-primary"
              >
                {tag}
                <button
                  type="button"
                  onClick={() => removeTag(tag)}
                  aria-label={tr(`เอา ${tag} ออก`, `Remove ${tag}`)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <XIcon className="h-3 w-3" />
                </button>
              </span>
            ))}
            {addingTag ? (
              <>
                <input
                  autoFocus
                  list="publication-workspace-tags"
                  value={tagDraft}
                  onChange={(e) => setTagDraft(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addTag()}
                  onBlur={addTag}
                  placeholder={tr("ชื่อแท็ก", "Tag name")}
                  className="w-28 rounded-full border border-primary/30 px-3 py-1 text-xs outline-none focus:ring-2 focus:ring-ring/30"
                />
                <datalist id="publication-workspace-tags">
                  {workspaceTags
                    .filter((t) => !tags.includes(t.name))
                    .map((t) => (
                      <option key={t.id} value={t.name} />
                    ))}
                </datalist>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setAddingTag(true)}
                className="flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-primary"
              >
                <PlusIcon className="h-3 w-3" /> {tr("เพิ่มแท็ก", "Add tag")}
              </button>
            )}
          </div>
        </FieldWrapper>
      </div>
    </Card>
  );
}
