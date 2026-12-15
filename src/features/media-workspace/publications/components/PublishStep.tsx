"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CheckCircleIcon, WarningTriangleIcon } from "@/components/ui/icons";
import type { ChannelListItem } from "../../channels/types";
import type { MediaAsset, ScheduleConflict } from "../types";
import { useDraftSummary, type DraftSummary } from "../hooks/useDraftSummary";
import type { EligibilityCheck } from "../publish-eligibility";
import { afterPublishSteps, nextAiring, publishBlocker } from "../publish-outcome";
import { validateBasicInfo } from "../step-validation";
import { usePublicationDraftStore } from "../store/usePublicationDraftStore";
import { NotEnabledBox } from "./NotEnabledBox";
import { ProgramSummaryRail } from "./ProgramSummaryRail";
import { OverlapNotice, ScheduleFacts, StepHeading } from "./WizardParts";

export interface PublishStepProps {
  channels: ChannelListItem[];
  assets: MediaAsset[];
  conflicts: ScheduleConflict[];
  eligibilityChecks: EligibilityCheck[];
  /** Names of the Channels that cannot play this Program's YouTube live. */
  cannotPlay: string[];
  /** The Publish button's own gate. */
  isReady: boolean;
  /** Channels or media are still loading, so nothing can be called missing yet. */
  isLoading: boolean;
  /** The Layout is not Active; the notice above this step carries its fix (ADR 0114). */
  isLayoutBlocked: boolean;
  onStep: (step: number) => void;
}

export function PublishStep({ channels, assets, conflicts, eligibilityChecks, cannotPlay, isReady, isLoading, isLayoutBlocked, onStep }: PublishStepProps) {
  const basicInfo = usePublicationDraftStore((state) => state.basicInfo);
  const scheduleDraft = usePublicationDraftStore((state) => state.schedule);
  const summary = useDraftSummary(channels, assets);
  const blocker =
    isReady || isLoading
      ? null
      : publishBlocker({ checks: eligibilityChecks, basicInfoErrors: Object.values(validateBasicInfo(basicInfo)), cannotPlay, schedule: scheduleDraft });

  return (
    <div className="flex flex-col gap-6">
      <StepHeading
        step={5}
        title="ยืนยันและเผยแพร่"
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="flex min-w-0 flex-col gap-4">
          {blocker ? (
            <Banner
              title="ยังเผยแพร่ไม่ได้"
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
            <Banner title="ยังเผยแพร่ไม่ได้">Layout ยังไม่พร้อมใช้ แก้ได้จากแถบด้านบน</Banner>
          ) : isReady ? (
            <Banner
              title="พร้อมเผยแพร่"
              isReady
            >
              <StartText summary={summary} />
            </Banner>
          ) : (
            <Card className="p-5 text-sm text-muted-foreground">กำลังตรวจว่าพร้อมเผยแพร่หรือยัง…</Card>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <AfterPublishCard summary={summary} />
            <Card className="flex flex-col gap-4 p-5">
              <SectionHeading
                title="เล่นเมื่อไหร่"
                subtitle="ช่วงเวลาที่ตั้งไว้ในขั้น 3"
              />
              {summary.scheduleText ? (
                <ScheduleFacts
                  text={summary.scheduleText}
                  timezone={summary.timezoneText}
                />
              ) : (
                <p className="text-sm text-muted-foreground">ยังไม่ได้ตั้งเวลา</p>
              )}
              <OverlapNotice
                conflicts={conflicts}
                ending="เวลาทับกันไม่ทำให้เผยแพร่ไม่ได้"
              />
            </Card>
            <NotEnabledBox
              title="การแจ้งเตือน"
              type="checkbox"
              options={["แจ้งทางอีเมล", "แจ้งในระบบ"]}
            />
            <NotEnabledBox
              title="สิทธิ์การแก้ไข"
              type="checkbox"
              options={["แก้ไขได้หลังเผยแพร่", "ล็อกหลังเผยแพร่"]}
            />
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <ProgramSummaryRail
            title="สรุปก่อนเผยแพร่"
            summary={summary}
          />
          <Card className="p-4 text-sm text-foreground">
            หลังเผยแพร่ดูว่าจอเล่นอะไรอยู่ได้ที่{" "}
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

function StartText({ summary }: { summary: DraftSummary }) {
  const next = summary.schedule && nextAiring(summary.schedule);
  if (!next) return "กดเผยแพร่ได้เลย";
  if (next.isNow) return "อยู่ในช่วงเวลาที่ตั้งไว้แล้ว จอจะเริ่มเล่นทันทีที่ได้รับ Program";
  return (
    <>
      จอจะเริ่มเล่นเองวันที่ <strong>{`${next.date} เวลา ${next.time}`}</strong> ไม่ได้เล่นทันทีที่กด
    </>
  );
}

function AfterPublishCard({ summary }: { summary: DraftSummary }) {
  const steps =
    summary.schedule && summary.target.label
      ? afterPublishSteps(summary.schedule, { targetLabel: summary.target.label, isMuted: summary.isMuted })
      : [];

  return (
    <Card className="flex flex-col gap-4 p-5">
      <SectionHeading
        title="หลังกดเผยแพร่"
        subtitle="สิ่งที่จะเกิดขึ้นตามลำดับ"
      />
      {steps.length === 0 && <p className="text-sm text-muted-foreground">เลือกจอและตั้งเวลาให้ครบก่อน จึงจะบอกได้ว่าจอเริ่มเล่นเมื่อไหร่</p>}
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
            <div className={index < steps.length - 1 ? "pb-4" : ""}>
              <p className="text-sm font-semibold text-foreground">{step.title}</p>
              <p className="text-sm text-muted-foreground">{step.detail}</p>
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
      <div className="min-w-0 flex-1">
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        <p className="text-sm text-foreground">{children}</p>
      </div>
      {action}
    </div>
  );
}
