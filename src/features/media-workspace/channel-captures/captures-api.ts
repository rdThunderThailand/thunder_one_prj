import { requestApi } from "@/lib/api/media-api";
import { parseCaptures, type CaptureEntries } from "./capture";

/** The most ids one read takes. */
const BATCH = 200;

export async function fetchChannelCaptures(ids: string[]): Promise<CaptureEntries> {
  const batches: string[][] = [];
  for (let i = 0; i < ids.length; i += BATCH) batches.push(ids.slice(i, i + BATCH));
  const pages = await Promise.all(
    batches.map((batch) => requestApi<unknown>("GET", `/media/channel-captures?channel_ids=${batch.join(",")}`)),
  );
  return parseCaptures(pages.flat(), Date.now());
}

/** Answers the server's time of the request. */
export async function requestCapture(channelId: string): Promise<string> {
  const data = await requestApi<{ requested_at?: unknown }>("POST", `/media/channels/${channelId}/capture-request`);
  if (typeof data?.requested_at !== "string") throw new Error("capture request without requested_at");
  return data.requested_at;
}
