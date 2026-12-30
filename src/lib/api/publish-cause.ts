/**
 * Maps what Core refuses at publish time (ADR 0114) to a message in the shell's language plus a `cause` the page
 * turns into a button. Matched on the raw message because the same refusal comes from several
 * RPCs (upsert, set_content, set_schedule, activate). Free of routing on purpose: the page knows
 * the Program's type and ids, this file does not.
 */
import { shellTr, type Tr, type Words } from "../shell-tr.ts";

export type PublishCause =
  | "schedule-ended"
  | "schedule-invalid"
  | "no-content"
  | "layout-not-active"
  | "zones-unbound"
  | "nothing-playable"
  | "targets"
  | "channels-inactive"
  | "channels-no-web"
  | "channels-deleted"
  | "no-screens"
  | "files"
  | "signed-out";

export interface PublishCauseResult {
  cause: PublishCause;
  message: string;
}

const NO_END_DATE_HINT: Words = [
  "ถ้าเผยแพร่ตอนนี้จะไม่ได้ออกอากาศเลย กรุณาเลื่อนวันสิ้นสุด หรือเอาวันสิ้นสุดออก",
  "If you publish now, it will never play. Move the end date later or remove it.",
];

export const NO_CONTENT_MESSAGE: Words = [
  "ยังไม่ได้เลือกเนื้อหา หรือเนื้อหาที่เลือกถูกลบไปแล้ว กรุณาเลือกเนื้อหาใหม่",
  "No content is chosen, or the chosen content was deleted. Please choose the content again.",
];

/** `endsAtLabel` is the page's own `dd/mm/yyyy HH:mm`; Core's message carries no date. */
export function scheduleEndedMessage(endsAtLabel?: string, tr: Tr = shellTr): string {
  const hint = tr(...NO_END_DATE_HINT);
  return endsAtLabel
    ? tr(`Program นี้สิ้นสุดเมื่อ ${endsAtLabel} ซึ่งผ่านไปแล้ว ${hint}`, `This Program ended on ${endsAtLabel}, which has passed. ${hint}`)
    : tr(`Program นี้สิ้นสุดแล้ว ${hint}`, `This Program has ended. ${hint}`);
}

/** Refusals from `media_publication_set_schedule` and its migration-20261111170000 recurrence checks. */
const scheduleInvalid: [RegExp, Words][] = [
  [/starts_at is required/, ["ยังไม่ได้ระบุวันเริ่มออกอากาศ กรุณาระบุวันเริ่มในขั้นตอนกำหนดเวลา", "There is no start date yet. Set it in the schedule."]],
  [/ends_at must be after starts_at/, ["วันสิ้นสุดต้องอยู่หลังวันเริ่ม กรุณาแก้วันที่ในขั้นตอนกำหนดเวลา", "The end date must be after the start date. Change the dates in the schedule."]],
  [/daily_start must be before daily_end/, ["เวลาเริ่มต่อวันต้องมาก่อนเวลาสิ้นสุดต่อวัน กรุณาแก้เวลาในขั้นตอนกำหนดเวลา", "The daily start time must be before the daily end time. Change the times in the schedule."]],
  [/recurrence requires daily_start and daily_end/, ["การเล่นซ้ำต้องระบุเวลาเริ่มและเวลาสิ้นสุดต่อวัน กรุณาระบุในขั้นตอนกำหนดเวลา", "A repeating schedule needs a daily start time and end time. Set them in the schedule."]],
  [/unknown timezone/, ["เขตเวลาที่เลือกไม่ถูกต้อง กรุณาเลือกใหม่ในขั้นตอนกำหนดเวลา", "The chosen time zone is not valid. Choose another one in the schedule."]],
  [/recurrence\.|monthly recurrence uses|dates recurrence uses/, ["รูปแบบการเล่นซ้ำไม่ถูกต้อง กรุณาตรวจวันหรือวันที่ที่เลือกในขั้นตอนกำหนดเวลา", "The repeat pattern is not valid. Check the chosen days or dates in the schedule."]],
];

export const NOTHING_PLAYABLE: Words = [
  "ไม่มีเนื้อหาที่เล่นได้ใน Program นี้ กรุณาตรวจสอบว่า Playlist หรือ Layout มีสื่อที่ใช้งานได้",
  "This Program has nothing to play. Check that the Playlist or Layout has media that works.",
];

/** The operator's own names inside a sync-group refusal are kept; the English around them is not. */
function syncGroupMessage(message: string, tr: Tr): string | null {
  const incomplete = /synchronized group target is incomplete — (.+)$/.exec(message);
  if (incomplete) {
    const names = incomplete[1].replace("missing:", tr("ขาด:", "missing:")).trim();
    return tr(`กลุ่มซิงค์ที่เลือกมีช่องทางไม่ครบ (${names}) กรุณาเพิ่มช่องทางที่ขาดให้ครบ`, `The chosen sync Group is not complete (${names}). Add the missing Channels.`);
  }
  const direct = /direct device target inside a synchronized group — (.+)$/.exec(message);
  if (direct) {
    const screen = direct[1].replace("channel:", tr("ช่องทาง:", "Channel:")).replace("group:", tr("กลุ่ม:", "Group:")).trim();
    return tr(
      `จอ ${screen} อยู่ในกลุ่มซิงค์ จึงเลือกจอเดี่ยวไม่ได้ กรุณาเลือกทั้งกลุ่มหรือเอาจอนี้ออก`,
      `Screen ${screen} is in a sync Group, so it cannot be chosen alone. Choose the whole Group or remove this screen.`,
    );
  }
  return null;
}

/**
 * ADR 0099 guards: a Program reaches only active Channels, a Group takes only active Channels, and
 * a Channel in a Group cannot be deactivated. The raw text ends with the operator's own Channel or
 * Group names, which are safe to show; the English around them is not. Null when it is none of these.
 */
export function inactiveChannelMessage(message: string, tr: Tr = shellTr): string | null {
  const notActive = /channels are not active — activate them before publishing: ([^\n]+)/.exec(message);
  if (notActive) {
    return tr(`ช่องทาง ${notActive[1].trim()} ยังไม่เปิดใช้งาน กรุณาเปิดใช้งานช่องทางก่อนเผยแพร่`, `Channel ${notActive[1].trim()} is not active. Activate it before you publish.`);
  }
  const notActiveMembers = /only active channels can join a group — not active: ([^\n]+)/.exec(message);
  if (notActiveMembers) {
    return tr(`เพิ่มเข้ากลุ่มได้เฉพาะช่องทางที่เปิดใช้งาน — ${notActiveMembers[1].trim()} ยังไม่เปิดใช้งาน`, `Only active Channels can join a Group. Not active: ${notActiveMembers[1].trim()}`);
  }
  if (message.includes("only active channels can join a group — activate this channel first")) {
    return tr("เพิ่มเข้ากลุ่มได้เฉพาะช่องทางที่เปิดใช้งาน กรุณาเปิดใช้งานช่องทางนี้ก่อน", "Only active Channels can join a Group. Activate this Channel first.");
  }
  const groups = /remove this channel from its groups before deactivating: ([^\n]+)/.exec(message);
  if (groups) {
    return tr(`ช่องทางนี้ยังอยู่ในกลุ่ม ${groups[1].trim()} กรุณานำออกจากกลุ่มก่อนปิดใช้งาน`, `This Channel is still in Group ${groups[1].trim()}. Remove it from the Group before you deactivate it.`);
  }
  return null;
}

/** ADR 0122 rule 16: `media_publication_activate` names Channels that were deleted. Null when it is not that. */
export function deletedChannelMessage(message: string, tr: Tr = shellTr): string | null {
  const deleted = /these channels were deleted — remove them from this Program: ([^\n]+)/.exec(message);
  return deleted ? tr(`ช่องทาง ${deleted[1].trim()} ถูกลบแล้ว กรุณานำออกจาก Program นี้ก่อนเผยแพร่`, `Channel ${deleted[1].trim()} was deleted. Remove it from this Program before you publish.`) : null;
}

/**
 * `media_publication_activate` refuses a Layout that is not Active, one with unbound Zones, and a
 * snapshot that resolves to nothing playable. The unbound-Zone names are the operator's own, so
 * they are kept; the English around them is not. Null when it is none of these.
 */
export function layoutNotReadyMessage(message: string, tr: Tr = shellTr): string | null {
  if (message.includes("composition is not active")) {
    return tr("Layout ที่เลือกยังไม่ Active กรุณา Activate Layout ก่อนเผยแพร่", "The chosen Layout is not Active. Activate it before you publish.");
  }
  const unbound = /zone\(s\) (.+) are unbound/.exec(message);
  if (unbound) {
    return tr(`Layout ยังไม่ได้ผูก Content ให้ Zone: ${unbound[1].trim()} กรุณาผูก Content ให้ครบทุก Zone`, `These Zones of the Layout have no content: ${unbound[1].trim()}. Add content to every Zone.`);
  }
  if (message.includes("produced zero resolvable snapshot items")) return tr(...NOTHING_PLAYABLE);
  return null;
}

/**
 * `media_publication_activate` refuses a snapshot that holds a trashed Asset (ADR 0091 Decision 2).
 * Returns the file names it lists, or null when the message is about something else. The names are
 * the operator's own titles, so they are safe to show; the surrounding English is not.
 */
export function trashedAssetNames(message: string): string | null {
  const match = /remove or restore from Trash: ([^;]+)/.exec(message);
  return match ? match[1].trim() : null;
}

export const trashedAssetMessage = (names: string, tr: Tr = shellTr) =>
  tr(`มีไฟล์ที่อยู่ในถังขยะ (${names}) กรุณานำออกจาก Playlist/Layout หรือกู้คืนไฟล์ก่อนเผยแพร่`, `Some files are in Trash (${names}). Remove them from the Playlist/Layout or restore them before you publish.`);

/** Same refusal for an Asset whose file was permanently deleted, so Recover is not an option (ADR 0101). */
export function deletedFileNames(message: string): string | null {
  const match = /file was deleted, replace it: ([^;]+)/.exec(message);
  return match ? match[1].trim() : null;
}

export const deletedFileMessage = (names: string, tr: Tr = shellTr) =>
  tr(`ไฟล์ถูกลบถาวรแล้ว (${names}) กรุณาเปลี่ยนเป็นไฟล์อื่นใน Playlist/Layout ก่อนเผยแพร่`, `Some files were deleted for good (${names}). Replace them in the Playlist/Layout before you publish.`);

/** A file can be refused at upload without ever being converted, so the words name no conversion. */
export const failedFilesMessage = (names: string, tr: Tr) => tr(`มีไฟล์ที่ใช้ไม่ได้ (${names}) กรุณาเปลี่ยนเป็นไฟล์อื่นก่อนเผยแพร่`, `Some files can't be used (${names}). Replace them before you publish.`);
export const processingFilesMessage = (names: string, tr: Tr) => tr(`ไฟล์ยังแปลงไม่เสร็จ (${names}) กรุณารอให้เสร็จหรือเอาไฟล์ออกก่อน แล้วลองเผยแพร่อีกครั้ง`, `Some files are still converting (${names}). Wait until they finish or remove them, then publish again.`);
/** Core names the items without saying which are images, so the words fit both. */
export const unknownLengthMessage = (names: string, tr: Tr) =>
  tr(`มีรายการที่ยังไม่มี Duration (${names}) กรุณาใส่ Duration ใน Playlist/Layout ก่อนเผยแพร่`, `Some items have no Duration (${names}). Set one in the Playlist/Layout before you publish.`);

/**
 * The `cannot activate — …` refusal joins every file problem with "; " (failed, processing, trashed,
 * deleted can all appear at once). Each part is read here so none falls through to raw English.
 * Null when no part is a file problem — `cannot activate — equal-priority overlap …` is not.
 */
function fileRefusalMessage(message: string, tr: Tr): string | null {
  const body = /cannot activate — ([\s\S]+)$/.exec(message)?.[1];
  if (!body) return null;
  const parts: string[] = [];
  for (const part of body.split("; ")) {
    const names = (prefix: string) => part.startsWith(prefix) ? part.slice(prefix.length).trim() : null;
    const failed = names("replace this file: ");
    const processing = names("wait — conversion in flight: ");
    const trashed = names("remove or restore from Trash: ");
    const deleted = names("file was deleted, replace it: ");
    const unknownLength = names("unknown length, set a duration: ");
    if (failed) parts.push(failedFilesMessage(failed, tr));
    else if (processing) parts.push(processingFilesMessage(processing, tr));
    else if (trashed) parts.push(trashedAssetMessage(trashed, tr));
    else if (deleted) parts.push(deletedFileMessage(deleted, tr));
    else if (unknownLength) parts.push(unknownLengthMessage(unknownLength, tr));
  }
  return parts.length ? parts.join(" · ") : null;
}

/**
 * ADR 0020 §8: a Program with a Web Asset (YouTube live) reaches only devices whose player reports
 * `web_v1`. Core lists each refused device as `<Channel> (group <Group>, player <version>)`, joined by
 * `; `; the names are the operator's own, the English around them is not.
 */
export function noWebChannelMessage(message: string, tr: Tr = shellTr): string | null {
  const list = /these channels cannot play web content yet — update their player: ([^\n]+)/.exec(message);
  if (!list) return null;
  const devices = list[1]
    .trim()
    .replace(/player version unknown/g, tr("ไม่ทราบเวอร์ชัน player", "player version unknown"))
    .replace(/\(group /g, tr("(กลุ่ม ", "(Group "))
    .replace(/, group /g, tr(", กลุ่ม ", ", Group "))
    .split("; ")
    .join(", ");
  return tr(`ช่องทางเหล่านี้ยังเล่น YouTube live ไม่ได้ ต้องอัปเดต player ก่อน: ${devices}`, `These Channels cannot play YouTube live yet. Update their player first: ${devices}`);
}

export function classifyPublishCause(message: string, tr: Tr = shellTr): PublishCauseResult | null {
  if (message.includes("[schedule] end time is in the past") && !message.includes("use End program")) {
    return { cause: "schedule-ended", message: scheduleEndedMessage(undefined, tr) };
  }
  const schedule = scheduleInvalid.find(([pattern]) => pattern.test(message));
  if (schedule) return { cause: "schedule-invalid", message: tr(...schedule[1]) };

  if (/publication has no (layout|playlist)|not found: composition not found/.test(message)) {
    return { cause: "no-content", message: tr(...NO_CONTENT_MESSAGE) };
  }
  if (message.includes("composition is not active")) {
    return { cause: "layout-not-active", message: layoutNotReadyMessage(message, tr) as string };
  }
  if (/zone\(s\) .+ are unbound/.test(message)) {
    return { cause: "zones-unbound", message: layoutNotReadyMessage(message, tr) as string };
  }
  if (/playlist \S+ has no items|produced zero resolvable snapshot items/.test(message)) {
    return { cause: "nothing-playable", message: tr(...NOTHING_PLAYABLE) };
  }

  const sync = syncGroupMessage(message, tr);
  if (sync) return { cause: "targets", message: sync };
  if (message.includes("at least one target is required")) {
    return { cause: "targets", message: tr("ยังไม่ได้เลือกปลายทาง กรุณาเลือกช่องทางหรือกลุ่มอย่างน้อย 1 รายการ", "No target chosen yet. Choose at least 1 Channel or Group.") };
  }
  if (/not found: channel(?: group)?(?! type)(?: \S+)? not found/.test(message)) {
    return { cause: "targets", message: tr("ไม่พบช่องทางหรือกลุ่มที่เลือก อาจถูกลบไปแล้ว กรุณาเลือกปลายทางใหม่", "The chosen Channel or Group was not found. It may have been deleted. Please choose the targets again.") };
  }

  const deletedChannels = deletedChannelMessage(message, tr);
  if (deletedChannels) return { cause: "channels-deleted", message: deletedChannels };
  if (message.includes("channels are not active — activate them before publishing")) {
    return { cause: "channels-inactive", message: inactiveChannelMessage(message, tr) as string };
  }
  const noWeb = noWebChannelMessage(message, tr);
  if (noWeb) return { cause: "channels-no-web", message: noWeb };
  if (message.includes("the targets have no screens")) {
    return { cause: "no-screens", message: tr("ช่องทางหรือกลุ่มที่เลือกยังไม่มีจอ กรุณาเพิ่มจอก่อนเผยแพร่", "The chosen Channels or Groups have no screens. Add a screen before you publish.") };
  }

  const files = fileRefusalMessage(message, tr);
  if (files) return { cause: "files", message: files };
  return null;
}
