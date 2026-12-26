"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { CheckCircleIcon, UsersIcon, XIcon } from "@/components/ui/icons";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/lovable/alert-dialog";
import { ApiError } from "@/lib/api/api-error";
import { closeOffboarding, updateOffboardingStep } from "../services/offboarding-api";
import type { DepartureRow, OffboardingStep } from "../types";
import { departureStatusBadge } from "./DepartureTable";

const DETAIL_TABS = ["ภาพรวม", "ขั้นตอน", "รายละเอียด", "เอกสาร"] as const;

type CloseAction = "complete" | "cancel";

const CLOSE_COPY: Record<CloseAction, { title: string; description: (name: string) => string; confirm: string; done: string }> = {
  complete: {
    title: "ปิดกระบวนการออกจากองค์กร",
    description: (name) =>
      `${name} จะถูกตั้งเป็น "ออกจากองค์กรแล้ว" และถูกถอดสิทธิ์เข้าใช้งานองค์กรนี้ภายในประมาณ 1 นาที การคืนทรัพย์สินยังต้องตรวจสอบเองตามเช็กลิสต์`,
    confirm: "ปิดกระบวนการ",
    done: "ปิดกระบวนการออกจากองค์กรแล้ว",
  },
  cancel: {
    title: "ยกเลิกกระบวนการออกจากองค์กร",
    description: (name) => `${name} จะกลับเป็นสถานะทำงานปกติ และเคสนี้จะแก้ไขต่อไม่ได้`,
    confirm: "ยกเลิกกระบวนการ",
    done: "ยกเลิกกระบวนการออกจากองค์กรแล้ว",
  },
};

interface DepartureDetailPanelProps {
  departure: DepartureRow | null;
  /** `null` makes the panel read-only (no tenant/session resolved). */
  tenantId: string | null;
  onClose: () => void;
}

function StepMarker({ state }: { state: OffboardingStep["state"] }) {
  if (state === "done") return <CheckCircleIcon className="h-4 w-4 shrink-0 text-success" />;
  if (state === "current") {
    return <span className="h-3.5 w-3.5 shrink-0 rounded-full border-2 border-info" />;
  }
  return <span className="h-3.5 w-3.5 shrink-0 rounded-full border-2 border-border" />;
}

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.message : fallback;
}

// Steps, "next step" and closing the case write to Core (`PATCH .../offboardings/:id[/steps]`) and then refresh
// the Server Component, so the table, tiles and tabs show Core's answer. A closed case is read-only (Core answers
// 409 on it). Completing a case removes the member's access through Core's offboarding saga.
export function DepartureDetailPanel({ departure, tenantId, onClose }: DepartureDetailPanelProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<(typeof DETAIL_TABS)[number]>(DETAIL_TABS[0]);
  const [busy, setBusy] = useState(false);
  const [pendingClose, setPendingClose] = useState<CloseAction | null>(null);

  if (!departure) {
    return (
      <Card className="flex h-full min-h-[240px] flex-col items-center justify-center gap-2 p-8 text-center">
        <UsersIcon className="h-6 w-6 text-t1-gray-400" />
        <p className="text-sm text-t1-gray-400">เลือกพนักงานเพื่อดูรายละเอียดการออกจากองค์กร</p>
      </Card>
    );
  }

  const doneCount = departure.steps.filter((step) => step.state === "done").length;
  const remainingCount = departure.steps.length - doneCount;
  const badge = departureStatusBadge[departure.status];
  const editable = departure.isOpen && tenantId !== null;
  const currentStep = departure.steps.find((step) => step.state === "current") ?? null;
  const caseId = departure.id;

  async function setStep(step: OffboardingStep, done: boolean) {
    if (!tenantId || busy) return;
    setBusy(true);
    try {
      await updateOffboardingStep(tenantId, caseId, step.index, done);
      router.refresh();
    } catch (err) {
      toast.error(errorMessage(err, "บันทึกขั้นตอนไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"));
    } finally {
      setBusy(false);
    }
  }

  async function closeCase(action: CloseAction) {
    if (!tenantId) return;
    setBusy(true);
    try {
      await closeOffboarding(tenantId, caseId, action);
      toast.success(CLOSE_COPY[action].done);
      router.refresh();
    } catch (err) {
      toast.error(errorMessage(err, "บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"));
    } finally {
      setBusy(false);
      setPendingClose(null);
    }
  }

  return (
    <Card className="flex h-full flex-col p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={departure.name} src={departure.avatarUrl} size={40} />
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-foreground">{departure.name}</p>
            <p className="truncate text-xs text-t1-gray-400">{departure.employeeCode}</p>
            <Badge variant="pill" color={badge.color} className="mt-1.5">
              {badge.label}
            </Badge>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="shrink-0 text-t1-gray-400 hover:text-muted-foreground"
        >
          <XIcon className="h-4 w-4" />
        </button>
      </div>

      <p className="mt-3 text-sm text-muted-foreground">
        {departure.position} | {departure.unit}
      </p>
      {departure.exitDateLabel && (
        <p className="mt-1 text-sm text-muted-foreground">
          วันที่ออก: {departure.exitDateLabel}
          {departure.daysLeftLabel && ` (${departure.daysLeftLabel})`}
        </p>
      )}
      <p className="text-sm text-muted-foreground">
        สาเหตุ: {departure.exitTypeLabel} ({departure.exitTypeSubLabel})
      </p>
      {departure.reason && <p className="text-sm text-muted-foreground">รายละเอียด: {departure.reason}</p>}

      <div className="mt-4 flex items-center gap-3 overflow-x-auto border-b border-border text-sm">
        {DETAIL_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`shrink-0 border-b-2 px-0.5 pb-2 font-medium transition-colors ${
              activeTab === tab
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab !== DETAIL_TABS[0] ? (
        <div className="flex flex-1 items-center justify-center py-10 text-center text-sm text-t1-gray-400">
          ยังไม่มีข้อมูลสำหรับแท็บนี้
        </div>
      ) : (
        <>
          <div className="mt-4 border-t border-border pt-4">
            <h3 className="text-sm font-semibold text-foreground">ความคืบหน้ารวม</h3>
            <p className="mt-1 text-2xl font-semibold text-foreground">{departure.progress ?? 0}%</p>
            <ProgressBar value={departure.progress ?? 0} className="mt-2" />
            <div className="mt-1.5 flex items-center justify-between text-xs text-t1-gray-400">
              <span>
                เสร็จสิ้น {doneCount} จาก {departure.steps.length} ขั้นตอน
              </span>
              <span>อีก {remainingCount} ขั้นตอน</span>
            </div>
          </div>

          <div className="mt-4 flex-1 border-t border-border pt-4">
            <h3 className="mb-2 text-sm font-semibold text-foreground">ขั้นตอน Offboarding</h3>
            <ul className="divide-y divide-border">
              {departure.steps.map((step) => (
                <li key={step.index}>
                  <button
                    type="button"
                    disabled={!editable || busy}
                    onClick={() => setStep(step, step.state !== "done")}
                    title={editable ? (step.state === "done" ? "ยกเลิกการทำเครื่องหมาย" : "ทำเครื่องหมายว่าเสร็จ") : undefined}
                    className="flex w-full items-center justify-between gap-2 py-2 text-left text-sm enabled:hover:bg-t1-gray-50 disabled:cursor-default"
                  >
                    <span className="flex min-w-0 items-center gap-2 text-foreground">
                      <StepMarker state={step.state} />
                      <span className="truncate">
                        {step.index + 1}. {step.label}
                      </span>
                    </span>
                    {step.dateLabel && <span className="shrink-0 text-xs text-t1-gray-400">{step.dateLabel}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {editable && (
            <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
              {currentStep ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setStep(currentStep, true)}
                  className="flex items-center justify-center gap-1.5 rounded-lg bg-primary py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  ดำเนินการขั้นตอนถัดไป
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setPendingClose("complete")}
                  className="flex items-center justify-center gap-1.5 rounded-lg bg-primary py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  ปิดกระบวนการออกจากองค์กร
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => setPendingClose("cancel")}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-border py-2 text-sm font-medium text-muted-foreground hover:bg-t1-gray-50 disabled:opacity-50"
              >
                ยกเลิกกระบวนการ
              </button>
            </div>
          )}
        </>
      )}

      <AlertDialog open={pendingClose !== null} onOpenChange={(open) => !open && !busy && setPendingClose(null)}>
        <AlertDialogContent>
          {pendingClose && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>{CLOSE_COPY[pendingClose].title}</AlertDialogTitle>
                <AlertDialogDescription>{CLOSE_COPY[pendingClose].description(departure.name)}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={busy}>ไม่ใช่ตอนนี้</AlertDialogCancel>
                <AlertDialogAction
                  disabled={busy}
                  onClick={(event) => {
                    event.preventDefault();
                    void closeCase(pendingClose);
                  }}
                >
                  {CLOSE_COPY[pendingClose].confirm}
                </AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
