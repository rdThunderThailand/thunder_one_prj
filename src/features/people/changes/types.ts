// Display types for the Changes page (/people/changes). Rows come from Core's change requests through
// ./core-mapper.ts; nothing here is mock data.
export type ChangeType =
  | "transfer"
  | "position"
  | "manager"
  | "salary"
  | "employment-type"
  | "location"
  | "work-hours"
  | "company";

export type ChangeStatus = "pending-approval" | "in-progress" | "needs-info" | "completed" | "cancelled";

export interface ChangeStatTile {
  id: string;
  label: string;
  value: string;
  sublabel: string;
}

export interface ChangeTab {
  id: ChangeStatus | "all";
  label: string;
  count: number;
}

export interface ChangeRow {
  /** The change request id. */
  id: string;
  name: string;
  avatarUrl: string | null;
  employeeCode: string;
  changeType: ChangeType;
  changeTypeLabel: string;
  fromValue: string;
  toValue: string;
  effectiveDateLabel: string;
  status: ChangeStatus;
  requesterName: string;
  requesterRole: string | null;
  requestedDateLabel: string;
  updatedAgoLabel: string;
  reason: string;
  note?: string;
  decidedByName: string | null;
  decisionNote: string | null;
}

export type ChangeCounts = Record<ChangeStatus, number> & { total: number };
