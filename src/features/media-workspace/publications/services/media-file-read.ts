import { resolveUploadMimeType } from "../upload-limits";
import { readMp4Header } from "./mp4-header";

/** Reads from a file the browser has to decode (ADR 0059 amendment 2026-11-04): none of them waits on
 *  the decoder for more than `MEDIA_READ_TIMEOUT_MS`, so a file it cannot play cannot hold an upload slot. */
const MEDIA_READ_TIMEOUT_MS = 15_000;

/** What registration needs from the file itself. A field is undefined when nothing could read it. */
export type MediaFileRead = {
  /** Whole seconds, at least 1. */
  durationSeconds?: number;
  width?: number;
  height?: number;
  /** JPEG of the first frame (ADR 0016), video only. */
  thumbnail?: Blob;
};

const reads = new WeakMap<File, Promise<MediaFileRead>>();

/** One read per file, shared by whoever asks: the queue when the file is picked, the upload when its turn comes.
 *  A read that missed something is forgotten once it settles, so the next call tries again. */
export function readMediaFile(file: File): Promise<MediaFileRead> {
  const known = reads.get(file);
  if (known) return known;
  const isVideo = resolveUploadMimeType(file).startsWith("video/");
  const read = (isVideo ? readVideo(file) : readImage(file)).then((result) => {
    if (isVideo ? !result.thumbnail || !result.durationSeconds : !result.width) reads.delete(file);
    return result;
  });
  reads.set(file, read);
  return read;
}

/** Reads picked files one after another while the operator is still on the page: Chrome does not load a
 *  <video> in a hidden tab, so a file first read when its turn comes is lost if they switched tabs. */
export async function prepareMediaFiles(files: File[]): Promise<void> {
  for (const file of files) await readMediaFile(file);
}

/** The file's own header wins; the decoder is the fallback, and the only source of the thumbnail. */
async function readVideo(file: File): Promise<MediaFileRead> {
  const [header, frame] = await Promise.all([readMp4Header(file), readFirstFrame(file)]);
  const seconds = header?.durationSeconds ?? frame.durationSeconds;
  const size = header?.width && header.height ? header : frame;
  return {
    ...(seconds ? { durationSeconds: Math.max(1, Math.round(seconds)) } : {}),
    ...(size.width && size.height ? { width: size.width, height: size.height } : {}),
    ...(frame.thumbnail ? { thumbnail: frame.thumbnail } : {}),
  };
}

// Draws the first frame to a canvas. On an error or a timeout it answers with what it has so far.
function readFirstFrame(file: File): Promise<MediaFileRead> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    let result: MediaFileRead = {};
    const done = () => {
      clearTimeout(timer);
      URL.revokeObjectURL(url);
      resolve(result);
    };
    const timer = setTimeout(done, MEDIA_READ_TIMEOUT_MS);
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;
    video.onloadedmetadata = () => {
      result = {
        durationSeconds: Number.isFinite(video.duration) && video.duration > 0 ? video.duration : undefined,
        width: video.videoWidth,
        height: video.videoHeight,
      };
      video.currentTime = Math.min(0.1, video.duration || 0);
    };
    video.onseeked = () => {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx || !canvas.width || !canvas.height) return done();
      ctx.drawImage(video, 0, 0);
      canvas.toBlob((blob) => {
        if (blob) result = { ...result, thumbnail: blob };
        done();
      }, "image/jpeg", 0.8);
    };
    video.onerror = done;
    video.src = url;
  });
}

// The dimensions feed the playlist compatibility check (ADR 0019); without them it stays silent.
function readImage(file: File): Promise<MediaFileRead> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    const done = () => {
      clearTimeout(timer);
      URL.revokeObjectURL(url);
      resolve(image.naturalWidth && image.naturalHeight ? { width: image.naturalWidth, height: image.naturalHeight } : {});
    };
    const timer = setTimeout(done, MEDIA_READ_TIMEOUT_MS);
    image.onload = done;
    image.onerror = done;
    image.src = url;
  });
}
