// Maps Core's change requests (./services/change-requests-api.ts) to the rows the Changes table and detail
// panel render.
import { formatThaiDate } from "@/lib/thai-date";
import type { CoreChangeRequest, CoreChangeRequestPage, CoreChangeStatus, CoreChangeType } from "./services/change-requests-api";
import type { ChangeCounts, ChangeRow, ChangeStatTile, ChangeStatus, ChangeTab, ChangeType } from "./types";

const TYPE: Record<CoreChangeType, { type: ChangeType; label: string }> = {
  transfer: { type: "transfer", label: "ย้ายหน่วยงาน" },
  position: { type: "position", label: "เปลี่ยนตำแหน่ง" },
  manager: { type: "manager", label: "เปลี่ยนผู้จัดการ" },
  employment_type: { type: "employment-type", label: "เปลี่ยนประเภทการจ้าง" },
  location: { type: "location", label: "เปลี่ยนสถานที่ทำงาน" },
  work_hours: { type: "work-hours", label: "เปลี่ยนเวลาทำงาน" },
  company: { type: "company", label: "ย้ายบริษัท" },
};

const STATUS: Record<CoreChangeStatus, ChangeStatus> = {
  pending_approval: "pending-approval",
  in_progress: "in-progress",
  needs_info: "needs-info",
  completed: "completed",
  cancelled: "cancelled",
};

const TIME_ZONE = "Asia/Bangkok";
const STATUS_ORDER: ChangeStatus[] = ["pending-approval", "in-progress", "needs-info", "completed", "cancelled"];
const STATUS_LABEL: Record<ChangeStatus, string> = {
  "pending-approval": "รออนุมัติ",
  "in-progress": "อยู่ระหว่างดำเนินการ",
  "needs-info": "รอข้อมูลเพิ่มเติม",
  completed: "เสร็จสิ้น",
  cancelled: "ยกเลิก",
};

function bangkokIsoDate(timestamp: string): string | null {
  const at = new Date(timestamp);
  return Number.isNaN(at.getTime()) ? null : at.toLocaleDateString("en-CA", { timeZone: TIME_ZONE });
}

/** "วันนี้" or "N วันแล้ว", counted in Thailand's calendar days. */
export function daysAgoLabel(timestamp: string, now: Date = new Date()): string {
  const then = bangkokIsoDate(timestamp);
  const today = now.toLocaleDateString("en-CA", { timeZone: TIME_ZONE });
  if (!then) return "-";
  const days = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${then}T00:00:00Z`)) / 86_400_000);
  return days <= 0 ? "วันนี้" : `${days} วันแล้ว`;
}

export function mapCoreChangeRequest(row: CoreChangeRequest, now: Date = new Date()): ChangeRow {
  const type = TYPE[row.change_type] ?? { type: "position" as const, label: row.change_type };
  const requested = bangkokIsoDate(row.created_at);
  return {
    id: row.id,
    name: row.member?.name ?? "-",
    avatarUrl: row.member?.avatar_url ?? null,
    employeeCode: row.member?.employee_code ?? "-",
    changeType: type.type,
    changeTypeLabel: type.label,
    fromValue: row.from_value ?? "-",
    toValue: row.to_value,
    effectiveDateLabel: row.effective_date ? formatThaiDate(row.effective_date) : "-",
    status: STATUS[row.status] ?? "in-progress",
    requesterName: row.requested_by_name ?? "-",
    requesterRole: null,
    requestedDateLabel: requested ? formatThaiDate(requested) : "-",
    updatedAgoLabel: daysAgoLabel(row.updated_at, now),
    reason: row.reason ?? "-",
    note: row.note ?? undefined,
    decidedByName: row.decided_by_name,
    decisionNote: row.decision_note,
  };
}

export function mapCoreChangeCounts(page: CoreChangeRequestPage): ChangeCounts {
  const counts = Object.fromEntries(STATUS_ORDER.map((status) => [status, 0])) as Record<ChangeStatus, number>;
  for (const [core, value] of Object.entries(page.counts)) {
    const status = STATUS[core as CoreChangeStatus];
    if (status) counts[status] += value;
  }
  return { ...counts, total: STATUS_ORDER.reduce((sum, status) => sum + counts[status], 0) };
}

function share(value: number, total: number): string {
  return total > 0 ? `${((value / total) * 100).toFixed(1).replace(/\.0$/, "")}%` : "0%";
}

/** Total plus the four open-or-done states, as in the mockup (cancelled shows in the tabs only). */
export function changeStatTiles(counts: ChangeCounts): ChangeStatTile[] {
  return [
    { id: "total", label: "ทั้งหมด", value: String(counts.total), sublabel: "รายการ" },
    ...STATUS_ORDER.filter((status) => status !== "cancelled").map((status) => ({
      id: status,
      label: STATUS_LABEL[status],
      value: String(counts[status]),
      sublabel: share(counts[status], counts.total),
    })),
  ];
}

export function changeTabs(counts: ChangeCounts): ChangeTab[] {
  return [
    { id: "all", label: "ทั้งหมด", count: counts.total },
    ...STATUS_ORDER.map((status) => ({ id: status, label: STATUS_LABEL[status], count: counts[status] })),
  ];
}
