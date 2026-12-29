import { hasFiles, isDownloading } from "./delivery-download.ts";
import { failedProof, type ProofFile, type ProofIndex } from "./delivery-files.ts";
import type {
  PublicationDeliveryTarget,
  PublicationDetail,
  PublicationPlaybackWindow,
  PublicationSchedule,
} from "./types/index.ts";

// What each screen has confirmed, in one status per screen (ADR 0138 decision 2).

export type ScreenStatusCode =
  | "finished"
  | "error"
  | "missed"
  | "unconfirmed"
  | "reconnecting"
  | "not-due"
  | "ready"
  | "outranked"
  | "file-failed"
  | "playing"
  | "starting"
  | "downloading"
  | "waiting";

export type ScreenTone = "neutral" | "error" | "warning" | "info" | "success" | "in-progress";

export const SCREEN_TONE: Record<ScreenStatusCode, ScreenTone> = {
  finished: "neutral",
  error: "error",
  missed: "warning",
  unconfirmed: "warning",
  reconnecting: "warning",
  "not-due": "info",
  ready: "info",
  outranked: "info",
  "file-failed": "error",
  playing: "success",
  starting: "in-progress",
  downloading: "in-progress",
  waiting: "in-progress",
};

/** Problems first, then what is still moving, then what is fine. */
const SCREEN_ORDER: ScreenStatusCode[] = [
  "error",
  "file-failed",
  "unconfirmed",
  "reconnecting",
  "missed",
  "waiting",
  "downloading",
  "starting",
  "outranked",
  "not-due",
  "ready",
  "playing",
  "finished",
];

export type ScreenContext = { isEnded: boolean; isWindowOpen: boolean };

export const isOffline = (target: PublicationDeliveryTarget) => target.status_level === "offline";

/** `failedFileCount` is the screen's files whose newest Playback Proof entry is `failed`. */
export function screenStatus(
  target: PublicationDeliveryTarget,
  ctx: ScreenContext,
  failedFileCount = 0,
): ScreenStatusCode {
  const isConfirmed = target.status === "playing";
  if (ctx.isEnded && isConfirmed) return "finished";
  if (target.status === "failed") return "error";
  if (ctx.isEnded) return "missed";
  // Outside its hours nothing should be playing, so there is nothing to confirm.
  if (isOffline(target)) return isConfirmed && ctx.isWindowOpen ? "unconfirmed" : "reconnecting";
  // Before "playing": the screen said it once, and another Program has taken it since.
  if (ctx.isWindowOpen && target.outranked_by) return "outranked";
  if (hasFiles(target) && !ctx.isWindowOpen) return "ready";
  if (isConfirmed && ctx.isWindowOpen) return failedFileCount > 0 ? "file-failed" : "playing";
  if (target.status === "delivered") return "starting";
  // A confirmed screen gets here when its hours closed before it had every file.
  if (target.status === "downloading" || isConfirmed) return "downloading";
  // Core hands a job out only inside its hours, so an online screen cannot have taken it yet.
  return ctx.isWindowOpen ? "waiting" : "not-due";
}

/** Retry is for a screen that reported an error, and only while the Program can still air. */
export const canRetryScreen = (code: ScreenStatusCode, ctx: ScreenContext) => code === "error" && !ctx.isEnded;

export function isProgramEnded(
  publication: Pick<PublicationDetail, "status" | "effective_status" | "display_status" | "playback_window">,
): boolean {
  return (
    publication.status === "cancelled" ||
    publication.display_status === "ended" ||
    publication.effective_status === "ended" ||
    publication.playback_window?.state === "ended"
  );
}

/** A Core that sends no window is read from the schedule: open once the start has passed. */
export function isWindowOpen(
  window: PublicationPlaybackWindow | null | undefined,
  schedule: PublicationSchedule | null | undefined,
  now: Date,
): boolean {
  if (window) return window.state === "open";
  return !schedule?.starts_at || Date.parse(schedule.starts_at) <= now.getTime();
}

export type ScreenRow = {
  target: PublicationDeliveryTarget;
  code: ScreenStatusCode;
  tone: ScreenTone;
  /** The Channel the operator chose, else the player's name. */
  name: string;
  /** The player's name under the Channel; null when there is no Channel. */
  playerName: string | null;
  /** The Active Channel that holds the player; null when there is none. */
  channelId: string | null;
  programId: string;
  failedFiles: ProofFile[];
};

export type ScreenChannel = { id: string; channel: string; player: string | null; isActive: boolean; groupIds: string[] };

/** The Channels each Player belongs to, by device id: one Player can serve several. A screen that matches no
 *  Channel keeps the player's name. */
export type ChannelNames = ReadonlyMap<string, ScreenChannel[]>;

type ProgramClock = Pick<PublicationDetail, "schedule" | "playback_window" | "status" | "effective_status" | "display_status">;

export const screenContext = (detail: ProgramClock, now: Date): ScreenContext => ({
  isEnded: isProgramEnded(detail),
  isWindowOpen: isWindowOpen(detail.playback_window, detail.schedule, now),
});

export function buildScreens(
  detail: ProgramClock & Pick<PublicationDetail, "id" | "targets" | "publication_targets">,
  proof: ProofIndex | null,
  channels: ChannelNames | null,
  now: Date,
): ScreenRow[] {
  const ctx = screenContext(detail, now);
  const chosen = new Set((detail.publication_targets ?? []).map((target) => target.channel_id));
  return (detail.targets ?? []).map((target) => {
    const failedFiles = failedProof(proof, target.device_id);
    const code = screenStatus(target, ctx, failedFiles.length);
    const player = target.device_name ?? target.device_id;
    const all = channels?.get(target.device_id) ?? [];
    const picked = all.filter((channel) => chosen.has(channel.id));
    const named = picked.length > 0 ? picked : all;
    return {
      target,
      code,
      tone: SCREEN_TONE[code],
      name: named.map((channel) => channel.channel).join(", ") || player,
      playerName: named.length > 0 ? (named[0].player ?? player) : null,
      channelId: [...picked, ...all].find((channel) => channel.isActive)?.id ?? null,
      programId: detail.id,
      failedFiles,
    };
  });
}

export function sortScreens(rows: ScreenRow[]): ScreenRow[] {
  return [...rows].sort(
    (a, b) => SCREEN_ORDER.indexOf(a.code) - SCREEN_ORDER.indexOf(b.code) || a.name.localeCompare(b.name),
  );
}

export type ScreenFilter = "all" | "problem" | "moving" | "ok";

const PROBLEM: ScreenStatusCode[] = ["error", "file-failed", "unconfirmed", "reconnecting", "missed"];
/** Not playing yet. */
export const MOVING: ScreenStatusCode[] = ["waiting", "downloading", "starting"];
const isMoving = (row: ScreenRow) => MOVING.includes(row.code) || isDownloading(row);

export function filterScreens(rows: ScreenRow[], query: string, filter: ScreenFilter): ScreenRow[] {
  const q = query.trim().toLowerCase();
  return rows.filter((row) => {
    const { code, name, playerName, target } = row;
    if (filter === "problem" && !PROBLEM.includes(code)) return false;
    if (filter === "moving" && !isMoving(row)) return false;
    if (filter === "ok" && (PROBLEM.includes(code) || isMoving(row))) return false;
    return !q || [name, playerName, target.device_id].some((text) => text?.toLowerCase().includes(q));
  });
}

/** Above this many screens the list gets its search box and filter. */
export const LONG_SCREEN_LIST = 10;

/** The percent of the one file a Player is downloading, for a Player too old to send `download` (ADR 0141). It
 *  describes the screen, not one Program, so it is shown only on a target that is downloading, online, and reported after that acknowledgement. */
export function downloadPercent(target: PublicationDeliveryTarget): number | null {
  if (target.status !== "downloading" || isOffline(target)) return null;
  const match = /^Downloading: (\d{1,3})%$/.exec(target.sync_status ?? "");
  if (!match || Number(match[1]) > 100) return null;
  if (!target.player_status_at || !target.acked_at) return null;
  return Date.parse(target.player_status_at) > Date.parse(target.acked_at) ? Number(match[1]) : null;
}

// ponytail: fixed window — tie to next_poll_after_seconds if the device poll cadence changes.
export const SLOW_AFTER_MS = 10 * 60_000;

export const FAST_DELIVERY_POLL_MS = 10_000;
export const SLOW_DELIVERY_POLL_MS = 60_000;

/** Poll fast while an online screen is still taking the job or its files, once a minute otherwise, so a screen that drops
 *  is noticed even when all are playing. Nothing to poll for once the Program ended or before it was published. */
export function deliveryPollIntervalMs(
  detail: Pick<PublicationDetail, "status" | "effective_status" | "display_status" | "playback_window">,
  rows: ScreenRow[],
): number | null {
  if (detail.status === "draft" || isProgramEnded(detail)) return null;
  return rows.some(isMoving) ? FAST_DELIVERY_POLL_MS : SLOW_DELIVERY_POLL_MS;
}

/** Playback Proof is read only while a screen is playing, never for a Program nobody is playing. */
export const shouldReadProof = (rows: ScreenRow[]) => rows.some((row) => row.code === "playing" || row.code === "file-failed");

/** True once the settle window has passed since the Program could first play. `opened_at` is today's daily
 *  start, which can be hours before a Program published mid-day, so the later of the two counts. */
export function isPastSettleWindow(activatedAt: string | null | undefined, openedAt: string | null | undefined, now: Date): boolean {
  const since = [activatedAt, openedAt].filter((at): at is string => Boolean(at)).map((at) => Date.parse(at));
  return since.length > 0 && now.getTime() - Math.max(...since) >= SLOW_AFTER_MS;
}

/** Online screens still waiting past the settle window while the window is open: "taking longer than usual". */
export function isTakingLong(
  detail: Pick<PublicationDetail, "activated_at" | "playback_window">,
  rows: ScreenRow[],
  now: Date,
): boolean {
  const window = detail.playback_window;
  if (window?.state === "before" || window?.state === "between") return false;
  if (!rows.some((row) => MOVING.includes(row.code))) return false;
  return isPastSettleWindow(detail.activated_at, window?.state === "open" ? window.opened_at : null, now);
}
