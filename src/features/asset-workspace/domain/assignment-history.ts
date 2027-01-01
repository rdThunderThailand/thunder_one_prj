import { z } from "zod";
import type { AssignmentHistoryEvent } from "../services/asset-assignments-contract.ts";
import type { AssignmentSearchParams } from "./assignment-current.ts";

export const HISTORY_FILTER_KEYS = ["q", "event_type", "date_from", "date_to"] as const;
const queryKeys = [...HISTORY_FILTER_KEYS, "page", "pageSize", "tab"] as const;
const querySchema = z.object({
  q: z.string().trim().max(200).optional(),
  event_type: z.enum(["Assign", "Transfer", "Return"]).optional(),
  date_from: z.iso.date().optional(), date_to: z.iso.date().optional(),
  page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(20),
  tab: z.literal("history").default("history"),
}).refine((query) => !query.date_from || !query.date_to || query.date_from <= query.date_to);
// Separate from the keys above: the older history tab and the asset profile must keep ignoring these two,
// which the Assignments page already uses for its Current tab.
const CUSTODY_KEYS = ["custody_type", "custody_id"] as const;
export const CUSTODIAN_HISTORY_KEYS = [...HISTORY_FILTER_KEYS, ...CUSTODY_KEYS] as const;
const custodySchema = z.object({
  custody_type: z.enum(["person", "org_unit"]).optional(),
  custody_id: z.guid().optional(),
}).refine((query) => !query.custody_id || Boolean(query.custody_type));
export type AssignmentHistoryQuery = Omit<z.infer<typeof querySchema>, "tab"> & z.infer<typeof custodySchema>;

export function readAssignmentHistoryQuery(input: AssignmentSearchParams) {
  if (queryKeys.some((key) => Array.isArray(input[key]))) return { ok: false as const };
  const allowed = Object.fromEntries(queryKeys.flatMap((key) => {
    const value = input[key];
    return typeof value === "string" && value !== "" ? [[key, value]] : [];
  }));
  const parsed = querySchema.safeParse(allowed);
  if (!parsed.success) return { ok: false as const };
  const { tab, ...query } = parsed.data;
  return { ok: true as const, tab, query, filtered: HISTORY_FILTER_KEYS.some((key) => Boolean(query[key])) };
}

/** The history query plus the custodian who gave or received the asset. Only the Assignment History page reads it. */
export function readCustodianHistoryQuery(input: AssignmentSearchParams) {
  const history = readAssignmentHistoryQuery(input);
  const custody = custodySchema.safeParse(Object.fromEntries(CUSTODY_KEYS.map((key) => [key, input[key] || undefined])));
  if (!history.ok || !custody.success) return { ok: false as const };
  const query: AssignmentHistoryQuery = { ...history.query, ...custody.data };
  return { ok: true as const, query, filtered: history.filtered || Boolean(query.custody_type) };
}

export function assignmentHistoryQueryString(query: AssignmentHistoryQuery) {
  const params = new URLSearchParams();
  for (const key of [...CUSTODIAN_HISTORY_KEYS, "page", "pageSize"] as const) {
    const value = query[key];
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  return params.toString();
}

export const ASSIGNMENT_EVENT_LABEL = { Assign: "Assignment", Transfer: "Transfer", Return: "Return" } as const;
export const ASSIGNMENT_EVENT_TONE = { Assign: "blue", Transfer: "indigo", Return: "zinc" } as const;
export const HISTORY_COLUMNS = ["Asset", "Event Type", "From", "To / Custodian", "Date & Time",
  "Location", "Return Condition", "Performed By", "Notes / Reason"] as const;
export const assignmentEventKey = (event: Pick<AssignmentHistoryEvent, "action" | "id">) => `${event.action}:${event.id}`;
export const assignmentHistoryReason = (reason: string | null) => reason === "backfill" ? "—" : reason || "—";
export const assignmentHistoryRowNumber = (page: number, pageSize: number, index: number) => (page - 1) * pageSize + index + 1;

export function assignmentHistoryDate(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return { date: "—", time: "—" };
  return {
    date: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Bangkok" }).format(date),
    time: new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Bangkok" }).format(date),
  };
}

export function assignmentEvidenceState(url: string | null, expiresAt: string, now: number) {
  if (now >= Date.parse(expiresAt)) return "expired";
  return url ? "available" : "unavailable";
}

const rangeDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const showRangeDay = (value: string) => rangeDay.format(new Date(`${value}T00:00:00Z`));

/** Date Range filter summary for ISO calendar days from the URL. */
export function assignmentHistoryRangeLabel(from: string, to: string) {
  if (from && to) return from === to ? showRangeDay(from) : `${showRangeDay(from)} – ${showRangeDay(to)}`;
  if (from) return `From ${showRangeDay(from)}`;
  return to ? `Until ${showRangeDay(to)}` : "All";
}
