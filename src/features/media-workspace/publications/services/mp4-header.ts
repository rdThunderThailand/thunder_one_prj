/** Length and display size written in an MP4's own `moov` box. Reading them needs no media decoder, so
 *  unlike a <video> element it cannot stall while a batch of files uploads (ADR 0059 amendment 2026-12-19). */
export type Mp4Header = { durationSeconds?: number; width?: number; height?: number };

type Box = { type: string; start: number; end: number };

/** `moov` holds tables, not media: a few MB even for hours of video. Anything larger is not worth the memory. */
const MAX_MOOV_BYTES = 64 * 1024 * 1024;

/** Undefined when the file is not a readable MP4; a field is undefined when the header does not state it. */
export async function readMp4Header(file: Blob): Promise<Mp4Header | undefined> {
  try {
    const moov = await findMoov(file);
    return moov && parseMoov(moov);
  } catch {
    return undefined; // a truncated or malformed box reads past the end of the view
  }
}

async function findMoov(file: Blob): Promise<DataView | undefined> {
  for (let offset = 0; offset + 8 <= file.size; ) {
    const head = new DataView(await file.slice(offset, offset + 16).arrayBuffer());
    const box = readBox(head, 0, file.size - offset);
    if (box.end < box.start) return undefined;
    if (box.type === "moov") {
      if (box.end > MAX_MOOV_BYTES) return undefined;
      return new DataView(await file.slice(offset + box.start, offset + box.end).arrayBuffer());
    }
    offset += box.end;
  }
  return undefined;
}

/** `start` is where the content begins and `end` where the box ends. `limit` is the end of what holds it. */
function readBox(view: DataView, at: number, limit: number): Box {
  const size = view.getUint32(at);
  const type = String.fromCharCode(...[4, 5, 6, 7].map((i) => view.getUint8(at + i)));
  if (size === 1) return { type, start: at + 16, end: at + Number(view.getBigUint64(at + 8)) };
  return { type, start: at + 8, end: size === 0 ? limit : at + size };
}

function childBoxes(view: DataView, start: number, end: number): Box[] {
  const boxes: Box[] = [];
  for (let at = start; at + 8 <= end; ) {
    const box = readBox(view, at, end);
    if (box.end < box.start) break;
    boxes.push(box);
    at = box.end;
  }
  return boxes;
}

function parseMoov(view: DataView): Mp4Header {
  const boxes = childBoxes(view, 0, view.byteLength);
  const mvhd = boxes.find((box) => box.type === "mvhd");
  const size = boxes
    .filter((box) => box.type === "trak")
    .map((trak) => childBoxes(view, trak.start, trak.end).find((box) => box.type === "tkhd"))
    .map((tkhd) => tkhd && readTrackSize(view, tkhd.start))
    .find((track) => track?.width && track.height); // an audio track states 0 x 0
  return { ...(mvhd ? { durationSeconds: readDuration(view, mvhd.start) } : {}), ...size };
}

function readDuration(view: DataView, at: number): number | undefined {
  const isLong = view.getUint8(at) === 1;
  const timescale = view.getUint32(at + (isLong ? 20 : 12));
  const units = isLong ? Number(view.getBigUint64(at + 24)) : view.getUint32(at + 16);
  // 0 (fragmented file) and all ones both mean "not stated".
  const isStated = units > 0 && units < (isLong ? Number.MAX_SAFE_INTEGER : 0xffffffff);
  return timescale > 0 && isStated ? units / timescale : undefined;
}

function readTrackSize(view: DataView, at: number): { width: number; height: number } {
  const matrix = at + (view.getUint8(at) === 1 ? 52 : 40);
  const width = Math.round(view.getUint32(matrix + 36) / 65536);
  const height = Math.round(view.getUint32(matrix + 40) / 65536);
  // A phone clip filmed upright is stored sideways with a quarter turn, which zeroes the matrix's first cell.
  return view.getInt32(matrix) === 0 ? { width: height, height: width } : { width, height };
}
