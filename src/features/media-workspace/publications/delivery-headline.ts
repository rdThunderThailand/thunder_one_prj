import type { AppLocale } from "@/lib/app-locale";
import { formatStart, formatWhen, trFor, type Tr } from "./delivery-copy.ts";
import { hasFiles, isDownloading, screenDownload } from "./delivery-download.ts";
import { isTakingLong, isWindowOpen, type ScreenRow, type ScreenTone } from "./delivery-progress.ts";
import { othersText, showsText } from "./outranking.ts";
import { shortNames } from "./overlap-outcome.ts";
import { hasAiredSince, lastAiring } from "./schedule-airing.ts";
import { DEFAULT_TIMEZONE, zonedToUtcIso } from "./schedule.ts";
import type { PublicationDetail } from "./types/index.ts";

// The one sentence about all screens, and the three steps under it (ADR 0138 decisions 3 and 4).

export type StepTone = "success" | "warning" | "error" | "in-progress" | "neutral" | "pending";

export type DeliveryStep = { label: string; caption: string; tone: StepTone };

export type DeliveryHeadline = {
  tone: ScreenTone;
  icon: "check" | "clock" | "alert" | "error" | "send" | "stop";
  title: string;
  detail: string;
  /** What the operator can do about it, if anything. */
  action: "retry" | "duplicate" | null;
  steps: DeliveryStep[];
};

type Detail = Pick<
  PublicationDetail,
  "schedule" | "playback_window" | "activated_at" | "cancelled_at" | "status" | "effective_status" | "display_status"
>;

type Counts = {
  total: number;
  gotFiles: number;
  playing: number;
  errors: number;
  fileFailed: number;
  unconfirmed: number;
  reconnecting: number;
  moving: number;
  outranked: number;
  notDue: number;
  finished: number;
};

function count(rows: ScreenRow[]): Counts {
  const is = (...codes: ScreenRow["code"][]) => rows.filter((row) => codes.includes(row.code)).length;
  return {
    total: rows.length,
    gotFiles: rows.filter(({ target }) => hasFiles(target)).length,
    playing: is("playing", "file-failed"),
    errors: is("error"),
    fileFailed: is("file-failed"),
    unconfirmed: is("unconfirmed"),
    reconnecting: is("reconnecting"),
    moving: is("waiting", "downloading", "starting"),
    outranked: is("outranked"),
    notDue: is("not-due"),
    finished: is("finished"),
  };
}

type Ctx = { tr: Tr; locale: AppLocale; tz: string; now: Date; rows: ScreenRow[]; c: Counts; detail: Detail; isSlow: boolean };

const offlineCount = (c: Counts) => c.unconfirmed + c.reconnecting;

/** One screen is named with its time, several are counted. */
function offlineNote({ tr, locale, tz, now, rows, c }: Ctx): string {
  const rest = tr("จะเริ่มเองเมื่อกลับมาออนไลน์ ไม่ต้อง Publish ใหม่", "it starts by itself when back online, no need to Publish again");
  const lost = rows.filter((row) => row.code === "unconfirmed" || row.code === "reconnecting");
  if (lost.length !== 1) return tr(`${offlineCount(c)} จอขาดการติดต่อ ${rest}`, `${offlineCount(c)} screens lost contact, ${rest}`);
  const heartbeat = lost[0].target.last_heartbeat_at;
  const when = heartbeat ? formatWhen(heartbeat, tz, locale, now) : null;
  return tr(`${lost[0].name} ขาดการติดต่อ${when ? `ตั้งแต่ ${when}` : ""} ${rest}`, `${lost[0].name} lost contact${when ? ` at ${when}` : ""}, ${rest}`);
}

const outrankedNote = ({ rows, c, locale }: Ctx) =>
  othersText(c.outranked, rows.every(({ code, target }) => code !== "outranked" || target.outranked_by?.is_more_important), locale);

/** `lead`, then the screens that neither play nor move, by reason. */
const withNotes = (x: Ctx, ...lead: string[]) =>
  [...lead, ...(x.c.outranked > 0 ? [outrankedNote(x)] : []), ...(offlineCount(x.c) > 0 ? [offlineNote(x)] : [])].join(" · ");

function steps({ tr, locale, tz, now, rows, detail, c, isSlow }: Ctx, isEnded: boolean, isScheduled: boolean): DeliveryStep[] {
  const offline = offlineCount(c);
  const total = c.total;
  const done: StepTone = isEnded ? "neutral" : "success";
  const files: StepTone =
    c.gotFiles === total ? done
      : c.errors > 0 && !isEnded ? "error"
        : isEnded || offline > 0 || isSlow ? "warning"
          : c.moving > 0 || rows.some(isDownloading) ? "in-progress" : "pending";
  const play: StepTone =
    c.playing === total || (isEnded && c.finished === total) ? done
      : c.errors > 0 && !isEnded ? "error"
        : isEnded || c.unconfirmed > 0 || (offline > 0 && c.playing > 0) ? "warning"
          : c.playing > 0 ? "in-progress" : "pending";
  const startsAt = detail.playback_window?.next_opens_at ?? detail.schedule?.starts_at;
  const playCaption = isScheduled && startsAt
    ? tr(`เริ่ม ${formatWhen(startsAt, tz, locale, now)}`, `Starts ${formatWhen(startsAt, tz, locale, now)}`)
    : isEnded
      ? tr(`ยืนยัน ${c.finished} จาก ${total} จอ`, `${c.finished} of ${total} confirmed`)
      : c.unconfirmed > 0
        ? tr(`ยืนยันได้ ${c.playing} จาก ${total} จอ`, `${c.playing} of ${total} confirmed`)
        : tr(`${c.playing} จาก ${total} จอ`, `${c.playing} of ${total} screens`);
  return [
    {
      label: tr("เผยแพร่แล้ว", "Published"),
      caption: detail.activated_at ? formatWhen(detail.activated_at, tz, locale, now) : "—",
      tone: "success",
    },
    { label: tr("จอได้ไฟล์", "Screens with files"), caption: tr(`${c.gotFiles} จาก ${total} จอ`, `${c.gotFiles} of ${total} screens`), tone: files },
    { label: tr("เล่นบนจอ", "Playing"), caption: playCaption, tone: isScheduled ? "pending" : play },
  ];
}

type Text = Pick<DeliveryHeadline, "tone" | "icon" | "title" | "detail" | "action">;

function endedText({ tr, locale, tz, now, detail, c }: Ctx): Text {
  // With no round left the Program ends before its end date, which is then still ahead.
  const endsAt = detail.schedule?.ends_at;
  const last = endsAt && Date.parse(endsAt) > now.getTime() ? lastAiring(detail.schedule!) : null;
  const endedAt = detail.cancelled_at ?? (last ? zonedToUtcIso(last.date, last.time, tz) : endsAt) ?? detail.playback_window?.closes_at;
  return {
    tone: "neutral",
    icon: "stop",
    title: endedAt ? tr(`จบแล้วเมื่อ ${formatWhen(endedAt, tz, locale, now)}`, `Ended ${formatWhen(endedAt, tz, locale, now)}`) : tr("จบแล้ว", "Ended"),
    detail:
      c.total === 0
        ? tr("ไม่มีจอเป้าหมาย ถ้าจะเล่นอีกให้ทำสำเนา", "It had no target screens. Duplicate it to air it again.")
        : tr(
            `มี ${c.finished} จาก ${c.total} จอที่ยืนยันว่าได้เล่น ถ้าจะเล่นอีกให้ทำสำเนา`,
            `${c.finished} of ${c.total} screens confirmed they played. Duplicate it to air it again.`,
          ),
    action: "duplicate",
  };
}

function errorText(x: Ctx): Text {
  const { tr, rows, c } = x;
  const failed = rows.filter((row) => row.code === "error");
  const detail =
    c.errors === c.total
      ? tr(c.total === 1 ? "จอดาวน์โหลดไฟล์ไม่สำเร็จ" : `ทั้ง ${c.total} จอดาวน์โหลดไฟล์ไม่สำเร็จ`, c.total === 1 ? "The screen could not download the files" : `All ${c.total} screens could not download the files`)
      : failed.length === 1
        ? tr(`${failed[0].name} ดาวน์โหลดไฟล์ไม่สำเร็จ`, `${failed[0].name} could not download the files`)
        : tr(`${c.errors} จอดาวน์โหลดไฟล์ไม่สำเร็จ`, `${c.errors} screens could not download the files`);
  const title =
    c.errors === c.total
      ? tr("ขึ้นจอไม่สำเร็จ", "Not on the screens")
      : c.playing > 0
        ? tr(`เล่นอยู่ ${c.playing} จาก ${c.total} จอ มี ${c.errors} จอขึ้นไม่สำเร็จ`, `Playing on ${c.playing} of ${c.total} screens, ${c.errors} failed`)
        : tr(`มี ${c.errors} จอขึ้นไม่สำเร็จ`, `${c.errors} screens failed`);
  return { tone: "error", icon: "error", title, detail: withNotes(x, detail), action: "retry" };
}

function fileFailedText(x: Ctx): Text {
  const { tr, c } = x;
  const note = tr("ดูชื่อไฟล์และสาเหตุในรายการจอ ส่งไฟล์ซ้ำไม่ช่วยให้ไฟล์ที่เล่นไม่ขึ้นกลับมาเล่นได้", "See the file and the reason in the list. Sending it again does not fix a file that will not play.");
  return {
    tone: "error",
    icon: "error",
    title: tr(`เล่นอยู่ ${c.playing} จาก ${c.total} จอ มี ${c.fileFailed} จอเล่นไฟล์ไม่ขึ้น`, `Playing on ${c.playing} of ${c.total} screens, ${c.fileFailed} cannot play a file`),
    detail: withNotes(x, note),
    action: null,
  };
}

function allOfflineText(x: Ctx): Text {
  const { tr, locale, tz, now, rows, c } = x;
  if (c.unconfirmed === 0) {
    return {
      tone: "warning",
      icon: "alert",
      title: tr("รอจอกลับมาออนไลน์", "Waiting for the screens to come back online"),
      detail: tr(
        `${c.total === 1 ? "จอ" : `ทั้ง ${c.total} จอ`}ขาดการติดต่อ จะรับงานและเริ่มเล่นเอง ไม่ต้อง Publish ใหม่`,
        `${c.total === 1 ? "The screen" : `All ${c.total} screens`} lost contact. They take the job and start by themselves, no need to Publish again.`,
      ),
      action: null,
    };
  }
  const heartbeat = c.total === 1 ? rows[0].target.last_heartbeat_at : null;
  const since = heartbeat ? formatWhen(heartbeat, tz, locale, now) : null;
  return {
    tone: "warning",
    icon: "alert",
    title: tr("ยืนยันไม่ได้ว่ากำลังเล่นอยู่", "Cannot confirm it is playing"),
    detail: tr(
      `${c.total === 1 ? "จอ" : "จอทั้งหมด"}ขาดการติดต่อ${since ? `ตั้งแต่ ${since}` : ""} อาจยังเล่นต่อจากในเครื่อง ลองตรวจไฟและอินเทอร์เน็ตที่จอ`,
      `${c.total === 1 ? "The screen" : "The screens"} lost contact${since ? ` at ${since}` : ""} and may still play from their own storage. Check the power and the internet at the screen.`,
    ),
    action: null,
  };
}

function scheduledText(x: Ctx): Text {
  const { tr, locale, tz, now, detail, rows, c } = x;
  const startsAt = detail.playback_window?.next_opens_at ?? detail.schedule?.starts_at;
  const when = startsAt ? formatStart(startsAt, tz, locale) : "";
  const parts = [tr(`จอได้ไฟล์แล้ว ${c.gotFiles} จาก ${c.total} จอ`, `${c.gotFiles} of ${c.total} screens have the files`)];
  if (c.moving > 0) parts.push(tr(`อีก ${c.moving} จอกำลังรับไฟล์`, `${c.moving} still receiving`));
  if (c.notDue > 0) parts.push(tr(`อีก ${c.notDue} จอจะรับไฟล์เมื่อถึงเวลาเล่น`, `${c.notDue} will take them at the start time`));
  const lostWithout = rows.filter((row) => row.code === "reconnecting" && !hasFiles(row.target)).length;
  const lostWith = offlineCount(c) - lostWithout;
  if (lostWithout > 0) parts.push(tr(`อีก ${lostWithout} จอขาดการติดต่อ จะรับเองเมื่อกลับมาออนไลน์`, `${lostWithout} lost contact and will take it when back online`));
  if (lostWith > 0) parts.push(tr(`ตอนนี้ ${lostWith} จอที่ได้ไฟล์แล้วขาดการติดต่อ`, `${lostWith} with the files lost contact for now`));
  const again = detail.playback_window?.state === "between" && detail.schedule != null && hasAiredSince(detail.schedule, detail.activated_at, now);
  return {
    tone: "info",
    icon: "clock",
    title: when ? tr(`${again ? "จะเล่นอีกครั้ง" : "จะเริ่มเล่น"} ${when}`, `${again ? "Plays again" : "Starts"} ${when}`) : tr("ยังไม่ถึงเวลาเล่น", "Not time to play yet"),
    detail: parts.join(" · "),
    action: null,
  };
}

/** Said while files are on their way: the screens do not need this page (ADR 0141 decision 6). */
const canClose = (tr: Tr) => tr("ปิดหน้านี้ได้ จอโหลดต่อเองจนเสร็จ", "You can close this page, the screens finish the download by themselves.");

function playingText(x: Ctx): Text {
  const { tr, locale, tz, now, rows, c } = x;
  if (c.playing === c.total) {
    const latest = rows.map((row) => row.target.acked_at).filter((at): at is string => Boolean(at)).sort().at(-1);
    return {
      tone: "success",
      icon: "check",
      title: tr(c.total === 1 ? "เล่นอยู่บนจอ" : `เล่นอยู่ครบทั้ง ${c.total} จอ`, c.total === 1 ? "Playing on the screen" : `Playing on all ${c.total} screens`),
      detail: rows.some(isDownloading) ? tr(`จอเล่นไฟล์ที่ได้แล้วก่อน ไฟล์ที่เหลือยังโหลดอยู่ ${canClose(tr)}`, `The files that arrived play first, the rest still download. ${canClose(tr)}`) : latest ? tr(`${c.total === 1 ? "จอ" : "ทุกจอ"}ยืนยันแล้วเมื่อ ${formatWhen(latest, tz, locale, now)}`, `Confirmed ${formatWhen(latest, tz, locale, now)}`) : "",
      action: null,
    };
  }
  const notStarted = tr(`อีก ${c.moving} จอยังไม่เริ่มเล่น`, `${c.moving} not started yet`);
  const moving = rows.some(isDownloading) ? tr(`${notStarted} ${canClose(tr)}`, `${notStarted}. ${canClose(tr)}`) : notStarted;
  const detail = withNotes(x, ...(c.moving > 0 && offlineCount(c) === 0 ? [moving] : []));
  return {
    tone: offlineCount(c) > 0 ? "warning" : c.moving > 0 ? "in-progress" : "info",
    icon: offlineCount(c) > 0 ? "alert" : c.moving > 0 ? "send" : "clock",
    title: tr(`เล่นอยู่ ${c.playing} จาก ${c.total} จอ`, `Playing on ${c.playing} of ${c.total} screens`),
    detail,
    action: null,
  };
}

/** No screen plays it or is about to: another Program has them. */
function outrankedText(x: Ctx): Text {
  const { tr, locale, tz, now, rows, c } = x;
  const taken = rows.flatMap(({ code, target }) => (code === "outranked" && target.outranked_by ? [target.outranked_by] : []));
  const winners = [...new Map(taken.map((winner) => [winner.publication_id, winner])).values()];
  const names = shortNames(winners.map(({ name }) => `“${name}”`), "Program", tr);
  const shows = winners.length === 1 ? showsText(winners[0], tz, locale, now) : tr(`จอเล่น ${names}`, `The screens show ${names}`);
  const fix = tr("ถ้าอยากให้ Program นี้ได้เล่น ให้เปลี่ยนเวลาหรือเพิ่มความสำคัญ", "To let this Program play, change its time or raise its priority.");
  return {
    tone: "info",
    icon: "clock",
    title: tr("ยังไม่ได้เล่นตอนนี้", "Not playing right now"),
    detail: [shows, fix, ...(offlineCount(c) > 0 ? [offlineNote(x)] : [])].join(" · "),
    action: null,
  };
}

function sendingText(x: Ctx): Text {
  const { tr, rows } = x;
  // A number that still comes in says why it is slow, so nothing has to be guessed.
  if (x.isSlow && rows.some(screenDownload)) {
    return {
      tone: "warning",
      icon: "clock",
      title: tr("ใช้เวลานานกว่าปกติ", "Taking longer than usual"),
      detail: withNotes(x, `${tr("จอยังโหลดไฟล์อยู่ ไฟล์อาจใหญ่หรือเน็ตช้า", "The screens are still downloading. The files may be large, or the network slow.")} ${canClose(tr)}`),
      action: null,
    };
  }
  if (x.isSlow) {
    return {
      tone: "warning",
      icon: "clock",
      title: tr("ใช้เวลานานกว่าปกติ", "Taking longer than usual"),
      detail: withNotes(x, tr("จอออนไลน์อยู่ แต่ยังไม่ยืนยันว่าเล่นเกิน 10 นาทีแล้ว ไฟล์อาจใหญ่ หรือเน็ตช้า", "The screens are online but have not confirmed playing after 10 minutes. The files may be large, or the network slow.")),
      action: null,
    };
  }
  const sending = rows.some(isDownloading)
    ? canClose(tr)
    : tr("ปิดหน้านี้ได้ ระบบส่งต่อเอง จอเช็คงานใหม่ประมาณนาทีละครั้ง", "You can close this page. Screens check for jobs about once a minute.");
  return {
    tone: "in-progress",
    icon: "send",
    title: tr("กำลังส่งไปที่จอ", "Sending to the screens"),
    detail: withNotes(x, sending),
    action: null,
  };
}

export function programHeadline(detail: Detail, rows: ScreenRow[], isEnded: boolean, locale: AppLocale, now: Date): DeliveryHeadline {
  const tr = trFor(locale);
  const tz = detail.schedule?.timezone || DEFAULT_TIMEZONE;
  const c = count(rows);
  const x: Ctx = { tr, locale, tz, now, rows, c, detail, isSlow: isTakingLong(detail, rows, now) };
  const isOpen = isWindowOpen(detail.playback_window, detail.schedule, now);
  const isScheduled = !isEnded && !isOpen && c.playing === 0 && c.errors === 0;

  let text: Text;
  if (isEnded) text = endedText(x);
  else if (c.total === 0) {
    text = {
      tone: "warning",
      icon: "alert",
      title: tr("ยังไม่มีจอรับ Program นี้", "No screen receives this Program"),
      detail: tr("ไม่มีจอเป้าหมาย เพิ่ม Channel ในหน้าแก้ไข แล้ว Publish changes", "It has no target screens. Add a Channel in Edit Program, then Publish changes."),
      action: null,
    };
  } else if (c.errors > 0) text = errorText(x);
  else if (c.fileFailed > 0) text = fileFailedText(x);
  else if (isScheduled) text = scheduledText(x);
  else if (offlineCount(c) === c.total) text = allOfflineText(x);
  else if (c.playing > 0) text = playingText(x);
  else if (c.outranked > 0 && c.moving === 0) text = outrankedText(x);
  else text = sendingText(x);

  return { ...text, steps: c.total === 0 ? [] : steps(x, isEnded, isScheduled) };
}
