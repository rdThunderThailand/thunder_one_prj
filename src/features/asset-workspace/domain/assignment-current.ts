/** The filters an old `/assignments` address can carry. */
export const CURRENT_FILTER_KEYS = ["q", "category_id", "location_id", "custody_type", "custody_id"] as const;
export type AssignmentSearchParams = Record<string, string | string[] | undefined>;

export function assignmentDate(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat("en-GB", {
    day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Bangkok",
  }).format(date) : "Not available";
}
