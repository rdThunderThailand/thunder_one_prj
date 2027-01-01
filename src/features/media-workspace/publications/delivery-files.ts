import type { FailureReason, PlaybackProofEntry } from "../playback-proof/playback-proof-api.ts";
import { hasFiles } from "./delivery-download.ts";
import type { PublicationDeliveryTarget } from "./types/index.ts";

/** A file the Program plays, from its Playlist or Layout. */
export type ProgramFile = { id: string; name: string };

/** The newest Playback Proof entry of one file on one screen. */
export type ProofFile = {
  mediaId: string;
  title: string;
  outcome: PlaybackProofEntry["outcome"];
  at: string;
  failureReason: FailureReason | null;
};

/** Per screen (device id), the newest entry of each file it reported. */
export type ProofIndex = Map<string, ProofFile[]>;

/** The newest entry per screen and file decides, so a later successful play clears an earlier failure. */
export function indexProof(items: PlaybackProofEntry[]): ProofIndex {
  const newest = new Map<string, ProofFile>();
  for (const entry of items) {
    const key = `${entry.device.id}|${entry.media.id}`;
    const seen = newest.get(key);
    if (seen && Date.parse(seen.at) >= Date.parse(entry.played_at)) continue;
    newest.set(key, {
      mediaId: entry.media.id,
      title: entry.media.title,
      outcome: entry.outcome,
      at: entry.played_at,
      failureReason: entry.failure_reason,
    });
  }
  const index: ProofIndex = new Map();
  for (const [key, file] of newest) {
    const deviceId = key.slice(0, key.indexOf("|"));
    index.set(deviceId, [...(index.get(deviceId) ?? []), file]);
  }
  return index;
}

const byNewest = (a: ProofFile, b: ProofFile) => Date.parse(b.at) - Date.parse(a.at);

export const failedProof = (index: ProofIndex | null, deviceId: string): ProofFile[] =>
  (index?.get(deviceId) ?? []).filter((file) => file.outcome === "failed").sort(byNewest);

/** The newest file this screen played, or null when the window held none. */
export const lastPlayed = (index: ProofIndex | null, deviceId: string): ProofFile | null =>
  (index?.get(deviceId) ?? []).filter((file) => file.outcome === "played").sort(byNewest)[0] ?? null;

/** How many files the screen needs. A screen reports files as they arrive, so its report is the full count only
 *  once it has them all; before that the distinct files of the Playlist or Layout count too. */
export function fileCount(target: PublicationDeliveryTarget, known: ProgramFile[] | null): number | null {
  const reported = Object.keys(target.file_statuses ?? {}).length;
  const hasAll = reported > 0 && hasFiles(target);
  return (hasAll ? reported : Math.max(reported, known?.length ?? 0)) || null;
}

export type ScreenFileState = "ok" | "downloading" | "playing-failed" | "download-failed";

export type ScreenFile = {
  id: string;
  name: string;
  state: ScreenFileState;
  sizeBytes: number | null;
  /** The newest play entry, when Playback Proof has one for this file. */
  proof: ProofFile | null;
  error: string | null;
};

const RANK: Record<ScreenFileState, number> = { "download-failed": 0, "playing-failed": 0, downloading: 1, ok: 2 };

export const isProblemFile = (file: ScreenFile) => RANK[file.state] === 0;

/** The file finished downloading, whether or not it plays. */
export const isOnScreen = (file: ScreenFile) => file.state === "ok" || file.state === "playing-failed";

/** What the screen reports for each file, files with a problem first, the rest in the Program's order. */
export function screenFiles(
  target: PublicationDeliveryTarget,
  known: ProgramFile[] | null,
  proof: ProofFile[],
): ScreenFile[] {
  const order = new Map((known ?? []).map((file, index) => [file.id, index]));
  const unknownOrder = order.size;
  const names = new Map((known ?? []).map((file) => [file.id, file.name]));
  return Object.entries(target.file_statuses ?? {})
    .map(([id, entry]): ScreenFile => {
      const played = proof.find((file) => file.mediaId === id) ?? null;
      const state: ScreenFileState =
        entry.status === "failed"
          ? "download-failed"
          : played?.outcome === "failed"
            ? "playing-failed"
            : entry.status === "downloading"
              ? "downloading"
              : "ok";
      return {
        id,
        name: names.get(id) ?? entry.file_name ?? id,
        state,
        sizeBytes: entry.file_size ?? null,
        proof: played,
        error: entry.error ?? null,
      };
    })
    .sort((a, b) => RANK[a.state] - RANK[b.state] || (order.get(a.id) ?? unknownOrder) - (order.get(b.id) ?? unknownOrder));
}

export function filterFiles(files: ScreenFile[], query: string, onlyProblems: boolean): ScreenFile[] {
  const q = query.trim().toLowerCase();
  return files.filter((file) => (!onlyProblems || isProblemFile(file)) && (!q || file.name.toLowerCase().includes(q)));
}

/** A list above this many files shows `COLLAPSED_FILES` and a button for the rest (ADR 0138 decision 14). */
export const LONG_FILE_LIST = 10;
export const COLLAPSED_FILES = 5;
