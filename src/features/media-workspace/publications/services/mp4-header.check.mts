import assert from "node:assert/strict";
import { readMp4Header } from "./mp4-header.ts";

const u32 = (...values: number[]) => Buffer.concat(values.map((v) => { const b = Buffer.alloc(4); b.writeUInt32BE(v >>> 0); return b; }));
const box = (type: string, ...content: Buffer[]) => {
  const body = Buffer.concat(content);
  return Buffer.concat([u32(body.length + 8), Buffer.from(type), body]);
};
const mvhd = (timescale: number, units: number) => box("mvhd", u32(0, 0, 0, timescale, units), Buffer.alloc(80));
const mvhdLong = (timescale: number, units: number) => box("mvhd", u32(0x01000000, 0, 0, 0, 0, timescale, 0, units), Buffer.alloc(80));
const ONE = 0x10000;
const trak = (width: number, height: number, isTurned = false) =>
  box("trak", box("tkhd", Buffer.alloc(40), isTurned ? u32(0, ONE, 0, -ONE, 0, 0, 0, 0, 0x40000000) : u32(ONE, 0, 0, 0, ONE, 0, 0, 0, 0x40000000), u32(width * ONE, height * ONE)));
const ftyp = box("ftyp", Buffer.from("isom"), u32(0));
const read = (...parts: Buffer[]) => readMp4Header(new Blob([new Uint8Array(Buffer.concat(parts))]));

// The sound track comes first and has no size; moov may sit before or after the media.
const moov = box("moov", mvhd(1000, 30_000), trak(0, 0), trak(1248, 728));
assert.deepEqual(await read(ftyp, moov, box("mdat", Buffer.alloc(50))), { durationSeconds: 30, width: 1248, height: 728 });
assert.deepEqual(await read(ftyp, box("mdat", Buffer.alloc(50)), moov), { durationSeconds: 30, width: 1248, height: 728 });

// A file over 4 GB states the mdat size in 64 bits.
assert.equal((await read(ftyp, u32(1), Buffer.from("mdat"), u32(0, 20), Buffer.alloc(4), moov))?.durationSeconds, 30);

// Version 1 header, and an upright phone clip stored sideways.
assert.deepEqual(await read(ftyp, box("moov", mvhdLong(600, 9000), trak(1920, 1080, true))), { durationSeconds: 15, width: 1080, height: 1920 });

// Not stated (fragmented file), truncated, not an MP4, empty: the <video> fallback decides.
assert.equal((await read(ftyp, box("moov", mvhd(1000, 0))))?.durationSeconds, undefined);
assert.equal((await read(ftyp, box("moov", mvhd(1000, 0xffffffff))))?.durationSeconds, undefined);
assert.equal((await read(ftyp, moov.subarray(0, 30)))?.durationSeconds, undefined);
assert.equal(await read(Buffer.from("not a video at all, just text")), undefined);
assert.equal(await read(Buffer.alloc(64)), undefined);
assert.equal(await read(), undefined);

console.log("mp4-header.check.mts OK");
