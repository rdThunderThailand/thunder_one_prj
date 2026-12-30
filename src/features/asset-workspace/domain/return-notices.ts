import { z } from "zod";
import { recallHref } from "./asset-recall.ts";

// Return notices for the Topbar bell (Thunder_Core docs/api/asset-workspace-returns.md). They are not in My Work.

const person = z.object({ id: z.string(), name: z.string().nullable() });
/** `assets`: the first two of `count`; an older Core sends none. */
export const noticeSchema = z.object({ count: z.number(), assets: z.array(z.object({ name: z.string() })).default([]) });

export const returnNoticesSchema = z.object({
  waiting: z.array(noticeSchema.extend({ batchId: z.string(), requestedBy: person, requestedAt: z.string() })),
  received: z.array(noticeSchema.extend({ batchId: z.string(), receivedAt: z.string() })),
  // Absent from a Core without recalls. `recalls`: for the caller to answer; `declined`: refused recalls of the caller.
  recalls: z.array(noticeSchema.extend({ batchId: z.string(), recalledBy: person, recalledAt: z.string() })).default([]),
  declined: z.array(noticeSchema.extend({
    batchId: z.string(), declinedBy: person, reason: z.string().nullable(), declinedAt: z.string(),
  })).default([]),
});

export interface ReturnNoticeItem {
  /** When it happened, to sort the notices of several sources together. */
  at: string;
  id: string;
  kind: "task" | "approval";
  title: string;
  /** The second line: the date, after what the notice adds. */
  dateNote: string;
  href: string;
  /** Shown in the bell only, so the bell does not count it as My Work. */
  bellOnly: true;
}

const when = new Intl.DateTimeFormat("th-TH", {
  day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Bangkok",
});

/** `A, B และอีก 3 รายการ`; empty without names. */
function assetNames({ assets, count }: z.infer<typeof noticeSchema>): string {
  if (!assets.length) return "";
  const shown = assets.slice(0, 2).map((asset) => asset.name);
  const more = count - shown.length;
  return `${shown.join(", ")}${more > 0 ? ` และอีก ${more} รายการ` : ""}`;
}

export const withNames = (text: string, notice: z.infer<typeof noticeSchema>) => notice.assets.length ? `${text}: ${assetNames(notice)}` : text;

type NoticeDraft = Omit<ReturnNoticeItem, "dateNote" | "bellOnly"> & { notes: string[] };

/** Newest first. The second line is the notes that are not empty, then the date. */
export function toNoticeItems(drafts: NoticeDraft[]): ReturnNoticeItem[] {
  return drafts
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .map(({ notes, ...item }) => ({ ...item, dateNote: [...notes, when.format(new Date(item.at))].filter(Boolean).join(" · "), bellOnly: true }));
}

/** Newest first. `admin`: an Asset Admin has no My Assets page, so their own notices open Assets. */
export function returnNoticeItems({ waiting, received, recalls, declined }: z.infer<typeof returnNoticesSchema>, admin: boolean): ReturnNoticeItem[] {
  return toNoticeItems([
    ...waiting.map((notice) => ({
      at: notice.requestedAt, id: `return-waiting-${notice.batchId}`, kind: "task" as const,
      title: `แจ้งคืนทรัพย์สิน ${notice.count} รายการ · ${notice.requestedBy.name || "ผู้ถือครอง"}`,
      notes: [assetNames(notice)],
      href: "/asset-workspace/assets?return_requested=true",
    })),
    ...received.map((notice) => ({
      // One submit can be received in parts, and each part is its own notice.
      at: notice.receivedAt, id: `return-received-${notice.batchId}-${notice.receivedAt}`, kind: "approval" as const,
      title: `รับคืนทรัพย์สินแล้ว ${notice.count} รายการ`,
      notes: [assetNames(notice)],
      href: admin ? "/asset-workspace/assets" : "/asset-workspace/my-assets",
    })),
    ...recalls.map((notice) => ({
      at: notice.recalledAt, id: `return-recall-${notice.batchId}`, kind: "task" as const,
      title: `คำขอคืนทรัพย์สินจากผู้ดูแลทรัพย์สิน ${notice.recalledBy.name ?? ""}`.trim(),
      notes: [withNames(`ขอให้คุณส่งคืน ${notice.count} รายการ`, notice)],
      href: recallHref(notice.batchId, admin),
    })),
    ...declined.map((notice) => ({
      at: notice.declinedAt, id: `return-declined-${notice.batchId}`, kind: "task" as const,
      title: `ผู้ถือครองปฏิเสธการคืน ${notice.count} รายการ · ${notice.declinedBy.name || "ผู้ถือครอง"}`,
      notes: [assetNames(notice), notice.reason ? `เหตุผล: ${notice.reason}` : ""],
      // Core sends no asset ids, so this shows everything the holder has.
      href: `/asset-workspace/assets?${new URLSearchParams({ custody_type: "person", custody_id: notice.declinedBy.id })}`,
    })),
  ]);
}
