"use client";

import { useMemo, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CheckIcon } from "@/components/ui/icons";
import { PreviewPanel } from "@/features/media-workspace/preview/PreviewPanel";
import { useAppLocale } from "@/lib/use-app-locale";
import type { ChannelListItem } from "../../channels/types";
import type { MediaAsset, Priority, ScheduleConflict } from "../types";
import type { ContentBlock } from "../content-problems";
import type { EligibilityCheck, EligibilityStatus } from "../publish-eligibility";
import { summarizeGeometryFit } from "../channels-logic";
import { useDraftSummary, type DraftSummary } from "../hooks/useDraftSummary";
import { programSentence } from "../program-text";
import { readOverlaps } from "../overlap-reading";
import { syncPhaseView, type SyncPhaseRows } from "../sync-phase";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";
import { trFor, type Tr } from "../delivery-copy";
import { ReviewChecklist } from "./ReviewChecklist";
import { ReviewContent } from "./ReviewContent";
import { ReviewTargets } from "./ReviewTargets";
import { ReviewTimeline } from "./ReviewTimeline";
import { ReviewWarnings } from "./ReviewWarnings";
import { SplitSyncGroupNotice } from "./SplitSyncGroupNotice";
import { CardHeading, FactRows, ScheduleSummary, StepHeading } from "./WizardParts";

export interface ReviewStepProps {
  channels: ChannelListItem[];
  assets: MediaAsset[];
  conflicts: ScheduleConflict[];
  checkingConflicts: boolean;
  conflictsError: string | null;
  eligibilityChecks: EligibilityCheck[];
  /** What Core would refuse about the files inside the content. */
  contentBlock: ContentBlock | null;
  /** Names of the Channels that cannot play this Program's YouTube live. */
  cannotPlay: string[];
  /** Names of the picked Groups without a screen. */
  emptyGroups: string[];
  /** A picked Channel was deleted or is not Active; the notice above this step removes it. */
  hasProblemChannels: boolean;
  /** The whole selection reaches no screen, so Publish is refused. */
  hasNoScreen: boolean;
  isReady: boolean;
  isLoading: boolean;
  aspectRatio: string | null;
  fitCheckFailed: boolean;
  syncPhase: SyncPhaseRows;
  onEditProgram: () => void;
  onStep: (step: number) => void;
}

export function ReviewStep({
  channels,
  assets,
  conflicts,
  checkingConflicts,
  conflictsError,
  eligibilityChecks,
  contentBlock,
  cannotPlay,
  emptyGroups,
  hasProblemChannels,
  hasNoScreen,
  isReady,
  isLoading,
  aspectRatio,
  fitCheckFailed,
  syncPhase,
  onEditProgram,
  onStep,
}: ReviewStepProps) {
  const tr = trFor(useAppLocale());
  const channelIds = usePublicationDraftStore((state) => state.channelIds);
  const groupIds = usePublicationDraftStore((state) => state.groupIds);
  const groupNamesById = usePublicationDraftStore((state) => state.groupNamesById);
  const summary = useDraftSummary(channels, assets);
  const { stage, zones } = summary;
  const overlaps = readOverlaps(conflicts, summary.airedSchedule, summary.reached, undefined, tr);

  const geometry = useMemo(() => summarizeGeometryFit(channels, channelIds, aspectRatio), [channels, channelIds, aspectRatio]);
  const geometryStatus: EligibilityStatus =
    fitCheckFailed || !aspectRatio || !channelIds.length || geometry.unprofiled.length ? "unknown" : geometry.unfitting.length ? "fail" : "pass";
  // Loose media has no loop length, so its length stays unknown for the phase check.
  const phaseLines = syncPhaseView(syncPhase, summary.zoneSeconds, overlaps.mootIds, tr);
  // A screen that cannot play this Program does not start when it is back online.
  const startWhenOnline = summary.screens.offline.filter((name) => !cannotPlay.includes(name));
  const statusOf = (id: EligibilityCheck["id"]) => eligibilityChecks.find((check) => check.id === id)?.status ?? "unknown";

  return (
    <div className="flex flex-col gap-6">
      <StepHeading
        step={4}
        title={tr("ตรวจสอบก่อนเผยแพร่", "Review before you publish")}
        action={
          <Button
            variant="outline"
            onClick={onEditProgram}
          >
            {tr("แก้ Program", "Edit Program")}
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <ReviewCard
              index={1}
              title={tr("สื่อที่เล่น", "Content")}
              status={contentBlock ? "fail" : statusOf("content")}
            >
              <ReviewContent summary={summary} />
            </ReviewCard>
            <ReviewCard
              index={2}
              title={tr("เล่นที่ไหน", "Where to play")}
              status={cannotPlay.length > 0 || hasNoScreen || hasProblemChannels ? "fail" : statusOf("targets")}
            >
              <ReviewTargets
                channels={channels}
                channelIds={channelIds}
                groupIds={groupIds}
                groupNamesById={groupNamesById}
              />
            </ReviewCard>
            <ReviewCard
              index={3}
              title={tr("เล่นเมื่อไหร่", "When to play")}
              status={statusOf("schedule")}
            >
              <ScheduleSummary summary={summary} />
            </ReviewCard>
            <ReviewCard
              index={4}
              title={tr("เล่นแบบไหน", "How to play")}
              status={statusOf("content")}
            >
              <FactRows
                rows={playbackFacts(summary, tr)}
                className="divide-y divide-border"
              />
            </ReviewCard>
          </div>

          <Card className="grid grid-cols-1 gap-6 p-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
            <PreviewPanel
              title={tr("ตัวอย่างบนจอ", "Preview on the screen")}
              preview={stage.preview}
              assets={assets}
              loading={stage.loading}
              error={stage.error}
              emptyMessage={tr("ยังไม่มีตัวอย่าง", "No preview yet")}
            />
            <ReviewTimeline
              name={summary.name}
              priority={summary.priority.id as Priority}
              schedule={summary.airedSchedule}
              conflicts={conflicts}
              overlaps={overlaps}
              isChecked={!checkingConflicts && !conflictsError}
            />
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card className="p-4">
            <h2 className="text-base font-semibold text-foreground">{tr("สรุป Program", "Program summary")}</h2>
            <p className="mt-2 break-words text-base font-semibold text-foreground">{summary.name || tr("ยังไม่ได้ตั้งชื่อ Program", "No Program name yet")}</p>
            <p className="mt-1 text-sm leading-6 wrap-anywhere text-foreground">
              {programSentence({ ...summary, content: summary.contentName }, tr).map((phrase, index) =>
                phrase.isStrong ? <strong key={index}>{phrase.text}</strong> : <span key={index}>{phrase.text}</span>,
              )}
            </p>
          </Card>
          <ReviewChecklist
            checks={eligibilityChecks}
            contentBlock={contentBlock}
            cannotPlay={cannotPlay}
            emptyGroups={emptyGroups}
            hasProblemChannels={hasProblemChannels}
            hasNoScreen={hasNoScreen}
            isReady={isReady}
            isLoading={isLoading}
            geometryStatus={geometryStatus}
            offlineCount={summary.screens.offline.length}
            onStep={onStep}
          />
          <ReviewWarnings
            overlaps={overlaps}
            checkingConflicts={checkingConflicts}
            conflictsError={conflictsError}
            offlineNames={startWhenOnline}
            geometry={geometry}
            syncPhaseLines={phaseLines}
          />
          <SplitSyncGroupNotice
            channels={channels}
            selection={{ channelIds, groupIds }}
            zones={summary.type === "composition" ? zones : null}
          />
        </div>
      </div>
    </div>
  );
}

function playbackFacts({ type, sound, repeat, playback, priority }: DraftSummary, tr: Tr) {
  const priorityFact = { label: tr("ความสำคัญ", "Priority"), value: tr(priority.label, priority.labelEn) };
  if (type === "composition") return [{ label: tr("วิธีเล่น", "Playback"), value: tr("ตามที่ตั้งไว้ในแต่ละ Zone", "As set in each Zone") }, priorityFact];
  return [
    ...(sound ? [{ label: tr("เสียง", "Sound"), value: sound }] : []),
    ...(playback ? [{ label: tr("ลำดับการเล่น", "Play order"), value: playback.playMode === "shuffle" ? tr("สุ่มลำดับ", "Shuffle") : tr("เล่นตามลำดับ", "In order") }] : []),
    { label: tr("การวนซ้ำ", "Repeat"), value: repeat },
    priorityFact,
  ];
}

function ReviewCard({ index, title, status, children }: { index: number; title: string; status: EligibilityStatus; children: ReactNode }) {
  const tr = trFor(useAppLocale());
  return (
    <Card className="flex min-w-0 flex-col gap-3 p-4">
      <CardHeading
        index={index}
        title={title}
      />
      {children}
      <p className={`mt-auto flex items-center gap-1.5 pt-3 text-sm font-semibold ${status === "pass" ? "text-success" : status === "fail" ? "text-warning" : "text-muted-foreground"}`}>
        {status === "pass" && <CheckIcon className="h-4 w-4" />}
        {status === "pass" ? tr("พร้อม", "Ready") : status === "fail" ? tr("ต้องแก้ก่อนเผยแพร่", "Fix before you publish") : tr("ยังตรวจไม่ได้", "Not checked yet")}
      </p>
    </Card>
  );
}
