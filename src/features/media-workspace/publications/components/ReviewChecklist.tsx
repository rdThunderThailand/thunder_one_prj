import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { CheckCircleIcon, ExternalLinkIcon, WarningTriangleIcon } from "@/components/ui/icons";
import type { EligibilityCheck, EligibilityStatus } from "../publish-eligibility";
import { cannotPlayReason, emptyGroupReason } from "../publish-outcome";

/** Step 4 checklist. What could not be measured is named at the bottom, never shown as passed. */
export function ReviewChecklist({
  checks,
  cannotPlay,
  emptyGroups,
  hasNoScreen,
  isReady,
  isLoading,
  geometryStatus,
  offlineCount,
}: {
  checks: EligibilityCheck[];
  /** Names of the Channels that cannot play this Program's YouTube live. */
  cannotPlay: string[];
  /** Names of the picked Groups without a screen. */
  emptyGroups: string[];
  /** The whole selection reaches no screen, so Publish is refused. */
  hasNoScreen: boolean;
  /** The Publish button's own gate, so this card never says ready while the button is locked. */
  isReady: boolean;
  isLoading: boolean;
  geometryStatus: EligibilityStatus;
  offlineCount: number;
}) {
  const statusOf = (id: EligibilityCheck["id"]) => checks.find((check) => check.id === id)?.status ?? "unknown";
  const targets = statusOf("targets");
  const rows: { status: EligibilityStatus; pass: string; fail: ReactNode; unknown: string }[] = [
    { status: statusOf("content"), pass: "สื่อพร้อมเล่น", fail: "ยังไม่ได้เลือกสื่อ", unknown: "สื่อที่เลือกไว้" },
    ...(hasNoScreen
      ? []
      : [
          {
            status: targets === "pass" && offlineCount > 0 ? ("fail" as const) : targets,
            pass: "เลือกจอแล้ว และจอออนไลน์",
            fail: targets === "pass" ? `เลือกจอแล้ว แต่ออฟไลน์ ${offlineCount} จอ` : "ยังไม่ได้เลือกจอ",
            unknown: "จอที่เลือกไว้",
          },
        ]),
    ...(emptyGroups.length > 0
      ? [{ status: "fail" as const, pass: "ทุก Group มีจอ", fail: <EmptyGroupText names={emptyGroups} hasNoScreen={hasNoScreen} />, unknown: "" }]
      : []),
    ...(cannotPlay.length > 0 ? [{ status: "fail" as const, pass: "จอเล่น YouTube live ได้", fail: cannotPlayReason(cannotPlay), unknown: "" }] : []),
    { status: statusOf("schedule"), pass: "ตารางเวลาถูกต้อง", fail: "ตารางเวลายังใช้ไม่ได้", unknown: "ตารางเวลา" },
    {
      status: statusOf("conflicts"),
      pass: "ไม่มี Program ที่ความสำคัญสูงกว่า",
      fail: "มี Program ที่ความสำคัญสูงกว่า",
      unknown: "เวลาทับกับ Program อื่นหรือไม่",
    },
    { status: geometryStatus, pass: "ขนาดภาพพอดีกับจอ", fail: "ขนาดภาพไม่พอดีกับบางจอ", unknown: "ขนาดภาพพอดีกับจอหรือไม่" },
  ];
  const unknown = rows.filter((row) => row.status === "unknown").map((row) => row.unknown);

  return (
    <Card className="p-4">
      <h2 className="text-base font-semibold text-foreground">รายการตรวจสอบ</h2>
      <p className={`mt-2 text-base font-semibold ${isLoading ? "text-muted-foreground" : isReady ? "text-success" : "text-warning"}`}>
        {isLoading ? "กำลังตรวจ…" : isReady ? "พร้อมเผยแพร่" : "ยังเผยแพร่ไม่ได้"}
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
      {unknown.length > 0 && <p className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground">{`ยังตรวจไม่ได้: ${unknown.join(", ")}`}</p>}
    </Card>
  );
}

function EmptyGroupText({ names, hasNoScreen }: { names: string[]; hasNoScreen: boolean }) {
  return (
    <span>
      {emptyGroupReason(names)}
      {!hasNoScreen && " จะเล่นเฉพาะจออื่นที่เลือก"}{" "}
      <Link
        href="/media-workspace/channel-groups"
        target="_blank"
        rel="noreferrer"
        aria-label="เปิดหน้า Channel Groups ในแท็บใหม่"
        title="เปิดหน้า Channel Groups ในแท็บใหม่"
        className="-my-2 inline-flex h-8 w-8 items-center justify-center rounded-md align-middle text-primary hover:bg-accent"
      >
        <ExternalLinkIcon className="h-4 w-4" />
      </Link>
    </span>
  );
}
