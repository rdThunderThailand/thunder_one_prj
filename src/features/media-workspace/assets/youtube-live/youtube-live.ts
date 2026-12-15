import { ApiError } from "../../../../lib/api/api-error.ts";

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
