"use client";

import { useState, type ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { ChevronDownIcon } from "@/components/ui/icons";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../delivery-copy";
import type { MediaAsset, ScheduleConflict } from "../types";
import type { ChannelListItem } from "../../channels/types";
import { priorities } from "../mock-data";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";
import { useDraftSummary } from "../hooks/useDraftSummary";
import { HowToPlayPanel } from "./HowToPlayPanel";
import { NotEnabledBox } from "./NotEnabledBox";
import { ProgramSummaryRail } from "./ProgramSummaryRail";
import { ScheduleStep } from "./ScheduleStep";
import { readOverlaps } from "../overlap-reading";
import type { SyncPhaseRows } from "../sync-phase";
import { WhereToPlayPanel } from "./WhereToPlayPanel";
import { CardHeading, StepHeading } from "./WizardParts";

export interface ProgramStepProps {
  channels: ChannelListItem[];
  loadingChannels: boolean;
  channelsError: string | null;
  aspectRatio: string | null;
  fitCheckFailed: boolean;
  assets: MediaAsset[];
  conflicts: ScheduleConflict[];
  checkingConflicts: boolean;
  conflictsError: string | null;
  syncPhase: SyncPhaseRows;
  showFieldErrors: boolean;
}

export function ProgramStep({
  channels,
  loadingChannels,
  channelsError,
  aspectRatio,
  fitCheckFailed,
  assets,
  conflicts,
  checkingConflicts,
  conflictsError,
  syncPhase,
  showFieldErrors,
}: ProgramStepProps) {
  const tr = trFor(useAppLocale());
  // Bumped when How to Play changes the Playlist's or Layout's playback, so the rail reloads its preview (ADR 0083).
  const [contentRevision, setContentRevision] = useState(0);
  const summary = useDraftSummary(channels, assets, contentRevision);

  return (
    <div className="flex flex-col gap-6">
      <StepHeading
        step={3}
        title={tr("ตั้งค่า Program", "Set up Program")}
        subtitle={tr("เลือกจอ เวลา และวิธีเล่น", "Choose the screens, the time and how it plays")}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 gap-6 min-[1400px]:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <ProgramColumn
              index={1}
              title={tr("เล่นที่ไหน", "Where to play")}
            >
              <WhereToPlayPanel
                channels={channels}
                loadingChannels={loadingChannels}
                channelsError={channelsError}
                aspectRatio={aspectRatio}
                fitCheckFailed={fitCheckFailed}
                zones={summary.type === "composition" ? summary.zones : null}
              />
            </ProgramColumn>

            <ProgramColumn
              index={2}
              title={tr("เล่นเมื่อไหร่", "When to play")}
            >
              <ScheduleStep
                overlaps={readOverlaps(conflicts, summary.airedSchedule, summary.reached, undefined, tr)}
                checkingConflicts={checkingConflicts}
                conflictsError={conflictsError}
                syncPhase={syncPhase}
                ownZoneSeconds={summary.zones?.map((zone) => zone.seconds) ?? null}
                contentEnd={summary.contentEnd}
                showErrors={showFieldErrors}
              />
            </ProgramColumn>

            <ProgramColumn
              index={3}
              title={tr("เล่นแบบไหน", "How to play")}
            >
              <HowToPlayPanel
                assets={assets}
                summary={summary}
                onContentChanged={() => setContentRevision((n) => n + 1)}
              />
            </ProgramColumn>
          </div>

          <AdditionalSettings />
        </div>

        <ProgramSummaryRail
          title={tr("สรุป Program", "Program summary")}
          summary={summary}
        />
      </div>
    </div>
  );
}

function ProgramColumn({ index, title, children }: { index: number; title: string; children: ReactNode }) {
  return (
    <Card className="flex flex-col gap-4 p-5">
      <CardHeading
        index={index}
        title={title}
      />
      {children}
    </Card>
  );
}

/** Priority lived on step 2 (Frame 2) deliberately; ver02 moves it here. `basicInfo.priorityId`
 *  is unchanged — only the control's home moves. */
function AdditionalSettings() {
  const tr = trFor(useAppLocale());
  const basicInfo = usePublicationDraftStore((s) => s.basicInfo);
  const setBasicInfo = usePublicationDraftStore((s) => s.setBasicInfo);
  const priorityId = basicInfo.priorityId;

  return (
    <Card className="grid grid-cols-1 gap-6 p-5 md:grid-cols-2">
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="program-priority"
          className="text-base font-semibold text-foreground"
        >
          {tr("ความสำคัญ", "Priority")}
        </label>
        <p
          id="program-priority-hint"
          className="text-sm text-muted-foreground"
        >
          {tr("ถ้าเวลาทับกับ Program อื่น Program ที่ความสำคัญสูงกว่าจะได้เล่น", "When Programs overlap, the one with the higher priority plays")}
        </p>
        <div className="relative mt-1">
          <span
            className={`pointer-events-none absolute left-3 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full ${
              priorities.find((p) => p.id === priorityId)?.color ?? "bg-success"
            }`}
          />
          <select
            id="program-priority"
            aria-describedby="program-priority-hint"
            value={priorityId}
            onChange={(e) => setBasicInfo({ ...basicInfo, priorityId: e.target.value })}
            className="w-full appearance-none rounded-lg border border-border bg-card py-2.5 pl-7 pr-9 text-sm text-foreground outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/30"
          >
            {priorities.map((p) => (
              <option
                key={p.id}
                value={p.id}
              >
                {tr(p.label, p.labelEn)}
              </option>
            ))}
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        </div>
      </div>

      <NotEnabledBox
        title={tr("เมื่อจอออฟไลน์", "When a screen is offline")}
        type="radio"
        options={[
          tr("เล่นเนื้อหาล่าสุดที่เก็บไว้ในเครื่อง", "Play the last content kept on the screen"),
          tr("แสดงข้อความว่าจอออฟไลน์", "Show a message that the screen is offline"),
          tr("ไม่ทำอะไร", "Do nothing"),
        ]}
      />
    </Card>
  );
}
