"use client";

import { useMemo, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CheckIcon } from "@/components/ui/icons";
import { PreviewPanel } from "@/features/media-workspace/preview/PreviewPanel";
import type { ChannelListItem } from "../../channels/types";
import type { MediaAsset, Priority, ScheduleConflict } from "../types";
import type { EligibilityCheck, EligibilityStatus } from "../publish-eligibility";
import { summarizeGeometryFit } from "../channels-logic";
import { useDraftSummary, type DraftSummary } from "../hooks/useDraftSummary";
import { programSentence } from "../program-text";
import { syncPhaseView, type SyncPhaseRows } from "../sync-phase";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";
import { ReviewChecklist } from "./ReviewChecklist";
import { ReviewContent } from "./ReviewContent";
import { ReviewTargets } from "./ReviewTargets";
import { ReviewTimeline } from "./ReviewTimeline";
import { ReviewWarnings } from "./ReviewWarnings";
import { SplitSyncGroupNotice } from "./SplitSyncGroupNotice";
import { CardHeading, FactRows, ScheduleFacts, StepHeading } from "./WizardParts";

export interface ReviewStepProps {
  channels: ChannelListItem[];
  assets: MediaAsset[];
  conflicts: ScheduleConflict[];
  checkingConflicts: boolean;
  conflictsError: string | null;
  eligibilityChecks: EligibilityCheck[];
  /** Names of the Channels that cannot play this Program's YouTube live. */
  cannotPlay: string[];
  /** Names of the picked Groups without a screen. */
  emptyGroups: string[];
  /** The whole selection reaches no screen, so Publish is refused. */
  hasNoScreen: boolean;
  isReady: boolean;
  isLoading: boolean;
  aspectRatio: string | null;
  fitCheckFailed: boolean;
  syncPhase: SyncPhaseRows;
  onEditProgram: () => void;
}

export function ReviewStep({
  channels,
  assets,
  conflicts,
  checkingConflicts,
  conflictsError,
  eligibilityChecks,
  cannotPlay,
  emptyGroups,
  hasNoScreen,
  isReady,
  isLoading,
  aspectRatio,
  fitCheckFailed,
  syncPhase,
  onEditProgram,
}: ReviewStepProps) {
  const channelIds = usePublicationDraftStore((state) => state.channelIds);
  const groupIds = usePublicationDraftStore((state) => state.groupIds);
  const groupNamesById = usePublicationDraftStore((state) => state.groupNamesById);
  const summary = useDraftSummary(channels, assets);
  const { stage, zones } = summary;

  const geometry = useMemo(() => summarizeGeometryFit(channels, channelIds, aspectRatio), [channels, channelIds, aspectRatio]);
  const geometryStatus: EligibilityStatus =
    fitCheckFailed || !aspectRatio || !channelIds.length || geometry.unprofiled.length ? "unknown" : geometry.unfitting.length ? "fail" : "pass";
  // Loose media has no loop length, so its length stays unknown for the phase check.
  const phaseLines = syncPhaseView(syncPhase, summary.zoneSeconds);
  // A screen that cannot play this Program does not start when it is back online.
  const startWhenOnline = summary.screens.offline.filter((name) => !cannotPlay.includes(name));
  const statusOf = (id: EligibilityCheck["id"]) => eligibilityChecks.find((check) => check.id === id)?.status ?? "unknown";

  return (
    <div className="flex flex-col gap-6">
      <StepHeading
        step={4}
        title="ตรวจสอบก่อนเผยแพร่"
        action={
          <Button
            variant="outline"
            onClick={onEditProgram}
          >
            แก้ Program
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <ReviewCard
              index={1}
              title="สื่อที่เล่น"
              status={statusOf("content")}
            >
              <ReviewContent summary={summary} />
            </ReviewCard>
            <ReviewCard
              index={2}
              title="เล่นที่ไหน"
              status={cannotPlay.length > 0 || hasNoScreen ? "fail" : statusOf("targets")}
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
              title="เล่นเมื่อไหร่"
              status={statusOf("schedule")}
            >
              {summary.scheduleText ? (
                <ScheduleFacts
                  text={summary.scheduleText}
                  timezone={summary.timezoneText}
                />
              ) : (
                <p className="text-sm text-muted-foreground">ยังไม่ได้ตั้งเวลา</p>
              )}
            </ReviewCard>
            <ReviewCard
              index={4}
              title="เล่นแบบไหน"
              status={statusOf("content")}
            >
              <FactRows
                rows={playbackFacts(summary)}
                className="divide-y divide-border"
              />
            </ReviewCard>
          </div>

          <Card className="grid grid-cols-1 gap-6 p-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
            <PreviewPanel
              title="ตัวอย่างบนจอ"
              preview={stage.preview}
              assets={assets}
              loading={stage.loading}
              error={stage.error}
              emptyMessage="ยังไม่มีตัวอย่าง"
            />
            <ReviewTimeline
              name={summary.name}
              priority={summary.priority.id as Priority}
              schedule={summary.schedule}
              conflicts={conflicts}
              isChecked={!checkingConflicts && !conflictsError}
            />
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card className="p-4">
            <h2 className="text-base font-semibold text-foreground">สรุป Program</h2>
            <p className="mt-2 break-words text-base font-semibold text-foreground">{summary.name || "ยังไม่ได้ตั้งชื่อ Program"}</p>
            <p className="mt-1 text-sm leading-6 text-foreground">
              {programSentence({ ...summary, content: summary.contentName }).map((phrase, index) =>
                phrase.isStrong ? <strong key={index}>{phrase.text}</strong> : <span key={index}>{phrase.text}</span>,
              )}
            </p>
          </Card>
          <ReviewChecklist
            checks={eligibilityChecks}
            cannotPlay={cannotPlay}
            emptyGroups={emptyGroups}
            hasNoScreen={hasNoScreen}
            isReady={isReady}
            isLoading={isLoading}
            geometryStatus={geometryStatus}
            offlineCount={summary.screens.offline.length}
          />
          <ReviewWarnings
            conflicts={conflicts}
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

function playbackFacts({ type, sound, repeat, playback, priority }: DraftSummary) {
  const priorityFact = { label: "ความสำคัญ", value: priority.label };
  if (type === "composition") return [{ label: "วิธีเล่น", value: "ตามที่ตั้งไว้ในแต่ละ Zone" }, priorityFact];
  return [
    ...(sound ? [{ label: "เสียง", value: sound }] : []),
    ...(playback ? [{ label: "ลำดับการเล่น", value: playback.playMode === "shuffle" ? "สุ่มลำดับ" : "เล่นตามลำดับ" }] : []),
    { label: "การวนซ้ำ", value: repeat },
    priorityFact,
  ];
}

function ReviewCard({ index, title, status, children }: { index: number; title: string; status: EligibilityStatus; children: ReactNode }) {
  return (
    <Card className="flex min-w-0 flex-col gap-3 p-4">
      <CardHeading
        index={index}
        title={title}
      />
      {children}
      <p className={`mt-auto flex items-center gap-1.5 pt-3 text-sm font-semibold ${status === "pass" ? "text-success" : status === "fail" ? "text-warning" : "text-muted-foreground"}`}>
        {status === "pass" && <CheckIcon className="h-4 w-4" />}
        {status === "pass" ? "พร้อม" : status === "fail" ? "ต้องแก้ก่อนเผยแพร่" : "ยังตรวจไม่ได้"}
      </p>
    </Card>
  );
}
