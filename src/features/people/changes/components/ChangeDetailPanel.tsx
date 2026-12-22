"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { UsersIcon, XIcon } from "@/components/ui/icons";
import { ApiError } from "@/lib/api/api-error";
import { decideChangeRequest } from "../services/change-requests-api";
import type { ChangeRow } from "../types";
import { statusBadge } from "./ChangeTable";

const DETAIL_TABS = ["ภาพรวม", "กระบวนการอนุมัติ", "ประวัติการดำเนินการ"] as const;

interface ChangeDetailPanelProps {
  change: ChangeRow | null;
  /** `null` hides approve/reject (no tenant/session resolved). */
  tenantId: string | null;
  onClose: () => void;
}

// Approve/Reject write the decision to Core (`PATCH .../changes/:id`, tenant admin only: Core answers 403 for a
// manager) and refresh the Server Component, so the table, tiles and tabs show Core's answer. Approving records
// the decision; Core does not apply the new value to the member (People P4 v1).
export function ChangeDetailPanel({ change, tenantId, onClose }: ChangeDetailPanelProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<(typeof DETAIL_TABS)[number]>(DETAIL_TABS[0]);
  const [busy, setBusy] = useState(false);

  if (!change) {
    return (
      <Card className="flex h-full min-h-[240px] flex-col items-center justify-center gap-2 p-8 text-center">
        <UsersIcon className="h-6 w-6 text-t1-gray-400" />
        <p className="text-sm text-t1-gray-400">เลือกรายการเพื่อดูรายละเอียดการเปลี่ยนแปลง</p>
      </Card>
    );
  }

  const badge = statusBadge[change.status];
  const changeId = change.id;

  async function decide(action: "approve" | "reject") {
    if (!tenantId) return;
    setBusy(true);
    try {
      await decideChangeRequest(tenantId, changeId, action);
      toast.success(action === "approve" ? "อนุมัติการเปลี่ยนแปลงแล้ว" : "ปฏิเสธการเปลี่ยนแปลงแล้ว");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="flex h-full flex-col p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-base font-semibold text-foreground">{change.name}</p>
          <p className="truncate text-xs text-t1-gray-400">{change.employeeCode}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <Badge variant="pill" color={badge.color}>
              {badge.label}
            </Badge>
            <Badge variant="pill" color="zinc">
              {change.changeTypeLabel}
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
        <div className="flex flex-1 flex-col gap-4 pt-4">
          <div>
            <h3 className="mb-2 text-sm font-semibold text-foreground">รายละเอียดการเปลี่ยนแปลง</h3>
            <dl className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">ประเภทการเปลี่ยนแปลง</dt>
                <dd className="text-foreground">{change.changeTypeLabel}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">วันที่มีผล</dt>
                <dd className="text-foreground">{change.effectiveDateLabel}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="shrink-0 text-muted-foreground">รายละเอียด</dt>
                <dd className="text-right text-foreground">
                  {change.fromValue} → {change.toValue}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="shrink-0 text-muted-foreground">เหตุผล</dt>
                <dd className="text-right text-foreground">{change.reason}</dd>
              </div>
              {change.decidedByName && (
                <div className="flex items-start justify-between gap-3">
                  <dt className="shrink-0 text-muted-foreground">ผู้ตัดสินใจ</dt>
                  <dd className="text-right text-foreground">
                    {change.decidedByName}
                    {change.decisionNote && ` · ${change.decisionNote}`}
                  </dd>
                </div>
              )}
              {change.note && (
                <div className="flex items-start justify-between gap-3">
                  <dt className="shrink-0 text-muted-foreground">หมายเหตุ</dt>
                  <dd className="text-right text-foreground">{change.note}</dd>
                </div>
              )}
            </dl>
          </div>

          <div className="mt-auto border-t border-border pt-4">
            <div className="flex items-center justify-between text-sm">
              <div>
                <p className="text-foreground">{change.requesterName}</p>
                {change.requesterRole && <p className="text-xs text-t1-gray-400">{change.requesterRole}</p>}
              </div>
              <div className="text-right text-xs text-t1-gray-400">
                <p>วันที่ร้องขอ</p>
                <p>{change.requestedDateLabel}</p>
              </div>
            </div>

            {change.status === "pending-approval" && tenantId && (
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => decide("reject")}
                  className="flex-1 rounded-lg border border-error/30 py-2 text-sm font-medium text-error hover:bg-error-muted disabled:opacity-50"
                >
                  ปฏิเสธ
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => decide("approve")}
                  className="flex-1 rounded-lg bg-primary py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  อนุมัติ
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
