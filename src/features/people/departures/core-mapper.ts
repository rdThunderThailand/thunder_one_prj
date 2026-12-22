// Maps Core's offboarding cases (./services/offboarding-api.ts) to the display
// rows the Departures table and detail panel render.
import type { OrgUnitNode } from "@/features/people/org-structure";
import { formatDaysUntilThai, formatThaiDate } from "@/lib/thai-date";
import type { CoreExitType, CoreOffboarding, CoreOffboardingPage } from "./services/offboarding-api";
import type {
  DepartureCounts,
  DepartureRow,
  DepartureStatTile,
  DepartureStatus,
  DepartureTab,
  OffboardingStep,
} from "./types";

const EXIT_TYPE_LABEL: Record<CoreExitType, { th: string; en: string }> = {
  resignation: { th: "ลาออก", en: "Resignation" },
  contract_end: { th: "สัญญาสิ้นสุด", en: "Contract End" },
  retirement: { th: "เกษียณอายุ", en: "Retirement" },
  termination: { th: "เลิกจ้าง", en: "Termination" },
  other: { th: "อื่นๆ", en: "Other" },
};

const TIME_ZONE = "Asia/Bangkok";

/** Thai date and HH:mm of a timestamp, in Thailand's time zone. */
function dateTimeLabels(timestamp: string): { date: string; time: string } {
  const at = new Date(timestamp);
  if (Number.isNaN(at.getTime())) return { date: "-", time: "" };
  const isoDate = at.toLocaleDateString("en-CA", { timeZone: TIME_ZONE });
  const time = at.toLocaleTimeString("en-GB", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit" });
  return { date: formatThaiDate(isoDate), time };
}

function unitLabel(departmentId: string | null, units: Record<string, OrgUnitNode>): string {
  if (!departmentId) return "-";
  const unit = units[departmentId];
  if (!unit) return "-";
  const parent = unit.parentId ? units[unit.parentId] : null;
  return parent && parent.parentId ? `${parent.name} / ${unit.name}` : unit.name;
}

function displayStatus(row: CoreOffboarding): DepartureStatus {
  if (row.status === "completed") return "completed";
  if (row.status === "cancelled") return "cancelled";
  return row.due_soon ? "due-soon" : "in-progress";
}

/** Done steps, then the first open one as "current" while the case is open, the rest pending. */
function mapSteps(row: CoreOffboarding): OffboardingStep[] {
  const firstOpen = row.status === "in_progress" ? row.steps.find((step) => !step.done)?.step_index : undefined;
  return row.steps.map((step) => ({
    index: step.step_index,
    label: step.label,
    state: step.done ? "done" : step.step_index === firstOpen ? "current" : "pending",
    dateLabel: step.done && step.completed_at ? dateTimeLabels(step.completed_at).date : undefined,
  }));
}

export function mapCoreOffboarding(row: CoreOffboarding, units: Record<string, OrgUnitNode>): DepartureRow {
  const exitType = EXIT_TYPE_LABEL[row.exit_type] ?? EXIT_TYPE_LABEL.other;
  const updated = dateTimeLabels(row.updated_at);
  const total = row.progress.total || row.steps.length || 1;
  return {
    id: row.id,
    name: row.member?.name ?? "-",
    avatarUrl: row.member?.avatar_url ?? null,
    employeeCode: row.member?.employee_code ?? "-",
    position: row.member?.job_title ?? "-",
    unit: unitLabel(row.member?.default_department_id ?? null, units),
    exitTypeLabel: exitType.th,
    exitTypeSubLabel: exitType.en,
    exitDateLabel: row.exit_date ? formatThaiDate(row.exit_date) : null,
    daysLeftLabel: row.exit_date && row.status === "in_progress" ? formatDaysUntilThai(row.exit_date) : null,
    status: displayStatus(row),
    isOpen: row.status === "in_progress",
    progress: row.status === "cancelled" ? null : Math.round((row.progress.done / total) * 100),
    responsibleName: row.responsible?.name ?? "-",
    responsibleRole: row.responsible?.job_title ?? null,
    reason: row.reason,
    updatedDateLabel: updated.date,
    updatedTimeLabel: updated.time,
    steps: mapSteps(row),
  };
}

export function mapCoreOffboardingCounts(page: CoreOffboardingPage): DepartureCounts {
  const completed = page.counts.completed ?? 0;
  const cancelled = page.counts.cancelled ?? 0;
  const inProgress = page.counts.in_progress ?? 0;
  return { total: inProgress + completed + cancelled, inProgress, dueSoon: page.counts.due_soon ?? 0, completed, cancelled };
}

function share(value: number, total: number): string {
  return total > 0 ? `${((value / total) * 100).toFixed(1).replace(/\.0$/, "")}%` : "0%";
}

export function departureStatTiles(counts: DepartureCounts): DepartureStatTile[] {
  return [
    { id: "total", icon: "users", iconTone: "bg-info-muted text-t1-blue-700", label: "ทั้งหมด", value: String(counts.total), sublabel: "รายการ" },
    { id: "in-progress", icon: "clock", iconTone: "bg-warning-muted text-t1-amber-700", label: "กำลังดำเนินการ", value: String(counts.inProgress), sublabel: share(counts.inProgress, counts.total) },
    { id: "due-soon", icon: "calendar", iconTone: "bg-in-progress-muted text-t1-purple-700", label: "ถึงกำหนดออก", value: String(counts.dueSoon), sublabel: share(counts.dueSoon, counts.total) },
    { id: "completed", icon: "check", iconTone: "bg-success-muted text-t1-green-700", label: "เสร็จสิ้น", value: String(counts.completed), sublabel: share(counts.completed, counts.total) },
    { id: "cancelled", icon: "cancelled", iconTone: "bg-muted text-muted-foreground", label: "ยกเลิก", value: String(counts.cancelled), sublabel: share(counts.cancelled, counts.total) },
  ];
}

export function departureTabs(counts: DepartureCounts): DepartureTab[] {
  return [
    { id: "all", label: "ทั้งหมด", count: counts.total },
    { id: "in-progress", label: "กำลังดำเนินการ", count: counts.inProgress },
    { id: "due-soon", label: "ถึงกำหนดออก", count: counts.dueSoon },
    { id: "completed", label: "เสร็จสิ้น", count: counts.completed },
    { id: "cancelled", label: "ยกเลิก", count: counts.cancelled },
  ];
}

/** Tab filter: "in-progress" is every open case, "due-soon" only the open ones near their exit date. */
export function matchesTab(row: DepartureRow, tab: DepartureTab["id"]): boolean {
  if (tab === "all") return true;
  if (tab === "in-progress") return row.isOpen;
  return row.status === tab;
}
