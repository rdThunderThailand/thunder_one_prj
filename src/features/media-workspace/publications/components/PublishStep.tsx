"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CheckCircleIcon, WarningTriangleIcon } from "@/components/ui/icons";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../delivery-copy";
import type { ChannelListItem } from "../../channels/types";
import type { MediaAsset, ScheduleConflict } from "../types";
import { useDraftSummary, type DraftSummary } from "../hooks/useDraftSummary";
import type { EligibilityCheck } from "../publish-eligibility";
import { readOverlaps } from "../overlap-reading";
import { afterPublishSteps, nextAiring, publishBlocker, publishCaution, type NextAiring, type ScreenReach } from "../publish-outcome";
import { SYNC_PHASE_CHECKING, SYNC_PHASE_FAILED, syncPhaseView, type SyncPhaseRows } from "../sync-phase";
import { validateBasicInfo } from "../step-validation";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";
import { NotEnabledBox } from "./NotEnabledBox";
import { ProgramSummaryRail } from "./ProgramSummaryRail";
import { SplitSyncGroupNotice } from "./SplitSyncGroupNotice";
import { OverlapNotice, ScheduleSummary, StepHeading, WarningBox } from "./WizardParts";

export interface PublishStepProps {
  channels: ChannelListItem[];
  assets: MediaAsset[];
  conflicts: ScheduleConflict[];
  eligibilityChecks: EligibilityCheck[];
  /** Names of the Channels that cannot play this Program's YouTube live. */
  cannotPlay: string[];
  /** Names of the picked Groups when no screen is reached at all. */
  emptyGroups: string[];
  /** The Publish button's own gate. */
  isReady: boolean;
  /** Channels or media are still loading, so nothing can be called missing yet. */
  isLoading: boolean;
  /** The Layout is not Active; the notice above this step carries its fix (ADR 0114). */
  isLayoutBlocked: boolean;
  syncPhase: SyncPhaseRows;
  /** Ticks while the step stays open, so what it promises stays true. */
  now: Date;
  onStep: (step: number) => void;
}

export function PublishStep({
  channels,
  assets,
  conflicts,
  eligibilityChecks,
  cannotPlay,
  emptyGroups,
  isReady,
  isLoading,
  isLayoutBlocked,
  syncPhase,
  now,
  onStep,
}: PublishStepProps) {
  const tr = trFor(useAppLocale());
  const basicInfo = usePublicationDraftStore((state) => state.basicInfo);
  const channelIds = usePublicationDraftStore((s) => s.channelIds);
  const groupIds = usePublicationDraftStore((s) => s.groupIds);
  const scheduleDraft = usePublicationDraftStore((state) => state.schedule);
  const summary = useDraftSummary(channels, assets);
  const blocker =
    isReady || isLoading
      ? null
      : publishBlocker({
          checks: eligibilityChecks,
          basicInfoErrors: Object.values(validateBasicInfo(basicInfo, tr)),
          cannotPlay,
          emptyGroups,
          schedule: scheduleDraft,
          now,
        }, tr);
  const overlaps = readOverlaps(conflicts, summary.schedule, summary.reached, now, tr);
  const reach: ScreenReach = { ...summary.screens, lost: overlaps.lost };
  const next = summary.schedule && nextAiring(summary.schedule, now);
  const caution = publishCaution(next, reach, summary.contentEnd, tr);
  const cautionFix = caution?.fix;
  const phaseLines = syncPhaseView(syncPhase, summary.zoneSeconds, overlaps.mootIds, tr);

  return (
    <div className="flex flex-col gap-6">
      <StepHeading
        step={5}
        title={tr("ยืนยันและเผยแพร่", "Confirm and publish")}
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="flex min-w-0 flex-col gap-4">
          {blocker ? (
            <Banner
              title={tr("ยังเผยแพร่ไม่ได้", "Not ready to publish")}
              action={
                <Button
                  variant="outline"
                  onClick={() => onStep(blocker.fix.step)}
                >
                  {blocker.fix.label}
                </Button>
              }
            >
              {blocker.reason}
            </Banner>
          ) : isLayoutBlocked ? (
            <Banner title={tr("ยังเผยแพร่ไม่ได้", "Not ready to publish")}>{tr("Layout ยังไม่พร้อมใช้ แก้ได้จากแถบด้านบน", "The Layout is not Active yet. Fix it from the notice above.")}</Banner>
          ) : isReady && caution ? (
            <Banner
              title={caution.title}
              action={
                cautionFix && (
                  <Button
                    variant="outline"
                    onClick={() => onStep(cautionFix.step)}
                  >
                    {cautionFix.label}
                  </Button>
                )
              }
            >
              {caution.detail}
            </Banner>
          ) : isReady ? (
            <Banner
              title={tr("พร้อมเผยแพร่", "Ready to publish")}
              isReady
            >
              <StartText next={next} />
            </Banner>
          ) : (
            <Card className="p-5 text-sm text-muted-foreground">{tr("กำลังตรวจว่าพร้อมเผยแพร่หรือยัง…", "Checking if this is ready to publish…")}</Card>
          )}

          <div className={`grid grid-cols-1 gap-4 ${isReady ? "md:grid-cols-2" : ""}`}>
            {isReady && (
              <AfterPublishCard
                summary={summary}
                reach={reach}
                now={now}
              />
            )}
            <Card className="flex flex-col gap-4 p-5">
              <SectionHeading
                title={tr("เล่นเมื่อไหร่", "When to play")}
                subtitle={tr("ช่วงเวลาที่ตั้งไว้ในขั้น 3", "The time set in step 3")}
              />
              <ScheduleSummary summary={summary} />
              <OverlapNotice
                overlaps={overlaps}
                ending={tr("เวลาทับกันไม่ทำให้เผยแพร่ไม่ได้", "You can publish even when Programs overlap.")}
              />
              {typeof phaseLines === "string" && (
                <p className="text-sm text-muted-foreground">
                  {phaseLines === "checking" ? tr(...SYNC_PHASE_CHECKING) : tr(...SYNC_PHASE_FAILED)}
                </p>
              )}
              {Array.isArray(phaseLines) && phaseLines.length > 0 && (
                <WarningBox title={tr("จอในกลุ่มซิงค์", "Screens in a sync Group")}>
                  {phaseLines.map((line) => (
                    <p
                      key={line}
                      className="mt-0.5"
                    >
                      {line}
                    </p>
                  ))}
                </WarningBox>
              )}
              <SplitSyncGroupNotice
                channels={channels}
                selection={{ channelIds, groupIds }}
                zones={summary.type === "composition" ? summary.zones : null}
              />
            </Card>
            <NotEnabledBox
              title={tr("การแจ้งเตือน", "Notifications")}
              type="checkbox"
              options={[tr("แจ้งทางอีเมล", "By email"), tr("แจ้งในระบบ", "In the app")]}
            />
            <NotEnabledBox
              title={tr("สิทธิ์การแก้ไข", "Editing")}
              type="checkbox"
              options={[tr("แก้ไขได้หลังเผยแพร่", "Can be edited after publishing"), tr("ล็อกหลังเผยแพร่", "Locked after publishing")]}
            />
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <ProgramSummaryRail
            title={tr("สรุปก่อนเผยแพร่", "Summary before you publish")}
            summary={summary}
          />
          <Card className="p-4 text-sm text-foreground">
            {tr("หลังเผยแพร่ดูว่าจอเล่นอะไรอยู่ได้ที่", "After you publish, see what the screens are playing on")}{" "}
            <Link
              href="/media-workspace/now-next"
              className="font-semibold text-primary underline"
            >
              Now &amp; Next
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}

function StartText({ next }: { next: NextAiring | null }) {
  const tr = trFor(useAppLocale());
  if (!next) return tr("กดเผยแพร่ได้เลย", "You can publish now.");
  if (next.isNow) return tr("อยู่ในช่วงเวลาที่ตั้งไว้แล้ว จอจะเริ่มเล่นทันทีที่ได้รับ Program", "The set time has already started. The screens play as soon as they receive the Program.");
  return (
    <>
      {tr("จอจะเริ่มเล่นเองวันที่", "The screens start by themselves on")} <strong>{tr(`${next.date} เวลา ${next.time}`, `${next.date} at ${next.time}`)}</strong>
      {tr(" ไม่ได้เล่นทันทีที่กด", ", not the moment you publish")}
    </>
  );
}

function AfterPublishCard({ summary, reach, now }: { summary: DraftSummary; reach: ScreenReach; now: Date }) {
  const tr = trFor(useAppLocale());
  const steps =
    summary.schedule && summary.target.label
      ? afterPublishSteps(summary.schedule, { targetLabel: summary.target.label, isMuted: summary.isMuted, reach, contentEnd: summary.contentEnd }, now, tr)
      : [];
  if (steps.length === 0) return null;

  return (
    <Card className="flex flex-col gap-4 p-5">
      <SectionHeading
        title={tr("หลังกดเผยแพร่", "After you publish")}
        subtitle={tr("สิ่งที่จะเกิดขึ้นตามลำดับ", "What happens, in order")}
      />
      <ol className="flex flex-col">
        {steps.map((step, index) => (
          <li
            key={step.title}
            className="flex gap-3"
          >
            <div className="flex flex-col items-center">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-primary">
                {index + 1}
              </span>
              {index < steps.length - 1 && <span className="w-px flex-1 bg-border" />}
            </div>
            <div className={`min-w-0 wrap-anywhere ${index < steps.length - 1 ? "pb-4" : ""}`}>
              <p className="text-sm font-semibold text-foreground">{step.title}</p>
              <p className="text-sm text-muted-foreground">{step.detail}</p>
              {step.notes?.map((note) => (
                <p
                  key={note}
                  className="text-sm text-muted-foreground"
                >
                  {note}
                </p>
              ))}
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function SectionHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div>
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      <p className="text-sm text-muted-foreground">{subtitle}</p>
    </div>
  );
}

function Banner({ title, isReady = false, action, children }: { title: string; isReady?: boolean; action?: ReactNode; children: ReactNode }) {
  const Icon = isReady ? CheckCircleIcon : WarningTriangleIcon;
  return (
    <div
      role="status"
      className={`flex flex-wrap items-center gap-4 rounded-2xl border p-5 ${isReady ? "border-success/30 bg-success-muted" : "border-warning/30 bg-warning-muted"}`}
    >
      <Icon className={`h-10 w-10 shrink-0 text-4xl ${isReady ? "text-success" : "text-warning"}`} />
      <div className="min-w-0 flex-1 wrap-anywhere">
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        <p className="text-sm text-foreground">{children}</p>
      </div>
      {action}
    </div>
  );
}
