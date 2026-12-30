"use client";

import { useState } from "react";
import { Button } from "@/components/ui/lovable/button";
import { ChevronDownIcon } from "@/components/ui/icons";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/lovable/popover";
import { SearchInput } from "@/components/ui/SearchInput";
import { categoryIconOption, searchCategoryIcons, type CategoryIconKey } from "../../domain/category-icons";
import { RegistrationField } from "../register-asset/RegistrationFields";
import { CategoryAssetIcon } from "./CategoryAssetIcon";

const fieldId = "registration-category-icon";

const suggested: readonly CategoryIconKey[] = ["monitor", "printer", "laptop", "server", "router", "camera", "wrench", "boxes"];
const suggestedIcons = suggested.flatMap((key) => categoryIconOption(key) ?? []);

/** The Icon field of Add and Edit Category. An empty value means the default icon. */
export function CategoryIconPicker({ value, onChange, disabled, error }: {
  value: string;
  onChange: (iconKey: string) => void;
  disabled?: boolean;
  error?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const results = searchCategoryIcons(query);
  const groups = query.trim() ? results : [
    { label: "ไอคอนแนะนำ", icons: suggestedIcons },
    ...results.map(({ label, icons }) => ({ label, icons: icons.filter((icon) => !suggested.includes(icon.key)) })),
  ];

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
      label="ไอคอนหมวดหมู่ (ไม่บังคับ)"
      error={error}
    >
      <Popover
        open={open && !disabled}
        onOpenChange={toggle}
      >
        <PopoverTrigger asChild>
          <Button
            id={fieldId}
            type="button"
            variant="outline"
            disabled={disabled}
            className="h-9 w-full justify-between border-input px-3 font-normal"
            aria-invalid={Boolean(error)}
            aria-describedby={`${fieldId}-value${error ? ` ${fieldId}-error` : ""}`}
          >
            <span className="flex min-w-0 items-center gap-2">
              <CategoryAssetIcon
                iconKey={value}
                className="size-5 shrink-0"
              />
              <span
                id={`${fieldId}-value`}
                className="truncate"
              >
                {categoryIconOption(value)?.label ?? "ไอคอนเริ่มต้นของระบบ"}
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
          aria-label="เลือกไอคอนหมวดหมู่"
          className="w-80 max-w-(--radix-popover-content-available-width) p-3 flex max-h-(--radix-popover-content-available-height) flex-col"
        >
          <SearchInput
            label="ค้นหาไอคอน"
            placeholder="ค้นหา เช่น เครื่องพิมพ์"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <div className="mt-3 max-h-64 space-y-3 overflow-y-auto min-h-0 overscroll-contain">
            {groups.map((group) => (
              <div
                key={group.label}
                role="group"
                aria-label={group.label}
              >
                <p className="mb-1 text-2xs font-semibold text-muted-foreground">{group.label}</p>
                <div className="grid gap-1 grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))]">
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
                ไม่พบไอคอนที่ตรงกับการค้นหา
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
              ใช้ไอคอนเริ่มต้น
            </Button>
          )}
        </PopoverContent>
      </Popover>
    </RegistrationField>
  );
}
