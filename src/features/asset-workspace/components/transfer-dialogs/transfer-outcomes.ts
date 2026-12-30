// What a refused transfer, approval or rejection means for the dialog. Kept free of React so it can be checked on its own.
import type { AssignManyResult } from "../../services/asset-assignments-write.ts";
import { refusedText, TH_TRANSFER } from "./transfer-dialogs-th.ts";

export type Refused = Extract<AssignManyResult, { ok: false }>;
type Asset = { id: string; name: string; asset_code: string };
type Action = "transfer" | "approve" | "reject" | "request" | "cancel";
export interface TransferOutcome {
  text: string;
  /** One line for each refused asset. */
  lines: string[];
  /**
   * `action`: the same action cannot work any more, others can. `all`: nothing can be sent until the list is read again.
   * `fields`: back to the fields, because a chosen value is no longer usable.
   */
  lock: "none" | "fields" | "action" | "all";
}

const NOUN: Record<Action, string> = {
  transfer: "โอนย้าย", approve: "อนุมัติคำขอโอนย้าย", reject: "ปฏิเสธคำขอโอนย้าย", request: "ส่งคำขอโอนย้าย", cancel: "ยกเลิกคำขอโอนย้าย",
};
const NOT_SAVED = "ระบบไม่บันทึกรายการใด";
const REOPEN = "กรุณาปิดหน้าต่างนี้แล้วเลือกจากรายการล่าสุดอีกครั้ง";
const STILL_WAITING = "คำขอยังรออนุมัติอยู่ และยังปฏิเสธคำขอได้";
const CHANGED = new Set(["STALE", "INVALID_STATE"]);

/** For an approval, `NOT_FOUND` means the new holder or location: the caller has read that the request is still open. */
export function transferOutcome(action: Action, result: Refused, assets: readonly Asset[]): TransferOutcome {
  const noun = NOUN[action];
  if (result.uncertain) {
    return { text: `อาจ${noun}ไปแล้ว แต่ระบบไม่ได้รับคำตอบ กรุณาปิดหน้าต่างนี้แล้วตรวจสอบรายการก่อนลองอีกครั้ง`, lines: [], lock: "all" };
  }
  if (result.blocked.length || CHANGED.has(result.code)) {
    const lines = result.blocked.flatMap((item) => {
      const asset = assets.find(({ id }) => id === item.assetId);
      return asset ? [`${asset.asset_code} ${asset.name}: ${refusedText(item.reason)}`] : [];
    });
    const why = lines.length ? "" : "ข้อมูลเปลี่ยนไป ";
    return action === "approve"
      ? { text: `${why}อนุมัติคำขอนี้ไม่ได้ ${NOT_SAVED} ${STILL_WAITING}`, lines, lock: "action" }
      : { text: `${why}${noun}ไม่ได้ ${NOT_SAVED}ในครั้งนี้ ${REOPEN}`, lines, lock: "all" };
  }
  if (result.code === "NOT_FOUND") {
    if (action === "cancel") return { text: TH_TRANSFER.request.gone, lines: [], lock: "all" };
    return action === "approve"
      ? { text: `ผู้ถือครองใหม่หรือสถานที่ปลายทางใช้งานไม่ได้แล้ว จึงอนุมัติไม่ได้ ${NOT_SAVED} กรุณาปฏิเสธคำขอนี้`, lines: [], lock: "action" }
      : { text: `ผู้ถือครองใหม่หรือสถานที่ปลายทางใช้งานไม่ได้แล้ว ${NOT_SAVED} กรุณาเลือกใหม่`, lines: [], lock: "fields" };
  }
  const text = result.code === "UNAUTHENTICATED" ? `เซสชันหมดอายุ ${NOT_SAVED} กรุณาเข้าสู่ระบบอีกครั้ง`
    : result.code === "PERMISSION_DENIED" ? `คุณไม่มีสิทธิ์${noun} ${NOT_SAVED}`
      : `${noun}ไม่สำเร็จ ${NOT_SAVED} กรุณาลองอีกครั้ง`;
  return { text, lines: [], lock: "none" };
}
