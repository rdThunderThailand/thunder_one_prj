"use client";

import { useState } from "react";
import { Button } from "@/components/ui/lovable/button";
import { ChevronDownIcon } from "@/components/ui/icons";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/lovable/popover";
import { SearchInput } from "@/components/ui/SearchInput";
import { categoryIconOption, searchCategoryIcons } from "../../domain/category-icons";
import { RegistrationField } from "../register-asset/RegistrationFields";
import { CategoryAssetIcon } from "./CategoryAssetIcon";

export const categoryIconFieldId = "registration-category-icon";

/** The Icon field of Add and Edit Category. An empty value means the default icon. */
export function CategoryIconPicker({ value, onChange, disabled, error }: {
  value: string;
  onChange: (iconKey: string) => void;
  disabled?: boolean;
  error?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const groups = searchCategoryIcons(query);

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
      label="Icon"
      hint="Optional. Shown for the assets in this category."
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
            className="h-10 w-full justify-between border-input px-3 font-normal"
            aria-describedby={`${categoryIconFieldId}-value ${categoryIconFieldId}-hint${error ? ` ${categoryIconFieldId}-error` : ""}`}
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
                {categoryIconOption(value)?.label ?? "Default icon"}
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
          aria-label="Choose an icon"
          className="w-80 max-w-(--radix-popover-content-available-width) p-3"
        >
          <SearchInput
            label="Search icons"
            placeholder="Search, e.g. printer"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <div className="mt-3 max-h-64 space-y-3 overflow-y-auto">
            {groups.map((group) => (
              <div
                key={group.label}
                role="group"
                aria-label={group.label}
              >
                <p className="mb-1 text-2xs font-semibold text-muted-foreground">{group.label}</p>
                <div className="grid grid-cols-7 gap-1">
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
                No icon matches your search.
              </p>
            )}
          </div>
          {value && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mt-2 w-full justify-start"
              onClick={() => choose("")}
            >
              <CategoryAssetIcon
                iconKey={null}
                className="size-4"
              />
              Use default icon
            </Button>
          )}
        </PopoverContent>
      </Popover>
    </RegistrationField>
  );
}
