import type { ScreenStatusCode } from "../publications/delivery-progress.ts";

// The latest picture a Player took of its own screen (ADR 0134 decisions 12-19).

export type Capture = {
  captured_at: string;
  received_at: string;
  image_url: string | null;
  /** When this signed URL was first read, by the browser clock. */
  url_at: number;
  publications: { id: string; is_current: boolean }[];
};

export type CaptureEntry = {
  channel_id: string;
  device_id: string;
  is_supported: boolean;
  capture_interval_seconds: number;
  capture: Capture | null;
};

/** By Channel id. */
export type CaptureEntries = ReadonlyMap<string, CaptureEntry>;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const isTime = (value: unknown): value is string => typeof value === "string" && !Number.isNaN(Date.parse(value));

/** `undefined` is a malformed capture, which drops its whole row. */
function parseCapture(value: unknown, now: number): Capture | null | undefined {
  if (value === null) return null;
  if (!isRecord(value)) return undefined;
  const { captured_at, received_at, image_url, publications } = value;
  if (!isTime(captured_at) || !isTime(received_at) || !Array.isArray(publications)) return undefined;
  if (image_url !== null && typeof image_url !== "string") return undefined;
  return {
    captured_at,
    received_at,
    image_url,
    url_at: now,
    publications: publications.flatMap((p: unknown) =>
      isRecord(p) && typeof p.id === "string" && typeof p.is_current === "boolean" ? [{ id: p.id, is_current: p.is_current }] : [],
    ),
  };
}

export function parseCaptures(data: unknown, now: number): CaptureEntries {
  const entries = new Map<string, CaptureEntry>();
  for (const row of Array.isArray(data) ? (data as unknown[]) : []) {
    if (!isRecord(row)) continue;
    const { channel_id, device_id, is_supported, capture_interval_seconds } = row;
    const capture = parseCapture(row.capture, now);
    if (typeof channel_id !== "string" || typeof device_id !== "string" || typeof is_supported !== "boolean") continue;
    if (typeof capture_interval_seconds !== "number" || capture === undefined) continue;
    entries.set(channel_id, { channel_id, device_id, is_supported, capture_interval_seconds, capture });
  }
  return entries;
}

/** Signed URLs expire after 60 minutes. */
const KEEP_URL_MS = 50 * 60_000;

/** Keeps the previous URL of an unchanged picture, so a refresh does not download it again. */
export function keepImageUrls(previous: CaptureEntries, next: CaptureEntries, now: number): CaptureEntries {
  return new Map(
    [...next].map(([id, entry]) => {
      const before = previous.get(id)?.capture;
      const isSame = before?.image_url && before.captured_at === entry.capture?.captured_at && now - before.url_at < KEEP_URL_MS;
      return [id, isSame ? { ...entry, capture: { ...entry.capture!, image_url: before.image_url, url_at: before.url_at } } : entry];
    }),
  );
}

/** The capture, only when there is a picture to show. */
export const pictureOf = (entry: CaptureEntry): Capture | null => (entry.capture?.image_url ? entry.capture : null);

/** With the schedule Off (0) a picture does not age; only an Offline screen makes it old. */
export const isOld = (capture: Capture, intervalSeconds: number, isOnline: boolean, now: number) =>
  !isOnline || (intervalSeconds > 0 && now - Date.parse(capture.captured_at) > 2 * intervalSeconds * 1000);

const isCurrentFor = (capture: Capture, programId: string) => capture.publications.some((p) => p.id === programId && p.is_current);

export const lacksCurrentImage = (entry: CaptureEntry, programId: string) => {
  const capture = pictureOf(entry);
  return entry.is_supported && !(capture && isCurrentFor(capture, programId));
};

export type PlaceholderReason = "sending" | "not-due" | "wait-online" | "send-failed" | "no-image";

/** `isButtonEnabled` null hides the button. A picture has no `reason`. */
export type RowPicture = { isButtonEnabled: boolean | null } & (
  | { capture: Capture; reason: null; isNotThisProgram: boolean }
  | { capture: null; reason: PlaceholderReason; isNotThisProgram: false }
);

const placeholder = (reason: PlaceholderReason, isButtonEnabled = false): RowPicture => ({
  capture: null,
  reason,
  isNotThisProgram: false,
  isButtonEnabled,
});

/** What one screen's row in Program Detail shows; null leaves the row without a picture. */
export function rowPicture(
  code: ScreenStatusCode,
  entry: CaptureEntry | undefined,
  programId: string,
  isOnline: boolean,
): RowPicture | null {
  if (!entry?.is_supported) return null;
  const capture = pictureOf(entry);
  if (capture && isCurrentFor(capture, programId)) {
    const isButtonEnabled = code === "finished" || code === "missed" ? null : isOnline;
    return { capture, reason: null, isNotThisProgram: false, isButtonEnabled };
  }
  switch (code) {
    case "waiting":
    case "downloading":
    case "starting":
      return placeholder("sending");
    case "playing":
    case "outranked":
    case "file-failed":
      // A picture of this Program's earlier publish shows old content, so it counts as none.
      return capture && !capture.publications.some((p) => p.id === programId)
        ? { capture, reason: null, isNotThisProgram: true, isButtonEnabled: isOnline }
        : placeholder("no-image", isOnline);
    case "ready":
    case "not-due":
      return placeholder("not-due");
    case "reconnecting":
    case "unconfirmed":
      return placeholder("wait-online");
    case "error":
      return placeholder("send-failed");
    case "finished":
    case "missed":
      return null;
  }
}

export const TICK_MS = 1_000;
const READ_MS = 60_000;
const AWAITING_READ_MS = 15_000;
const AWAITING_LIMIT_MS = 2 * 60_000;
const ASKING_READ_MS = 5_000;
export const ASK_TIMEOUT_MS = 45_000;
export const ASK_COOLDOWN_MS = 30_000;

/** How long after a read the next one is due; null stops. `entries` is null until a read has answered. */
export function readDelay({
  entries,
  isEnded,
  isAsking,
  awaitingSince,
  now,
}: {
  entries: CaptureEntries | null;
  isEnded: boolean;
  isAsking: boolean;
  awaitingSince: number | null;
  now: number;
}): number | null {
  if (isAsking) return ASKING_READ_MS;
  if (isEnded) return null;
  if (entries && ![...entries.values()].some((entry) => entry.is_supported)) return null;
  return awaitingSince !== null && now - awaitingSince < AWAITING_LIMIT_MS ? AWAITING_READ_MS : READ_MS;
}

/** Both times are the server's, so the browser clock cannot skew the answer. */
export const isAnswered = (capture: Capture | null | undefined, requestedAt: string) =>
  !!capture && Date.parse(capture.received_at) > Date.parse(requestedAt);
