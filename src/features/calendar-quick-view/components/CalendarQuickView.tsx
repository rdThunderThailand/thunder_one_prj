"use client";

import { useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as Popover from "@radix-ui/react-popover";
import { CalendarDays, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatLongDate } from "../domain/calendar-dates";
import type { CalendarSource, CalendarView } from "../domain/types";
import { AgendaPanel } from "./AgendaPanel";
import { CreateMeetingPanel } from "./CreateMeetingPanel";
import { PopoverPanel } from "./PopoverPanel";

export interface CalendarQuickViewProps {
  /** Calendar day shown on the chip, yyyy-mm-dd in Bangkok time. */
  today: string;
  /** Calendar data. Without it the view shows a plain month and the "not connected" state. */
  source?: CalendarSource;
  /** View open on load; used by the comparison route only. */
  initialView?: CalendarView;
}

export function CalendarQuickView({ today, source, initialView }: CalendarQuickViewProps) {
  const [view, setView] = useState<CalendarView | null>(initialView ?? null);
  const [date, setDate] = useState(today);
  const chipRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const toDrawerRef = useRef(false);

  function openDrawer(next: "agenda" | "create", day: string) {
    toDrawerRef.current = true;
    setDate(day);
    setView(next);
  }

  /** The pressed button goes away with its panel, so the drawer itself holds the focus meanwhile. */
  function switchPanel(next: "agenda" | "create") {
    drawerRef.current?.focus();
    setView(next);
  }

  return (
    <>
      <Popover.Root
        open={view === "popover"}
        onOpenChange={(open) => {
          toDrawerRef.current = false;
          setView(open ? "popover" : null);
        }}
      >
        <Popover.Trigger asChild>
          <button
            ref={chipRef}
            type="button"
            aria-label={`ปฏิทิน ${formatLongDate(today)}`}
            className={cn(
              "figma-label figma-snap-box inline-flex h-8 shrink-0 items-center gap-2 whitespace-nowrap rounded-md border px-3 text-foreground",
              "outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1",
              view ? "border-primary bg-accent" : "border-border bg-card hover:bg-muted",
            )}
          >
            <CalendarDays size={16} strokeWidth={2} className={view ? undefined : "text-primary"} aria-hidden />
            {formatLongDate(today)}
            <ChevronDown size={16} strokeWidth={2} aria-hidden />
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="end"
            sideOffset={8}
            collisionPadding={8}
            aria-label="ปฏิทินย่อ"
            // The drawer takes the focus itself, and a control the user clicked outside keeps it;
            // any other close goes back to the chip.
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              if (!toDrawerRef.current && document.activeElement === document.body) chipRef.current?.focus();
            }}
            className="platform-shell z-50 max-h-(--radix-popover-content-available-height) w-[312px] overflow-y-auto rounded-lg border border-border bg-card shadow-panel outline-none"
          >
            <PopoverPanel
              today={today}
              source={source}
              onPickDay={(day) => openDrawer("agenda", day)}
              onCreate={() => openDrawer("create", today)}
            />
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>

      <Dialog.Root
        open={view === "agenda" || view === "create"}
        onOpenChange={(open) => {
          if (!open) setView(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="platform-shell fixed inset-0 z-overlay bg-scrim" />
          <Dialog.Content
            ref={drawerRef}
            aria-describedby={undefined}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              chipRef.current?.focus();
            }}
            className="platform-shell fixed inset-y-0 right-0 z-overlay flex w-[440px] max-w-full flex-col border border-border bg-card shadow-panel outline-none"
          >
            {view === "create" ? (
              <CreateMeetingPanel
                date={date}
                today={today}
                source={source}
                onBack={() => switchPanel("agenda")}
              />
            ) : (
              <AgendaPanel
                date={date}
                today={today}
                source={source}
                onDateChange={setDate}
                onCreate={() => switchPanel("create")}
              />
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
