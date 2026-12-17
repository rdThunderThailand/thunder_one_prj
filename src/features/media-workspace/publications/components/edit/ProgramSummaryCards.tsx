"use client";

import { useState } from "react";
import { useAppLocale } from "@/lib/use-app-locale";
import {
  ScheduleIcon as CalendarClock,
  ClockIcon as Clock3,
  BroadcastIcon as Radio,
  type Icon,
} from "@/components/ui/icons";
import { Button } from "@/components/ui/Button";
import { WEEKDAYS } from "../../schedule";
import { trFor } from "../../delivery-copy";
import { scheduleLines } from "../../detail-copy";
import { describeScheduleTr, weekdayLabel } from "../../schedule-copy";
import type { ProgramEditState } from "../../program-edit";
import type { ChannelListItem } from "../../../channels/types";
import type { PublicationSchedule, PublicationTarget } from "../../types";
import { reachedChannels, selectionFromTargets } from "../../target-picker";
import { ChangeTargetModal } from "./ChangeTargetModal";
import { ChannelAvatars } from "./ChannelAvatars";
import { EditScheduleModal } from "./EditScheduleModal";
import { EditCard } from "./EditCard";

// Frame 03 lists the week Mon → Sun; WEEKDAYS is Sun-first to match Postgres DOW.
const MONDAY_FIRST = [...WEEKDAYS.slice(1), WEEKDAYS[0]];

function ChangeButton({ label, disabled, onClick }: { label: string; disabled?: boolean; onClick?: () => void }) {
  const tr = trFor(useAppLocale());
  return (
    <Button
      variant="outline"
      size="sm"
      className="shrink-0 text-primary"
      disabled={disabled || !onClick}
      title={onClick || disabled ? undefined : tr("เร็วๆ นี้", "Coming soon")}
      onClick={onClick}
    >
      {label}
    </Button>
  );
}

/** Frame 03's bordered tile beside a card's summary line. */
function SummaryTile({ icon: Icon }: { icon: Icon }) {
  return (
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-border bg-card text-primary">
      <Icon className="h-4 w-4" />
    </span>
  );
}

export function TargetCard({
  state,
  channels,
  disabled,
  error,
  onChange,
}: {
  state: ProgramEditState;
  channels: ChannelListItem[];
  disabled?: boolean;
  error?: string;
  onChange: (targets: PublicationTarget[]) => void;
}) {
  const tr = trFor(useAppLocale());
  const { targets } = state;
  const [picking, setPicking] = useState(false);
  const channelCount = targets.filter((t) => t.target_type === "channel").length;
  const groups = targets.filter((t) => t.target_type === "group").length;
  const summary = [
    channelCount > 0 && tr(`${channelCount} Channel`, `${channelCount} Channel${channelCount > 1 ? "s" : ""}`),
    groups > 0 && tr(`${groups} Group`, `${groups} Group${groups > 1 ? "s" : ""}`),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <EditCard
      step={tr("3. เล่นที่ไหน", "3. Target")}
      isRequired
      icon={Radio}
      hint={tr("กำหนด Channel หรือ Channel Group ที่ต้องการแสดง Program นี้", "Choose the Channel or Channel Group that shows this Program")}
      error={error}
    >
      <div className="flex items-center gap-3">
        <SummaryTile icon={Radio} />
        <div className="min-w-0">
          <p className="text-xs font-semibold text-foreground">{summary || tr("ไม่มีเป้าหมาย", "No target")}</p>
          <p className="truncate text-2xs text-muted-foreground">
            {targets.map((t) => t.name).filter(Boolean).join(", ")}
          </p>
        </div>
      </div>
      <ChannelAvatars channels={reachedChannels(channels, selectionFromTargets(targets))} />
      <div className="mt-3">
        <ChangeButton
          label={tr("เปลี่ยนเป้าหมาย", "Change Target")}
          disabled={disabled}
          onClick={() => setPicking(true)}
        />
      </div>
      {picking && (
        <ChangeTargetModal
          content={state.content}
          targets={targets}
          channels={channels}
          onClose={() => setPicking(false)}
          onApply={(next) => {
            setPicking(false);
            onChange(next);
          }}
        />
      )}
    </EditCard>
  );
}

export function ScheduleCard({
  state,
  disabled,
  isStartLocked = false,
  contentEndsAt = null,
  error,
  onChange,
}: {
  state: ProgramEditState;
  disabled?: boolean;
  /** Live / Publishing: the modal edits only the end (ADR 0090). */
  isStartLocked?: boolean;
  /** When the published media runs out by itself (ADR 0139); null once other content is picked here. */
  contentEndsAt?: string | null;
  error?: string;
  onChange: (schedule: PublicationSchedule) => void;
}) {
  const locale = useAppLocale();
  const tr = trFor(locale);
  const schedule = state.schedule;
  const view = schedule ? { ...describeScheduleTr(schedule, tr), range: scheduleLines(schedule, locale, contentEndsAt).range } : null;
  const [editing, setEditing] = useState(false);
  const editButton = (
    <ChangeButton
      label={tr("แก้ไขเวลา", "Edit Schedule")}
      disabled={disabled}
      onClick={() => setEditing(true)}
    />
  );

  return (
    <EditCard
      step={tr("4. เล่นเมื่อไหร่", "4. Schedule")}
      isRequired
      icon={CalendarClock}
      hint={tr("กำหนดช่วงเวลาออกอากาศของ Program นี้", "Set when this Program airs")}
      error={error}
    >
      {view ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <SummaryTile icon={Clock3} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-foreground">{view.title}</p>
              {view.hours && <p className="text-2xs text-muted-foreground">{view.hours}</p>}
              <p className="text-2xs text-muted-foreground">{view.range}</p>
            </div>
            {editButton}
          </div>
          {view.days.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {MONDAY_FIRST.map((day) => (
                <span
                  key={day.value}
                  className={
                    view.days.includes(day.value)
                      ? "rounded-md bg-info-muted px-2.5 py-1 text-2xs font-medium text-info"
                      : "rounded-md bg-muted px-2.5 py-1 text-2xs text-muted-foreground"
                  }
                >
                  {weekdayLabel(day, tr)}
                </span>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <SummaryTile icon={Clock3} />
          <p className="flex-1 text-xs text-muted-foreground">{tr("ยังไม่ได้ตั้งเวลา", "Not scheduled")}</p>
          {editButton}
        </div>
      )}
      {editing && (
        <EditScheduleModal
          schedule={schedule}
          showDateRangeCalendar
          isStartLocked={isStartLocked}
          playlistId={state.content.type === "playlist" ? state.content.playlistId : null}
          programName={state.name}
          onClose={() => setEditing(false)}
          onApply={(next) => {
            setEditing(false);
            onChange(next);
          }}
        />
      )}
    </EditCard>
  );
}
