import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { CalendarLayer, CalendarSource } from "../domain/types";

export const LAYERS: { id: CalendarLayer; label: string; color: string }[] = [
  { id: "company", label: "บริษัท", color: "bg-info" },
  { id: "personal", label: "ส่วนตัว", color: "bg-primary" },
  { id: "task", label: "งาน", color: "bg-warning" },
];

export function layerColor(layer: CalendarLayer): string {
  return LAYERS.find((item) => item.id === layer)!.color;
}

/** Layers with at least one item on `day`, in drawing order. */
export function layersOn(source: CalendarSource | undefined, day: string): CalendarLayer[] {
  return LAYERS.map((layer) => layer.id).filter((layer) =>
    layer === "task"
      ? source?.tasks.some((task) => task.date === day)
      : source?.events.some((event) => event.date === day && event.layer === layer),
  );
}

const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1";

const VARIANTS = {
  outline: "border border-border bg-card text-foreground hover:bg-muted",
  primary: "bg-primary text-card hover:bg-primary/90",
  ghost: "text-muted-foreground hover:bg-muted hover:text-foreground",
  link: "text-link hover:bg-accent",
};

const SIZES = {
  sm: "h-8 px-3 figma-label figma-snap-box",
  md: "h-9 px-3 figma-label figma-snap-box",
  lg: "h-10 rounded-lg px-4 figma-label text-[14px]! leading-[20px]!",
  icon: "size-8",
};

export function CalButton({
  variant,
  size = "sm",
  className,
  ...props
}: ComponentProps<"button"> & { variant: keyof typeof VARIANTS; size?: keyof typeof SIZES }) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md transition-colors",
        "disabled:cursor-not-allowed disabled:opacity-50",
        FOCUS,
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
}

const TAGS = {
  outline: "h-6 border border-border px-[11px] text-foreground",
  secondary: "h-[22px] border border-border bg-secondary px-[11px] text-secondary-foreground",
  success: "h-[22px] bg-success-muted px-[11px] text-success-text",
  warning: "h-[22px] bg-warning-muted px-[11px] text-warning-text",
  info: "h-[22px] bg-info-muted px-[11px] text-info",
};

export function Tag({
  tone,
  className,
  children,
}: {
  tone: keyof typeof TAGS;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "figma-label figma-snap-box inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md",
        TAGS[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function SampleBadge() {
  return <Tag tone="outline">ข้อมูลตัวอย่าง</Tag>;
}

export function Avatar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "figma-user-name text-[9px]! leading-3.5! box-content flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-card bg-foreground text-background",
        className,
      )}
    >
      {children}
    </span>
  );
}
