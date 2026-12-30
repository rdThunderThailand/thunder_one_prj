import type { ReturnNoticeItem } from "./return-notices.ts";

/**
 * The Topbar bell: asset notices, newest first, then My Work, because the bell lists only the first items.
 * `null` notices: that read failed. Whatever else was read is still shown; only an empty bell says it could not load.
 */
export function bellFeed<Work>(notices: (ReturnNoticeItem[] | null)[], work: { items: Work[]; available: boolean }) {
  const items = [...notices.flatMap((list) => list ?? []).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)), ...work.items];
  return { items, available: items.length > 0 || (work.available && !notices.includes(null)) };
}
