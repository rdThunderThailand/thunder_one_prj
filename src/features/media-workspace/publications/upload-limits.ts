import { thai, type Tr } from "./delivery-copy.ts";

/**
 * What the media pipeline can actually store today. The only conversion is the H.264 profile
 * repair (ADR 0071); the container and codec family are not changed, so a `.mov` that Chrome
 * refuses to paint would still become a permanently blank card.
 */
const ACCEPTED_MIME_TYPES = [
  "video/mp4",
  "image/png",
  "image/jpeg",
] as const;

/** Browsers occasionally hand over an empty `File.type`; the extension is the fallback signal. */
const EXTENSION_MIME_TYPES: Record<string, string> = {
  mp4: "video/mp4",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
};

/** The `accept` attribute for the file input, so the OS picker filters before we ever see it. */
export const UPLOAD_ACCEPT_ATTR = ".mp4,.png,.jpg,.jpeg";

const UPLOAD_FORMATS = "MP4, PNG, JPG";
export const uploadAcceptLabel = (tr: Tr): string => tr(`รองรับ ${UPLOAD_FORMATS}`, `Supports ${UPLOAD_FORMATS}`);
export const UPLOAD_ACCEPT_LABEL = uploadAcceptLabel(thai);

/** Matches the ceiling Core and the `media` bucket enforce (ADR-0059); the browser check
 *  only exists to fail a 6 GB file before it wastes an authorization round trip. */
export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024 * 1024;

export const MAX_UPLOAD_SIZE_LABEL = "5 GB";

/** The MIME type to claim for a file, falling back to its extension when the browser
 *  reports none. Core validates `mime_type` against the extension and rejects anything it
 *  does not recognise, so the picker and the upload request have to agree on this value. */
export function resolveUploadMimeType(file: { name: string; type: string }): string {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return file.type || EXTENSION_MIME_TYPES[extension] || "";
}

/** Returns a user-facing reason to refuse the file, or null when it is acceptable. */
export function rejectUploadReason(file: { name: string; type: string; size?: number }, tr: Tr = thai): string | null {
  const mimeType = resolveUploadMimeType(file);

  if (file.size !== undefined && file.size > MAX_UPLOAD_SIZE_BYTES) {
    return tr(
      `ไฟล์ใหญ่เกิน ${MAX_UPLOAD_SIZE_LABEL} — กรุณาลดขนาดก่อนอัปโหลด`,
      `The file is larger than ${MAX_UPLOAD_SIZE_LABEL}. Make it smaller before uploading.`,
    );
  }
  if (file.size === 0) {
    return tr("ไฟล์ว่าง — ไม่สามารถอัปโหลดได้", "The file is empty, so it cannot be uploaded.");
  }

  if ((ACCEPTED_MIME_TYPES as readonly string[]).includes(mimeType)) return null;

  if (mimeType.startsWith("video/")) {
    return tr(
      `ยังรองรับวิดีโอเฉพาะ MP4 — กรุณาแปลงไฟล์ก่อนอัปโหลด (ไฟล์นี้เป็น ${mimeType})`,
      `Only MP4 video is supported. Convert the file before uploading (this one is ${mimeType}).`,
    );
  }
  return `${tr("ไฟล์ประเภทนี้ยังอัปโหลดไม่ได้ —", "This file type cannot be uploaded.")} ${uploadAcceptLabel(tr)}`;
}
