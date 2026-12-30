"use client";

import { useState } from "react";
import { Button } from "@/components/ui/lovable/button";
import { ChevronDownIcon } from "@/components/ui/icons";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/lovable/popover";
import { SearchInput } from "@/components/ui/SearchInput";
import { categoryIconOption, searchCategoryIcons, type CategoryIconKey } from "../../domain/category-icons";
import { RegistrationField } from "../register-asset/RegistrationFields";
import { CategoryAssetIcon } from "./CategoryAssetIcon";

export const categoryIconFieldId = "registration-category-icon";

const suggestedIcons: { key: CategoryIconKey; label: string }[] = [
  { key: "monitor", label: "จอภาพ" },
  { key: "printer", label: "เครื่องพิมพ์" },
  { key: "laptop", label: "แล็ปท็อป" },
  { key: "server", label: "เซิร์ฟเวอร์" },
  { key: "router", label: "อุปกรณ์เครือข่าย" },
  { key: "camera", label: "กล้อง" },
  { key: "wrench", label: "เครื่องมือ" },
  { key: "boxes", label: "อุปกรณ์ทั่วไป" },
];
const suggestedLabels = new Map<string, string>(suggestedIcons.map(({ key, label }) => [key, label]));

/** The Icon field of Add and Edit Category. An empty value means the default icon. */
export function CategoryIconPicker({ value, onChange, disabled, error, addDialog = false }: {
  value: string;
  onChange: (iconKey: string) => void;
  disabled?: boolean;
  error?: string;
  addDialog?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const results = searchCategoryIcons(query);
  const groups = addDialog && !query.trim()
    ? [
        { label: "ไอคอนแนะนำ", icons: suggestedIcons },
        ...results.map(({ label, icons }) => ({
          label,
          icons: icons.filter((icon) => !suggestedLabels.has(icon.key)),
        })).filter((group) => group.icons.length > 0),
      ]
    : results;
  const selectedLabel = (addDialog ? suggestedLabels.get(value) : undefined) ?? categoryIconOption(value)?.label;

  function toggle(next: boolean) {
    setOpen(next);
    if (!next) setQuery("");
  }
  function choose(iconKey: string) {
    onChange(iconKey);
    toggle(false);
  }

  return (
    <RegistrationField
      name="category-icon"
      label={addDialog ? "ไอคอนหมวดหมู่ (ไม่บังคับ)" : "Icon"}
      hint={addDialog ? undefined : "Optional. Shown for the assets in this category."}
      error={error}
    >
      <Popover
        open={open && !disabled}
        onOpenChange={toggle}
      >
        <PopoverTrigger asChild>
          <Button
            id={categoryIconFieldId}
            type="button"
            variant="outline"
            disabled={disabled}
            className={`${addDialog ? "h-9" : "h-10"} w-full justify-between border-input px-3 font-normal`}
            aria-invalid={Boolean(error)}
            aria-describedby={addDialog
              ? `${categoryIconFieldId}-value${error ? ` ${categoryIconFieldId}-error` : ""}`
              : `${categoryIconFieldId}-value ${categoryIconFieldId}-hint${error ? ` ${categoryIconFieldId}-error` : ""}`}
          >
            <span className="flex min-w-0 items-center gap-2">
              <CategoryAssetIcon
                iconKey={value}
                className="size-5 shrink-0"
              />
              <span
                id={`${categoryIconFieldId}-value`}
                className="truncate"
              >
                {selectedLabel ?? (addDialog ? "ไอคอนเริ่มต้นของระบบ" : "Default icon")}
              </span>
            </span>
            <ChevronDownIcon
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground"
            />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          aria-label={addDialog ? "เลือกไอคอนหมวดหมู่" : "Choose an icon"}
          className={`w-80 max-w-(--radix-popover-content-available-width) p-3 ${addDialog
            ? "flex max-h-(--radix-popover-content-available-height) flex-col"
            : ""}`}
        >
          <SearchInput
            label={addDialog ? "ค้นหาไอคอน" : "Search icons"}
            placeholder={addDialog ? "ค้นหา เช่น เครื่องพิมพ์" : "Search, e.g. printer"}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <div className={`mt-3 max-h-64 space-y-3 overflow-y-auto ${addDialog ? "min-h-0 overscroll-contain" : ""}`}>
            {groups.map((group) => (
              <div
                key={group.label}
                role="group"
                aria-label={group.label}
              >
                <p className="mb-1 text-2xs font-semibold text-muted-foreground">{group.label}</p>
                <div className={`grid gap-1 ${addDialog ? "grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))]" : "grid-cols-7"}`}>
                  {group.icons.map((icon) => (
                    <Button
                      key={icon.key}
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title={icon.label}
                      aria-label={icon.label}
                      aria-pressed={icon.key === value}
                      className="size-9 aria-pressed:bg-accent aria-pressed:text-accent-foreground"
                      onClick={() => choose(icon.key)}
                    >
                      <CategoryAssetIcon
                        iconKey={icon.key}
                        className="size-5"
                      />
                    </Button>
                  ))}
                </div>
              </div>
            ))}
            {groups.length === 0 && (
              <p
                role="status"
                className="py-4 text-center text-xs text-muted-foreground"
              >
                {addDialog ? "ไม่พบไอคอนที่ตรงกับการค้นหา" : "No icon matches your search."}
              </p>
            )}
          </div>
          {value && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mt-2 w-full shrink-0 justify-start"
              onClick={() => choose("")}
            >
              <CategoryAssetIcon
                iconKey={null}
                className="size-4"
              />
              {addDialog ? "ใช้ไอคอนเริ่มต้น" : "Use default icon"}
            </Button>
          )}
        </PopoverContent>
      </Popover>
    </RegistrationField>
  );
}
