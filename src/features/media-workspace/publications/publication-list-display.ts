import type { AppLocale } from "@/lib/app-locale";
import { contentEnd, contentEndLine } from "./content-end.ts";
import { formatStart, trFor } from "./delivery-copy.ts";
import { othersText, showsText } from "./outranking.ts";
import { isPastSettleWindow, type ScreenTone } from "./delivery-progress.ts";
import { hasAiredSince, lastAiringDay } from "./schedule-airing.ts";
import { DEFAULT_TIMEZONE, formatDmy, utcToZonedParts } from "./schedule.ts";
import type { PublicationDisplayStatus, PublicationListItem } from "./types";

export const DISPLAY_STATUS_LABELS: Record<PublicationDisplayStatus, string> = {
  draft: "Draft",
  publishing: "Publishing",
  failed: "Failed",
  scheduled: "Scheduled",
  live: "Live",
  ended: "Ended",
};

export type RowAction = "edit" | "open" | "view" | "duplicate" | "delete" | "end";

/** Plan §2 "Programs list": actions by badge. Delete only exists for a Draft; a running Program is
 *  ended (cancel), never deleted. The first entry is the row's primary button.
 *  Draft has no Duplicate although plan §2 lists one: `media_publication_duplicate` refuses a draft
 *  (400, checked 2026-09-30) and a Draft is edited in place anyway. It has no Publish either: that
 *  opened the same wizard as Edit. */
export function rowActionsFor(status: PublicationDisplayStatus | undefined): RowAction[] {
  switch (status) {
    case "draft":
      return ["edit", "view", "delete"];
    case "publishing":
    case "failed":
    case "scheduled":
    case "live":
      return ["open", "view", "duplicate", "end"];
    case "ended":
      return ["view", "duplicate"];
    default:
      // Backend older than BE-1: no badge to key on, so offer the safe read-only pair.
      return ["view", "duplicate"];
  }
}

/** The row's menu. "view" stays in it even when it is also the row's button, so the first entry never turns
 *  into Duplicate on an Ended row. */
export function menuActionsFor(status: PublicationDisplayStatus | undefined): RowAction[] {
  const [primary, ...rest] = rowActionsFor(status);
  return primary === "view" ? [primary, ...rest] : rest;
}

/** Two lines, like the "When" box on Detail. The row carries no hours or recurrence, so none are shown. */
export function scheduleView(item: PublicationListItem, locale: AppLocale): { range: string; note: string | null } {
  const tr = trFor(locale);
  if (!item.starts_at) return { range: tr("ยังไม่ตั้งเวลา", "Not scheduled"), note: null };
  const zone = item.timezone || DEFAULT_TIMEZONE;
  const start = formatDmy(utcToZonedParts(item.starts_at, zone).date);
  const schedule = { starts_at: item.starts_at, ends_at: item.ends_at ?? null, timezone: zone, recurrence: {} };
  const lastDay = lastAiringDay(schedule);
  const emptied = contentEnd(schedule, item.content_ends_at ?? null);
  const note = emptied && contentEndLine(emptied, tr);
  if (!lastDay) return { range: tr(`ตั้งแต่ ${start}`, `From ${start}`), note: note ?? tr("ไม่มีวันจบ", "No end date") };
  const end = formatDmy(lastDay);
  return { range: start === end ? start : `${start} – ${end}`, note };
}

/**
 * The line under the Program name: what it plays, without repeating a name equal to the Program's own.
 * Media picked straight from the library sits in a hidden Playlist that Core names after its only file,
 * or not at all, so "Playlist" is written only when the row cannot be one of those.
 */
export function contentView(item: PublicationListItem, locale: AppLocale): { name: string | null; kind: string } {
  const tr = trFor(locale);
  const contentName = item.content_name?.trim() || null;
  const name = contentName === item.name.trim() ? null : contentName;
  if (item.composition_id) return { name, kind: "Layout" };
  if (!item.playlist_id) return { name, kind: tr("ยังไม่ได้เลือกสื่อ", "No content yet") };
  const count = tr(`${item.item_count} สื่อ`, `${item.item_count} ${item.item_count === 1 ? "item" : "items"}`);
  return { name, kind: contentName && item.item_count !== 1 ? `Playlist · ${count}` : count };
}

export type DeliveryView = { tone: ScreenTone; title: string; detail: string | null };

/**
 * "On screens" column: the same sentences as Detail's headline (ADR 0138), from the row's four counts.
 * `stage3_done` counts a screen whose last report was "playing" even when it is offline now, so an
 * offline screen is never shown as playing.
 */
export function deliveryView(item: PublicationListItem, locale: AppLocale, now: Date): DeliveryView {
  const tr = trFor(locale);
  const status = item.display_status;
  const { total, stage3_done: reported, offline, failed } = item.delivery ?? { total: 0, stage3_done: 0, offline: 0, failed: 0 };

  if (status === "draft") {
    const targets = item.target_summary;
    const hasNoTarget = targets != null && targets.channels + targets.devices === 0;
    return {
      tone: "neutral",
      title: tr("ยังไม่เผยแพร่", "Not published"),
      detail: hasNoTarget ? tr("ยังไม่ได้เลือกจอ", "No screen chosen yet") : null,
    };
  }
  if (status === "ended") {
    return {
      tone: "neutral",
      title: tr("จบแล้ว", "Ended"),
      detail: total > 0 ? tr(`${reported} จาก ${total} จอยืนยันว่าได้เล่น`, `${reported} of ${total} screens confirmed they played`) : null,
    };
  }
  if (total === 0) return { tone: "warning", title: tr("ยังไม่มีจอรับ Program นี้", "No screen receives this Program"), detail: null };

  const lost = offline > 0 ? tr(`${offline} จอขาดการติดต่อ`, `${offline} lost contact`) : null;
  if (failed > 0) {
    return failed === total
      ? { tone: "error", title: tr("ขึ้นจอไม่สำเร็จ", "Not on the screens"), detail: tr(`ดาวน์โหลดไฟล์ไม่สำเร็จ ${total} จอ`, `${total} could not download the files`) }
      : { tone: "error", title: tr(`มี ${failed} จาก ${total} จอขึ้นไม่สำเร็จ`, `${failed} of ${total} screens failed`), detail: lost };
  }
  if (status === "scheduled") {
    const when = item.next_airing_at ?? item.starts_at;
    const { starts_at, ends_at = null, recurrence } = item;
    // A Core that does not send the recurrence yet: only the start is known.
    const isAgain = Boolean(starts_at) && (recurrence
      ? hasAiredSince({ starts_at: starts_at!, ends_at, timezone: item.timezone || DEFAULT_TIMEZONE, recurrence }, item.activated_at, now)
      : Date.parse(starts_at!) <= now.getTime());
    const at = when ? formatStart(when, item.timezone || DEFAULT_TIMEZONE, locale) : null;
    return {
      tone: "info",
      title: at ? tr(`${isAgain ? "จะเล่นอีกครั้ง" : "จะเริ่มเล่น"} ${at}`, `${isAgain ? "Plays again" : "Starts"} ${at}`) : tr("ยังไม่ถึงเวลาเล่น", "Not time to play yet"),
      detail: lost,
    };
  }
  if (offline === total) {
    return reported > 0
      ? { tone: "warning", title: tr("ยืนยันไม่ได้ว่ากำลังเล่นอยู่", "Cannot confirm it is playing"), detail: lost }
      : { tone: "warning", title: tr("รอจอกลับมาออนไลน์", "Waiting for the screens to come back online"), detail: tr("จะเริ่มเล่นเอง ไม่ต้อง Publish ใหม่", "It starts by itself, no need to Publish again") };
  }
  // Online screens that another Program has; `waiting` still counts the ones of them that never started.
  const outranked = item.delivery?.outranked;
  const taken = outranked?.screens ?? 0;
  const waiting = (item.delivery?.waiting ?? 0) - (outranked?.waiting ?? 0);
  const playing = total - offline - waiting - taken;
  if (outranked && playing === 0 && waiting === 0) {
    const { name, closes_at, is_more_important } = outranked;
    const shows = name ? showsText({ name, closes_at }, item.timezone || DEFAULT_TIMEZONE, locale, now)
      : is_more_important ? tr("จอเล่น Program ที่สำคัญกว่า", "The screens show more important Programs")
        : tr("จอเล่น Program อื่น", "The screens show other Programs");
    return { tone: "info", title: tr("ยังไม่ได้เล่นตอนนี้", "Not playing right now"), detail: lost ? `${shows} · ${lost}` : shows };
  }
  const others = [outranked && othersText(taken, outranked.is_more_important, locale), lost].filter(Boolean).join(" · ") || null;
  if (status === "publishing" || playing === 0) {
    const isPartlyPlaying = !outranked && reported > 0 && offline === 0;
    if (!isPartlyPlaying && isPastSettleWindow(item.activated_at, item.opened_at, now)) {
      const unconfirmed = tr("ยังไม่ยืนยันว่าเล่นเกิน 10 นาทีแล้ว", "Not confirmed playing after 10 minutes");
      return {
        tone: "warning",
        title: tr("ใช้เวลานานกว่าปกติ", "Taking longer than usual"),
        detail: others ? `${unconfirmed} · ${others}` : unconfirmed,
      };
    }
    return isPartlyPlaying
      ? { tone: "in-progress", title: tr(`เล่นอยู่ ${reported} จาก ${total} จอ`, `Playing on ${reported} of ${total} screens`), detail: tr(`อีก ${total - reported} จอยังไม่เริ่มเล่น`, `${total - reported} not started yet`) }
      : { tone: "in-progress", title: tr("กำลังส่งไปที่จอ", "Sending to the screens"), detail: others };
  }
  // Live with nothing failed: one online screen is enough for Live (ADR 0104 amendment 2), so the screens that
  // have not started yet are counted apart. An older Core sends no `waiting` and is Live only when there are none.
  if (waiting > 0) {
    const notYet = tr(`อีก ${waiting} จอยังไม่เริ่มเล่น`, `${waiting} not started yet`);
    return {
      tone: "in-progress",
      title: tr(`เล่นอยู่ ${playing} จาก ${total} จอ`, `Playing on ${playing} of ${total} screens`),
      detail: others ? `${notYet} · ${others}` : notYet,
    };
  }
  return others === null
    ? { tone: "success", title: total === 1 ? tr("เล่นอยู่บนจอ", "Playing on the screen") : tr(`เล่นอยู่ครบทั้ง ${total} จอ`, `Playing on all ${total} screens`), detail: null }
    : { tone: lost ? "warning" : "info", title: tr(`เล่นอยู่ ${playing} จาก ${total} จอ`, `Playing on ${playing} of ${total} screens`), detail: others };
}

/** True while an online screen of this row has not started yet, i.e. the row is about to change. One that another Program
 *  has is not: it starts when that one's hours close. */
export const isSending = ({ display_status, delivery }: PublicationListItem): boolean =>
  delivery != null &&
  ((display_status === "publishing" && delivery.offline + (delivery.outranked?.screens ?? 0) < delivery.total) ||
    (display_status === "live" && (delivery.waiting ?? 0) > (delivery.outranked?.waiting ?? 0)));

/** Slower than Detail's 10 s: one read covers every Program of the tenant, not one. */
const SENDING_POLL_MS = 15_000;
const IDLE_POLL_MS = 60_000;

/** How often the list re-reads itself. A Live or Scheduled row changes too: it starts, ends, or loses its screen.
 *  Null when only Drafts and Ended rows are left, which nothing but the operator changes. */
export function listPollIntervalMs(items: PublicationListItem[]): number | null {
  if (items.some(isSending)) return SENDING_POLL_MS;
  return items.some(({ display_status }) => display_status !== "draft" && display_status !== "ended") ? IDLE_POLL_MS : null;
}

/** Keeps the old signed URL when a refresh only re-signed the same file, so the picture does not reload. */
export function keepThumbnails(previous: PublicationListItem[], fresh: PublicationListItem[]): PublicationListItem[] {
  const path = (url?: string | null) => url?.split("?")[0];
  const old = new Map(previous.map((item) => [item.id, item.thumbnail_url]));
  return fresh.map((item) => {
    const url = old.get(item.id);
    return url && path(url) === path(item.thumbnail_url) ? { ...item, thumbnail_url: url } : item;
  });
}
