/**
 * ADR 0126: the one table that turns what Core refuses into text in the shell's language. Core sends no error code,
 * only `{error: "<prefix> <message>"}`, and `callMedia` forwards only the six prefixes below, so
 * every rule is bound to one of them. `classifyApiError` is the only caller.
 *
 * Order matters: the first rule that matches wins, and `publish-cause.ts` (ADR 0114) is consulted
 * only after the whole table, so a rule here beats a publish cause on the same text.
 */
import type { ApiErrorKind } from "./api-error.ts";
import { shellTr, type Tr, type Words } from "../shell-tr.ts";
import { classifyPublishCause, inactiveChannelMessage, NO_CONTENT_MESSAGE, type PublishCause } from "./publish-cause.ts";

export const REFUSAL_PREFIXES = [
  "Invalid input: ",
  "not found: ",
  "Already exists: ",
  "Already in use: ",
  "Already modified: ",
  "Already active: ",
] as const;
export type RefusalPrefix = (typeof REFUSAL_PREFIXES)[number];

/** Only where a caller does something other than show `message` (ADR 0126 §4). */
export type RefusalReason = "duplicate-name" | "needs-confirm" | "stale-draft" | "program-refused" | "in-use";

/** The tag `media_core.publication_error_tag` puts on a Program edit refusal. */
export type ProgramPart = "details" | "content" | "targets" | "schedule" | "publish";

export interface RefusalResult {
  kind: ApiErrorKind;
  message: string;
  reason?: RefusalReason;
  cause?: PublishCause;
  names?: string[];
}

export interface RefusalRule {
  prefix: RefusalPrefix;
  /** Tested on the text after the prefix, with any leading `[part]` tags removed. */
  match: RegExp;
  /** Applies only to a refusal carrying this tag (a Core text raised by several RPCs). */
  part?: ProgramPart;
  build: (found: RegExpExecArray, tr: Tr) => RefusalResult;
}

const PART_TAG = /\[(details|content|targets|schedule|publish)\]/;
const ALL_PART_TAGS = /\[(?:details|content|targets|schedule|publish)\]\s*/g;
const LEADING_PART_TAGS = /^(?:\[(?:details|content|targets|schedule|publish)\]\s*)+/;
const PROGRAM_WRAPPER = /^Invalid input: program "(.+)" — ([\s\S]*)$/;

const CONFLICT_MESSAGE: Words = [
  "ข้อมูลถูกแก้ไขจากที่อื่นระหว่างที่คุณทำงานอยู่ กรุณาโหลดหน้านี้ใหม่ก่อนบันทึกอีกครั้ง",
  "Someone else changed this while you were working. Reload this page before you save again.",
];
const rejected = (message: string, extra: Partial<RefusalResult> = {}): RefusalResult => ({ kind: "rejected", message, ...extra });

export const CORE_REFUSAL_RULES: readonly RefusalRule[] = [
  // `Already active:` means the first attempt won, so it is not a failure (ADR 0126 §6).
  {
    prefix: "Already active: ",
    match: /^publication is not a draft/,
    build: (_, tr) => ({ kind: "already-active", message: tr("Program นี้ไม่ได้อยู่ในสถานะ Draft แล้ว กรุณาโหลดหน้านี้ใหม่", "This Program is no longer a Draft. Please reload this page.") }),
  },
  {
    prefix: "Already active: ",
    match: /^channel is already active/,
    build: (_, tr) => ({ kind: "already-active", message: tr("Channel นี้เปิดใช้งานอยู่แล้ว กรุณาโหลดหน้านี้ใหม่", "This Channel is already active. Please reload this page.") }),
  },

  // Revision conflicts (ADR 0003): matched on the prefix, not on the shared 409 bucket.
  {
    prefix: "Already modified: ",
    match: /^composition was changed elsewhere/,
    build: (_, tr) => ({ kind: "conflict", message: tr("Layout นี้ถูกแก้ไขจากที่อื่น กรุณาโหลดใหม่แล้วลองอีกครั้ง", "This Layout was changed somewhere else. Reload it and try again.") }),
  },
  { prefix: "Already modified: ", match: /./, build: (_, tr) => ({ kind: "conflict", message: tr(...CONFLICT_MESSAGE) }) },

  // Name collisions. The two `layouts`/`compositions` texts are told apart by Core's own noun.
  {
    prefix: "Already exists: ",
    match: /^a layout named /,
    build: (_, tr) => rejected(tr("มี Template ชื่อนี้อยู่แล้ว กรุณาตั้งชื่ออื่น", "A Template with this name already exists. Please choose another name."), { reason: "duplicate-name" }),
  },
  {
    prefix: "Already exists: ",
    match: /^a composition named /,
    build: (_, tr) => rejected(tr("มี Layout ชื่อนี้อยู่แล้ว กรุณาตั้งชื่ออื่น", "A Layout with this name already exists. Please choose another name."), { reason: "duplicate-name" }),
  },
  {
    prefix: "Already exists: ",
    match: /^no free name for restored composition /,
    build: (_, tr) => rejected(tr("กู้คืน Layout ไม่ได้ เพราะไม่มีชื่อว่าง กรุณาเปลี่ยนชื่อ Layout ที่ชื่อซ้ำก่อน", "This Layout cannot be restored because its name is taken. Rename the Layout that uses the same name first.")),
  },
  {
    prefix: "Invalid input: ",
    match: /^a folder with this name already exists here/,
    build: (_, tr) => rejected(tr("มีโฟลเดอร์ชื่อนี้อยู่แล้วในที่เดียวกัน กรุณาตั้งชื่ออื่น", "A folder with this name already exists here. Please choose another name."), { reason: "duplicate-name" }),
  },
  {
    prefix: "Already exists: ",
    match: /^a channel named /,
    build: (_, tr) => rejected(tr("มี Channel ชื่อนี้อยู่แล้ว กรุณาตั้งชื่ออื่น", "A Channel with this name already exists. Please choose another name."), { reason: "duplicate-name" }),
  },
  {
    prefix: "Already exists: ",
    match: /^a channel group named /,
    build: (_, tr) => rejected(tr("มี Channel Group ชื่อนี้อยู่แล้ว กรุณาตั้งชื่ออื่น", "A Channel Group with this name already exists. Please choose another name."), { reason: "duplicate-name" }),
  },

  // Channels and Channel Groups (ADR 0074, 0122). The `cannot remove` rule must stay ahead of any
  // looser "target this channel" match; the delete and deactivate refusals share one verb-free line.
  {
    prefix: "Already in use: ",
    match: /^cannot remove .+ while these publications target this channel/,
    build: (_, tr) => rejected(tr("เปลี่ยน Player ไม่ได้ เพราะยังมี Program ที่ Active หรือกำหนดเวลาไว้ใช้ Channel นี้อยู่", "The Player cannot be changed because an Active or scheduled Program still uses this Channel.")),
  },
  {
    prefix: "Invalid input: ",
    match: /confirm to continue/,
    build: (_, tr) =>
      rejected(tr("ข้อมูลการแสดงผลของ Player เปลี่ยนไป กรุณารีเฟรชรายการ Player ตรวจสอบคำเตือน แล้วยืนยันอีกครั้ง", "The display details of this Player changed. Refresh the Player list, check the warning, then confirm again."), {
        reason: "needs-confirm",
      }),
  },
  {
    prefix: "Invalid input: ",
    match: /^remove this channel from its groups before deleting: (.+)$/,
    build: (found, tr) => rejected(tr(`ลบ Channel นี้ไม่ได้ — ยังอยู่ใน Group: ${found[1]} กรุณานำออกจาก Group ก่อน`, `This Channel cannot be deleted. It is still in Group: ${found[1]}. Remove it from the Group first.`)),
  },
  {
    prefix: "Already in use: ",
    match: /^these publications still target this channel: (.+)$/,
    build: (found, tr) =>
      rejected(tr(`ยังมี Program ใช้ Channel นี้อยู่: ${found[1]} กรุณายกเลิกหรือย้าย Program เหล่านี้ก่อน`, `These Programs still use this Channel: ${found[1]}. Cancel or move them first.`), { reason: "in-use" }),
  },
  {
    prefix: "Already in use: ",
    match: /^this channel has Program or playback history and cannot be deleted yet/,
    build: (_, tr) => rejected(tr("ลบ Channel นี้ไม่ได้ เพราะมีประวัติ Program หรือการเล่นอยู่ กรุณาปิดใช้งานแทน", "This Channel cannot be deleted because it has Program or playback history. Deactivate it instead.")),
  },
  {
    prefix: "Already in use: ",
    match: /^remove this group from these publications first: (.+)$/,
    build: (found, tr) =>
      rejected(tr(`Group นี้ยังถูกใช้ใน Program: ${found[1]} กรุณายกเลิกหรือย้าย Program เหล่านี้ก่อนลบ`, `These Programs still use this Group: ${found[1]}. Cancel or move them before you delete it.`), { reason: "in-use" }),
  },
  {
    // One partial unique index (ADR 0074 §5) behind five raises in three RPCs.
    prefix: "Invalid input: ",
    match: /already synchronized elsewhere|already in another synchronized group|only one synchronized group/,
    build: (_, tr) => rejected(tr("Channel หนึ่งอยู่ใน Group แบบ Synchronized ได้เพียง Group เดียว กรุณานำออกจาก Group เดิมก่อน", "A Channel can be in only one Synchronized Group. Remove it from its current Group first.")),
  },

  // Program edit. Both set_zones and update_published refusals must sit ahead of `classifyPublishCause`,
  // whose `/zone\(s\) .+ are unbound/` and `[schedule] end time is in the past` would claim them.
  {
    prefix: "Invalid input: ",
    match: /^cannot leave an active composition incomplete — zone\(s\) (.+) are unbound/,
    build: (found, tr) => rejected(tr(`บันทึกไม่ได้ — Layout ที่ Active อยู่ต้องผูก Content ให้ครบทุก Zone ยังไม่ได้ผูก: ${found[1].trim()}`, `Cannot save. An Active Layout needs content in every Zone. Still empty: ${found[1].trim()}`)),
  },
  {
    prefix: "Invalid input: ",
    match: /^end time is in the past — use End program/,
    build: (_, tr) => rejected(tr("วันสิ้นสุดผ่านไปแล้ว กรุณาใช้ End program แทนการแก้ไขวันสิ้นสุด", "The end date has passed. Use End program instead of changing the end date.")),
  },
  {
    prefix: "Invalid input: ",
    match: /^only draft publications can be edited/,
    build: (_, tr) => rejected(tr("Program นี้ไม่ใช่ Draft แล้ว จึงแก้ไขในหน้านี้ไม่ได้ กรุณาโหลดหน้านี้ใหม่", "This Program is no longer a Draft, so it cannot be edited here. Please reload this page."), { reason: "stale-draft" }),
  },
  {
    prefix: "not found: ",
    match: /^publication not found for this tenant/,
    build: (_, tr) => ({
      kind: "not-found",
      message: tr("ไม่พบเนื้อหานี้ อาจถูกลบไปแล้วหรือลิงก์ไม่ถูกต้อง", "This content was not found. It may have been deleted, or the link is wrong."),
      reason: "stale-draft",
    }),
  },
  {
    prefix: "Invalid input: ",
    match: /^html and dynamic content cannot be edited here/,
    build: (_, tr) => rejected(tr("Program ประเภท HTML หรือ Dynamic แก้ไขเนื้อหาในหน้านี้ไม่ได้", "The content of an HTML or Dynamic Program cannot be edited here.")),
  },
  {
    prefix: "Invalid input: ",
    match: /^at least one media asset is required/,
    build: (_, tr) => rejected(tr("ยังไม่ได้เลือกสื่อ กรุณาเลือกสื่ออย่างน้อย 1 รายการ", "No media chosen yet. Choose at least 1 item.")),
  },
  {
    prefix: "not found: ",
    match: /^playlist not found for this tenant/,
    part: "content",
    build: (_, tr) => ({ kind: "not-found", message: tr(...NO_CONTENT_MESSAGE), cause: "no-content" }),
  },
  {
    prefix: "not found: ",
    match: /^screen \S+ not found for this tenant/,
    part: "targets",
    build: (_, tr) => ({ kind: "not-found", message: tr("ไม่พบจอที่เลือก อาจถูกลบไปแล้ว กรุณาเลือกปลายทางใหม่", "The chosen screen was not found. It may have been deleted. Please choose the screens again.") }),
  },
  {
    prefix: "Invalid input: ",
    match: /^duplicate target — /,
    build: (_, tr) => rejected(tr("เลือกปลายทางซ้ำกัน กรุณาเอารายการที่ซ้ำออก", "The same target is chosen twice. Remove the duplicate.")),
  },

  // Playlist trash.
  {
    prefix: "Invalid input: ",
    match: /^playlist is used by an active or draft publication: (.+)$/,
    build: (found, tr) =>
      rejected(tr(`ย้ายลงถังไม่ได้ — Playlist นี้ถูกใช้อยู่ใน Program ที่ Active หรือ Draft: ${found[1]} กรุณายกเลิก Program เหล่านั้นก่อน`, `Cannot move to Trash. Active or Draft Programs use this Playlist: ${found[1]}. Cancel them first.`), {
        reason: "in-use",
      }),
  },
  {
    prefix: "Invalid input: ",
    match: /^this playlist belongs to a publication and cannot be deleted on its own/,
    build: (_, tr) => rejected(tr("ลบไม่ได้ — Playlist นี้ถูกสร้างโดย Program ให้ลบที่ Program แทน", "Cannot delete. A Program created this Playlist, so delete it from that Program.")),
  },

  // Layout and Template save.
  {
    prefix: "Invalid input: ",
    match: /^zones (\d+) and (\d+) overlap/,
    build: (found, tr) =>
      rejected(tr(`บันทึกไม่ได้ — Zone ลำดับที่ ${found[1]} และ ${found[2]} ซ้อนทับกัน กรุณาปรับขนาดหรือตำแหน่งใหม่`, `Cannot save. Zones ${found[1]} and ${found[2]} overlap. Change their size or position.`)),
  },
  {
    prefix: "Invalid input: ",
    match: /^zone (\d+) is out of bounds/,
    build: (found, tr) =>
      rejected(tr(`บันทึกไม่ได้ — Zone ลำดับที่ ${found[1]} เกินขอบ Canvas กรุณาย่อหรือเลื่อน Zone ให้อยู่ในกรอบ`, `Cannot save. Zone ${found[1]} goes past the edge of the Canvas. Shrink it or move it inside.`)),
  },
  {
    prefix: "Invalid input: ",
    match: /^zone (\d+) must have positive width and height/,
    build: (found, tr) => rejected(tr(`บันทึกไม่ได้ — Zone ลำดับที่ ${found[1]} ต้องมีความกว้างและความสูงมากกว่า 0`, `Cannot save. The width and height of Zone ${found[1]} must be more than 0.`)),
  },
  {
    prefix: "Invalid input: ",
    match: /^a layout needs at least one zone/,
    build: (_, tr) => rejected(tr("บันทึกไม่ได้ — ต้องมีอย่างน้อย 1 Zone", "Cannot save. At least 1 Zone is needed.")),
  },
  {
    prefix: "Invalid input: ",
    match: /^zone is used by composition\(s\) (.+)/,
    build: (found, tr) => rejected(tr(`ลบ Zone ไม่ได้ — Template นี้ยังถูกใช้ใน: ${found[1]}`, `This Zone cannot be deleted. This Template is still used in: ${found[1]}`), { reason: "in-use" }),
  },
  {
    prefix: "Invalid input: ",
    match: /^playlist is in Trash: (.+)$/,
    build: (found, tr) => rejected(tr(`Playlist ${found[1]} อยู่ในถังขยะ กู้คืนก่อนจึงจะใส่ใน Layout ได้`, `Playlist ${found[1]} is in Trash. Restore it before you add it to a Layout.`)),
  },
  {
    prefix: "Invalid input: ",
    match: /^cannot change the layout of an active composition/,
    build: (_, tr) => rejected(tr("เปลี่ยน Template ไม่ได้ขณะ Layout กำลัง Active", "The Template cannot be changed while the Layout is Active.")),
  },
  {
    prefix: "Invalid input: ",
    match: /^cannot move a composition back to draft/,
    build: (_, tr) => rejected(tr("ย้าย Layout กลับไป Draft ไม่ได้", "A Layout cannot go back to Draft.")),
  },
];

export function programPart(message: string): ProgramPart | undefined {
  return PART_TAG.exec(message)?.[1] as ProgramPart | undefined;
}

function matchTable(message: string, part: ProgramPart | undefined, tr: Tr): RefusalResult | null {
  for (const rule of CORE_REFUSAL_RULES) {
    if (!message.startsWith(rule.prefix) || (rule.part && rule.part !== part)) continue;
    const found = rule.match.exec(message.slice(rule.prefix.length).replace(LEADING_PART_TAGS, ""));
    if (found) return rule.build(found, tr);
  }
  return null;
}

function publishCauseResult(message: string, tr: Tr): RefusalResult | null {
  const publish = classifyPublishCause(message, tr);
  return publish ? rejected(publish.message, { cause: publish.cause }) : null;
}

/**
 * The table, then the publish causes. `classifyPublishCause` always sees the raw message first because
 * Core writes `[schedule]` into the text itself; only when that names no cause is the tag stripped, so
 * `not found: [content] composition not found` still reaches `no-content`.
 */
function lookup(message: string, withChannelGuards: boolean, tr: Tr): RefusalResult | null {
  const part = programPart(message);
  const stripped = part ? message.replace(ALL_PART_TAGS, "") : message;
  const guard = (text: string) => {
    const inactive = withChannelGuards ? inactiveChannelMessage(text, tr) : null;
    return inactive ? rejected(inactive) : null;
  };
  return (
    matchTable(message, part, tr) ??
    publishCauseResult(message, tr) ??
    guard(message) ??
    (part ? (publishCauseResult(stripped, tr) ?? guard(stripped)) : null)
  );
}

/**
 * Null when the message is none of the refusals the table knows. A Publish changes refusal
 * (`program "<name>" — <inner>`) is unwrapped and its inner message classified again.
 */
export function classifyCoreRefusal(message: string, tr: Tr = shellTr): RefusalResult | null {
  const wrapped = PROGRAM_WRAPPER.exec(message);
  if (!wrapped) return lookup(message, true, tr);
  const inner = lookup(wrapped[2], false, tr) ?? rejected(tr("ไม่ผ่านเงื่อนไขการ Publish", "It does not meet the conditions to Publish."));
  return { ...inner, reason: "program-refused", names: [wrapped[1]] };
}
