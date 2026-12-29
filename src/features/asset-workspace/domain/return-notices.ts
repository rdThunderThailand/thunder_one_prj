import { z } from "zod";

// Return notices for the Topbar bell (Thunder_Core docs/api/asset-workspace-returns.md). They are not in My Work.

export const returnNoticesSchema = z.object({
  waiting: z.array(z.object({
    batchId: z.string(), requestedBy: z.object({ id: z.string(), name: z.string().nullable() }), count: z.number(), requestedAt: z.string(),
  })),
  received: z.array(z.object({ batchId: z.string(), count: z.number(), receivedAt: z.string() })),
});

export interface ReturnNoticeItem {
  id: string;
  kind: "task" | "approval";
  title: string;
  dateNote: string;
  href: string;
  /** Shown in the bell only, so the bell does not count it as My Work. */
  bellOnly: true;
}

const when = new Intl.DateTimeFormat("th-TH", {
  day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Bangkok",
});

/** Newest first: what waits for an Asset Admin, and the caller's own assets that were received. */
export function returnNoticeItems({ waiting, received }: z.infer<typeof returnNoticesSchema>): ReturnNoticeItem[] {
  const items = [
    ...waiting.map((notice) => ({
      at: notice.requestedAt, id: `return-waiting-${notice.batchId}`, kind: "task" as const,
      title: `แจ้งคืนทรัพย์สิน ${notice.count} รายการ · ${notice.requestedBy.name || "ผู้ถือครอง"}`,
      href: "/asset-workspace/assets?return_requested=true",
    })),
    ...received.map((notice) => ({
      // One submit can be received in parts, and each part is its own notice.
      at: notice.receivedAt, id: `return-received-${notice.batchId}-${notice.receivedAt}`, kind: "approval" as const,
      title: `รับคืนทรัพย์สินแล้ว ${notice.count} รายการ`,
      href: "/asset-workspace/my-assets",
    })),
  ];
  return items
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .map(({ at, ...item }) => ({ ...item, dateNote: when.format(new Date(at)), bellOnly: true }));
}
