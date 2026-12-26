import { signedOutMessage } from "../../../lib/api/api-error.ts";
import {
  deletedFileMessage,
  failedFilesMessage,
  NOTHING_PLAYABLE,
  processingFilesMessage,
  trashedAssetMessage,
  unknownLengthMessage,
} from "../../../lib/api/publish-cause.ts";
import type { MediaAsset } from "../../../types/domain.ts";
import { hasUnknownLength } from "../playlists/duration.ts";
import type { PlaybackPreviewItem } from "../preview/preview-clock.ts";
import type { Tr } from "./delivery-copy.ts";
import { shortNames } from "./overlap-outcome.ts";
import { publishCauseFix, type PublishFix, type PublishFixContext } from "./publish-cause-fix.ts";

/** What Core knows about one file; `null` when it was deleted for good. */
export type ContentFile = Pick<MediaAsset, "title" | "status" | "duration_seconds" | "deleted_at" | "kind" | "file"> | null;

/** `names` holds `null` for a file whose name is gone. */
export type ContentProblem =
  | { kind: "nothing-playable" }
  | { kind: "unread" }
  | { kind: "signed-out" }
  | { kind: "unknown-length" | "failed" | "processing" | "trashed" | "deleted"; names: (string | null)[] };

/** Why Publish is locked, and what fixes it. */
export type ContentBlock = { reason: string; fix: PublishFix | null };

/**
 * What Core's `media_publication_activate` would refuse about the files inside the content, in its order.
 * A file missing from `files` could not be read; nothing else is claimed about it.
 */
export function findContentProblems(
  zones: readonly { items: readonly PlaybackPreviewItem[] }[],
  files: ReadonlyMap<string, ContentFile>,
  now: Date = new Date(),
): ContentProblem[] {
  const items = zones.flatMap((zone) => zone.items).filter((item) => !item.removeAt || Date.parse(item.removeAt) > now.getTime());
  if (items.length === 0) return [{ kind: "nothing-playable" }];

  const namesWhere = (test: (file: ContentFile, item: PlaybackPreviewItem) => boolean) => [
    ...new Set(
      items.flatMap((item) => {
        const file = files.get(item.mediaAssetId);
        return file !== undefined && test(file, item) ? [file?.title ?? item.label ?? null] : [];
      }),
    ),
  ];
  // Core pins a file version on every image and video; without its file row there is none to pin.
  const isGone = (file: ContentFile) => file === null || ((file.kind === "image" || file.kind === "video") && !file.file);
  const found = [
    { kind: "unknown-length" as const, names: namesWhere((file, item) => hasUnknownLength({ durationSeconds: item.durationSeconds ?? null }, file ?? undefined)) },
    { kind: "failed" as const, names: namesWhere((file) => file?.status === "failed") },
    { kind: "processing" as const, names: namesWhere((file) => file?.status === "processing") },
    { kind: "trashed" as const, names: namesWhere((file) => !!file?.deleted_at) },
    { kind: "deleted" as const, names: namesWhere(isGone) },
  ].filter((problem) => problem.names.length > 0);
  return items.every((item) => files.has(item.mediaAssetId)) ? found : [...found, { kind: "unread" }];
}

const MESSAGES = {
  "unknown-length": unknownLengthMessage,
  failed: failedFilesMessage,
  processing: processingFilesMessage,
  trashed: trashedAssetMessage,
  deleted: deletedFileMessage,
};

/** A video picked on its own has no Duration to set, unlike an item of a Playlist. */
const singleUnknownLengthMessage = (name: string, tr: Tr) =>
  tr(`ระบบยังไม่รู้ความยาวของวิดีโอ (${name}) กรุณาเลือกวิดีโออื่น หรือใส่วิดีโอนี้ใน Playlist แล้วกำหนด Duration`, `The length of this video is not known yet (${name}). Choose another video, or put it in a Playlist and set a Duration there.`);

/** The words and the button a refused Publish would show for the same problems (ADR 0114). */
export function contentBlock(problems: readonly ContentProblem[], ctx: PublishFixContext, tr: Tr, onRetry: () => void): ContentBlock | null {
  if (problems.length === 0) return null;
  const isSingle = !ctx.playlistId && !ctx.compositionId;
  const reasons = problems.map((problem) => {
    if (problem.kind === "nothing-playable") return tr(...NOTHING_PLAYABLE);
    if (problem.kind === "signed-out") return signedOutMessage(tr);
    if (problem.kind === "unread") return tr("ตรวจไฟล์ใน Program นี้ไม่สำเร็จ ระบบจะลองใหม่ให้เอง", "The files in this Program could not be checked. The check runs again on its own.");
    const names = problem.names.map((name) => name ?? tr("ไฟล์ที่ไม่พบ", "a missing file"));
    const message = isSingle && problem.kind === "unknown-length" ? singleUnknownLengthMessage : MESSAGES[problem.kind];
    return message(shortNames(names, "ไฟล์", tr), tr);
  });
  // Files picked on their own are changed where they were picked.
  const contentCause = isSingle ? "no-content" : problems[0].kind === "nothing-playable" ? "nothing-playable" : "files";
  const cause = problems[0].kind === "signed-out" ? "signed-out" : contentCause;
  const fix: PublishFix | null =
    problems[0].kind === "unread" ? { kind: "retry", onRetry, label: tr("ตรวจอีกครั้ง", "Check again") } : publishCauseFix(cause, ctx, tr);
  return { reason: reasons.join(" · "), fix };
}
