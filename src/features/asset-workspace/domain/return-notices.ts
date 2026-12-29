import { z } from "zod";
import { recallHref } from "./asset-recall.ts";

// Return notices for the Topbar bell (Thunder_Core docs/api/asset-workspace-returns.md). They are not in My Work.

const person = z.object({ id: z.string(), name: z.string().nullable() });

export const returnNoticesSchema = z.object({
  waiting: z.array(z.object({
    batchId: z.string(), requestedBy: person, count: z.number(), requestedAt: z.string(),
  })),
  received: z.array(z.object({ batchId: z.string(), count: z.number(), receivedAt: z.string() })),
  // Absent from a Core without recalls. `recalls`: for the caller to answer; `declined`: refused recalls of the caller.
  recalls: z.array(z.object({ batchId: z.string(), recalledBy: person, count: z.number(), recalledAt: z.string() })).default([]),
  declined: z.array(z.object({
    batchId: z.string(), declinedBy: person, count: z.number(), reason: z.string().nullable(), declinedAt: z.string(),
  })).default([]),
});

export interface ReturnNoticeItem {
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

/** Newest first. `admin`: an Asset Admin has no My Assets page, so their own notices open Assets. */
export function returnNoticeItems({ waiting, received, recalls, declined }: z.infer<typeof returnNoticesSchema>, admin: boolean): ReturnNoticeItem[] {
  const items: { at: string; id: string; kind: ReturnNoticeItem["kind"]; title: string; note?: string; href: string }[] = [
    ...waiting.map((notice) => ({
      at: notice.requestedAt, id: `return-waiting-${notice.batchId}`, kind: "task" as const,
      title: `แจ้งคืนทรัพย์สิน ${notice.count} รายการ · ${notice.requestedBy.name || "ผู้ถือครอง"}`,
      href: "/asset-workspace/assets?return_requested=true",
    })),
    ...received.map((notice) => ({
      // One submit can be received in parts, and each part is its own notice.
      at: notice.receivedAt, id: `return-received-${notice.batchId}-${notice.receivedAt}`, kind: "approval" as const,
      title: `รับคืนทรัพย์สินแล้ว ${notice.count} รายการ`,
      href: admin ? "/asset-workspace/assets" : "/asset-workspace/my-assets",
    })),
    ...recalls.map((notice) => ({
      at: notice.recalledAt, id: `return-recall-${notice.batchId}`, kind: "task" as const,
      title: `คำขอคืนทรัพย์สินจากผู้ดูแลทรัพย์สิน ${notice.recalledBy.name ?? ""}`.trim(),
      note: `ขอให้คุณส่งคืน ${notice.count} รายการ`,
      href: recallHref(notice.batchId, admin),
    })),
    ...declined.map((notice) => ({
      at: notice.declinedAt, id: `return-declined-${notice.batchId}`, kind: "task" as const,
      title: `ผู้ถือครองปฏิเสธการคืน ${notice.count} รายการ · ${notice.declinedBy.name || "ผู้ถือครอง"}`,
      note: notice.reason ? `เหตุผล: ${notice.reason}` : undefined,
      // Core does not name the assets, so this shows everything the holder has.
      href: `/asset-workspace/assets?${new URLSearchParams({ custody_type: "person", custody_id: notice.declinedBy.id })}`,
    })),
  ];
  return items
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .map(({ at, note, ...item }) => ({ ...item, dateNote: [note, when.format(new Date(at))].filter(Boolean).join(" · "), bellOnly: true }));
}
