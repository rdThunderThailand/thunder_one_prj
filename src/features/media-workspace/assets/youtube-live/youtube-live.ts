import { ApiError } from "../../../../lib/api/api-error.ts";

export const DEFAULT_DURATION_SECONDS = 3600;

const CHANNEL_LINK =
  "Channel links aren't supported. Open the live on YouTube and copy its own link (youtube.com/live/… or watch?v=…).";
const NOT_YOUTUBE = "Only YouTube video links are supported.";
const UNAVAILABLE = "We couldn't check this link right now.";

/** Design "Add dialog" states; Core's own 400 text never reaches the screen. `retry` = a network or server failure. */
export function checkFailureMessage(reason: unknown): { message: string; retry: boolean } {
  if (reason instanceof ApiError && reason.status === 400) {
    return { message: /channel links/i.test(reason.message) ? CHANNEL_LINK : NOT_YOUTUBE, retry: false };
  }
  return { message: UNAVAILABLE, retry: true };
}

/** `hh:mm:ss` ↔ seconds for the Default duration field; null when it is not a valid 5 s – 24 h value. */
export function parseDuration(value: string): number | null {
  const match = /^(\d{1,2}):([0-5]\d):([0-5]\d)$/.exec(value.trim());
  if (!match) return null;
  const seconds = Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
  return seconds >= 5 && seconds <= 86400 ? seconds : null;
}

export function formatDuration(seconds: number): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor((seconds % 3600) / 60))}:${pad(seconds % 60)}`;
}
