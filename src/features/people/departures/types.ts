// Display types for the Departures page (/people/departures). Rows come from
// Core's offboarding cases through ./core-mapper.ts; nothing here is mock data.
export type DepartureStatus = "in-progress" | "due-soon" | "completed" | "cancelled";

export interface DepartureStatTile {
  id: string;
  icon: "users" | "clock" | "calendar" | "check" | "cancelled";
  iconTone: string;
  label: string;
  value: string;
  sublabel: string;
}

export interface DepartureTab {
  /** "in-progress" counts every open case, so it includes the "due-soon" ones (Core's counts do the same). */
  id: DepartureStatus | "all";
  label: string;
  count: number;
}

export type OffboardingStepState = "done" | "current" | "pending";

export interface OffboardingStep {
  index: number;
  label: string;
  state: OffboardingStepState;
  /** When the step was ticked, "17 พ.ค. 2569". */
  dateLabel?: string;
}

export interface DepartureRow {
  /** The offboarding case id. */
  id: string;
  name: string;
  avatarUrl: string | null;
  employeeCode: string;
  position: string;
  unit: string;
  exitTypeLabel: string;
  exitTypeSubLabel: string;
  exitDateLabel: string | null;
  daysLeftLabel: string | null;
  status: DepartureStatus;
  /** The case can still be edited: Core answers 409 on a closed one. */
  isOpen: boolean;
  /** null for a cancelled case, which shows "-". */
  progress: number | null;
  responsibleName: string;
  responsibleRole: string | null;
  reason: string | null;
  updatedDateLabel: string;
  updatedTimeLabel: string;
  steps: OffboardingStep[];
}

export interface DepartureCounts {
  total: number;
  inProgress: number;
  dueSoon: number;
  completed: number;
  cancelled: number;
}
