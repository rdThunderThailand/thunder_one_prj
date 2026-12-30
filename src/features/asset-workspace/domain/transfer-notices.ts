import { z } from "zod";
import { transferHref } from "./asset-transfer-request.ts";
import { noticeSchema, toNoticeItems, withNames, type ReturnNoticeItem } from "./return-notices.ts";

// Transfer notices for the Topbar bell (Thunder_Core docs/api/asset-workspace-transfers.md). They are not in My Work.

const target = z.object({ id: z.string(), name: z.string().nullable() });

export const transferNoticesSchema = z.object({
  waiting: z.array(noticeSchema.extend({ batchId: z.string(), requestedBy: target, to: target, requestedAt: z.string() })),
  rejected: z.array(z.object({ batchId: z.string(), count: z.number(), reason: z.string(), rejectedAt: z.string() })),
  /** `requested`: the holder asked and it was approved; otherwise an Asset Admin transferred directly. */
  sent: z.array(noticeSchema.extend({ id: z.string(), requested: z.boolean(), to: target, transferredAt: z.string() })),
  received: z.array(noticeSchema.extend({ id: z.string(), from: target, transferredAt: z.string() })),
});

/** Newest first. `admin`: an Asset Admin has no My Assets page, so their own notices open Assets. */
export function transferNoticeItems({ waiting, rejected, sent, received }: z.infer<typeof transferNoticesSchema>, admin: boolean): ReturnNoticeItem[] {
  const own = admin ? "/asset-workspace/assets" : "/asset-workspace/my-assets";
  return toNoticeItems([
    ...waiting.map((item) => ({
      at: item.requestedAt, id: `transfer-waiting-${item.batchId}`, kind: "task" as const,
      title: `คำขอโอนย้ายจากผู้ถือครอง ${item.requestedBy.name ?? ""}`.trim(),
      notes: [withNames(`ขอโอนย้าย ${item.count} รายการให้ ${item.to.name || "ผู้ถือครองใหม่"}`, item)],
      href: transferHref(item.batchId),
    })),
    ...rejected.map((item) => ({
      at: item.rejectedAt, id: `transfer-rejected-${item.batchId}`, kind: "task" as const,
      title: `คำขอโอนย้าย ${item.count} รายการถูกปฏิเสธ`,
      notes: [`เหตุผล: ${item.reason}`],
      href: own,
    })),
    ...sent.map((item) => ({
      at: item.transferredAt, id: `transfer-sent-${item.id}`, kind: "approval" as const,
      title: item.requested ? `คำขอโอนย้าย ${item.count} รายการได้รับอนุมัติแล้ว` : `Asset Admin โอนย้าย ${item.count} รายการของคุณแล้ว`,
      notes: [withNames(`ให้ ${item.to.name || "ผู้ถือครองใหม่"}`, item)],
      href: own,
    })),
    ...received.map((item) => ({
      at: item.transferredAt, id: `transfer-received-${item.id}`, kind: "approval" as const,
      title: `คุณได้รับโอนย้าย ${item.count} รายการ`,
      notes: [withNames(`จาก ${item.from.name || "ผู้ถือครองเดิม"}`, item)],
      href: own,
    })),
  ]);
}
