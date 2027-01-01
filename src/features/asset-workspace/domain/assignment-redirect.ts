import { CURRENT_FILTER_KEYS, type AssignmentSearchParams } from "./assignment-current.ts";
import { HISTORY_FILTER_KEYS } from "./assignment-history.ts";

const ASSETS = "/asset-workspace/assets";
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ACTIONS: readonly string[] = ["assign", "transfer", "return", "change-status", "retire", "dispose", "label"];

/**
 * Where an old `/assignments` address lives now, with the query names the new page reads. Null when the old address did
 * not exist, so it cannot land on another Assets page such as `/assets/register` or `/assets/{id}/edit`.
 */
export function assignmentRedirect(path: readonly string[] = [], search: AssignmentSearchParams = {}): string | null {
  const to = (href: string, keys: readonly string[] = [], fixed: Record<string, string> = {}) => {
    const query = new URLSearchParams(fixed);
    for (const key of keys) {
      const value = search[key];
      if (typeof value === "string" && value) query.set(key, value);
    }
    return query.size ? `${href}?${query}` : href;
  };
  const [id, action] = path;
  if (!id) {
    return search.tab === "history" ? to(`${ASSETS}/assignment-history`, [...HISTORY_FILTER_KEYS, "page", "pageSize"])
      : to(ASSETS, CURRENT_FILTER_KEYS, { status: "Assigned" });
  }
  if (id === "assign" && path.length === 1) return `${ASSETS}/assign`;
  if (!ID.test(id) || path.length > 2) return null;
  if (!action) return to(`${ASSETS}/${id}`, ["tab", "action", "history"]);
  return ACTIONS.includes(action) ? to(`${ASSETS}/${id}/${action}`, action === "return" ? ["condition"] : []) : null;
}
