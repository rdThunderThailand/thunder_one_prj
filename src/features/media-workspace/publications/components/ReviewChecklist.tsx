import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { CheckCircleIcon, ExternalLinkIcon, WarningTriangleIcon } from "@/components/ui/icons";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../delivery-copy";
import type { ContentBlock } from "../content-problems";
import type { EligibilityCheck, EligibilityStatus } from "../publish-eligibility";
import { countText } from "../program-text";
import { cannotPlayReason, emptyGroupReason } from "../publish-outcome";
import { PublishErrorFix } from "./PublishErrorFix";

/** Step 4 checklist. What could not be measured is named at the bottom, never shown as passed. */
export function ReviewChecklist({
  checks,
  contentBlock,
  cannotPlay,
  emptyGroups,
  hasProblemChannels,
  hasNoScreen,
  isReady,
  isLoading,
  geometryStatus,
  offlineCount,
  onStep,
}: {
  checks: EligibilityCheck[];
  /** What Core would refuse about the files inside the content. */
  contentBlock: ContentBlock | null;
  /** Names of the Channels that cannot play this Program's YouTube live. */
  cannotPlay: string[];
  /** Names of the picked Groups without a screen. */
  emptyGroups: string[];
  /** A picked Channel was deleted or is not Active; the notice above the step removes it. */
  hasProblemChannels: boolean;
  /** The whole selection reaches no screen, so Publish is refused. */
  hasNoScreen: boolean;
  /** The Publish button's own gate, so this card never says ready while the button is locked. */
  isReady: boolean;
  isLoading: boolean;
  geometryStatus: EligibilityStatus;
  offlineCount: number;
  onStep: (step: number) => void;
}) {
  const tr = trFor(useAppLocale());
  const statusOf = (id: EligibilityCheck["id"]) => checks.find((check) => check.id === id)?.status ?? "unknown";
  const targets = statusOf("targets");
  const rows: { status: EligibilityStatus; pass: string; fail: ReactNode; unknown: string }[] = [
    {
      status: contentBlock ? "fail" : statusOf("content"),
      pass: tr("สื่อพร้อมเล่น", "Content is ready"),
      fail: contentBlock ? (
        <span className="min-w-0 wrap-anywhere">
          {contentBlock.reason}{" "}
          <PublishErrorFix
            fix={contentBlock.fix}
            onStep={onStep}
          />
        </span>
      ) : (
        tr("ยังไม่ได้เลือกสื่อ", "No content chosen yet")
      ),
      unknown: tr("สื่อที่เลือกไว้", "the chosen content"),
    },
    ...(hasNoScreen
      ? []
      : [
          {
            status: targets === "pass" && offlineCount > 0 ? ("fail" as const) : targets,
            pass: tr("เลือกจอแล้ว และจอออนไลน์", "Screens chosen and online"),
            fail: targets === "pass" ? tr(`เลือกจอแล้ว แต่ออฟไลน์ ${offlineCount} จอ`, `Screens chosen, but ${countText(offlineCount, "screen", tr)} offline`) : tr("ยังไม่ได้เลือกจอ", "No screens chosen yet"),
            unknown: tr("จอที่เลือกไว้", "the chosen screens"),
          },
        ]),
    ...(emptyGroups.length > 0
      ? [{ status: "fail" as const, pass: tr("ทุก Group มีจอ", "Every Group has a screen"), fail: <EmptyGroupText names={emptyGroups} hasNoScreen={hasNoScreen} />, unknown: "" }]
      : []),
    ...(hasProblemChannels
      ? [{ status: "fail" as const, pass: tr("ทุก Channel ใช้งานได้", "Every Channel can be used"), fail: tr("มี Channel ที่ใช้ไม่ได้แล้ว แก้ได้จากแถบด้านบน", "A chosen Channel can no longer be used. Fix it from the notice above."), unknown: "" }]
      : []),
    ...(cannotPlay.length > 0 ? [{ status: "fail" as const, pass: tr("จอเล่น YouTube live ได้", "The screens can play YouTube live"), fail: cannotPlayReason(cannotPlay, tr), unknown: "" }] : []),
    { status: statusOf("schedule"), pass: tr("ตารางเวลาถูกต้อง", "The schedule is valid"), fail: tr("ตารางเวลายังใช้ไม่ได้", "The schedule is not valid yet"), unknown: tr("ตารางเวลา", "the schedule") },
    {
      status: statusOf("conflicts"),
      pass: tr("ไม่มี Program ที่ความสำคัญสูงกว่า", "No Program with a higher priority"),
      fail: tr("มี Program ที่ความสำคัญสูงกว่า", "There is a Program with a higher priority"),
      unknown: tr("เวลาทับกับ Program อื่นหรือไม่", "whether other Programs overlap"),
    },
    { status: geometryStatus, pass: tr("ขนาดภาพพอดีกับจอ", "The picture fits the screens"), fail: tr("ขนาดภาพไม่พอดีกับบางจอ", "The picture does not fit some screens"), unknown: tr("ขนาดภาพพอดีกับจอหรือไม่", "whether the picture fits the screens") },
  ];
  const unknown = rows.filter((row) => row.status === "unknown").map((row) => row.unknown);

  return (
    <Card className="p-4">
      <h2 className="text-base font-semibold text-foreground">{tr("รายการตรวจสอบ", "Checklist")}</h2>
      <p className={`mt-2 text-base font-semibold ${isLoading ? "text-muted-foreground" : isReady ? "text-success" : "text-warning"}`}>
        {isLoading ? tr("กำลังตรวจ…", "Checking…") : isReady ? tr("พร้อมเผยแพร่", "Ready to publish") : tr("ยังเผยแพร่ไม่ได้", "Not ready to publish")}
      </p>
      <ul className="mt-3 flex flex-col gap-3 text-sm text-foreground">
        {rows.map((row) =>
          row.status === "unknown" ? null : (
            <li
              key={row.pass}
              className="flex items-start gap-2"
            >
              {row.status === "pass" ? (
                <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-success" />
              ) : (
                <WarningTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
              )}
              {row.status === "pass" ? row.pass : row.fail}
            </li>
          ),
        )}
      </ul>
      {unknown.length > 0 && <p className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground">{`${tr("ยังตรวจไม่ได้", "Not checked yet")}: ${unknown.join(", ")}`}</p>}
    </Card>
  );
}

function EmptyGroupText({ names, hasNoScreen }: { names: string[]; hasNoScreen: boolean }) {
  const tr = trFor(useAppLocale());
  return (
    <span>
      {emptyGroupReason(names, tr)}
      {!hasNoScreen && tr(" จะเล่นเฉพาะจออื่นที่เลือก", " Only the other chosen screens will play.")}{" "}
      <Link
        href="/media-workspace/channel-groups"
        target="_blank"
        rel="noreferrer"
        aria-label={tr("เปิดหน้า Channel Groups ในแท็บใหม่", "Open Channel Groups in a new tab")}
        title={tr("เปิดหน้า Channel Groups ในแท็บใหม่", "Open Channel Groups in a new tab")}
        className="-my-2 inline-flex h-8 w-8 items-center justify-center rounded-md align-middle text-primary hover:bg-accent"
      >
        <ExternalLinkIcon className="h-4 w-4" />
      </Link>
    </span>
  );
}
