// node feed-check.check.mts
import assert from "node:assert/strict";
import { feedProblem } from "./feed-check.ts";

// The real 1.0.4 feed from develop.
const feed = '{"Assets":[{"PackageId":"SignagePlayer","Version":"1.0.4","Type":"Full","FileName":"SignagePlayer-1.0.4-windows-x64-full.nupkg","SHA1":"F8EAC0BDC350DFB58C37AA1BDD763ED513532C05","SHA256":"FA21F2C87DC0431845921496DF4EE58A3E717F7AAC6E64E616D822CAAC7060EB","Size":50141229}]}';
const picked = [
  { name: "SignagePlayer-1.0.4-windows-x64-full.nupkg", size: 50141229 },
  { name: "releases.windows-x64.json", size: 272 },
];
const withAsset = (change: Record<string, unknown>) => JSON.stringify({ Assets: [{ ...JSON.parse(feed).Assets[0], ...change }] });

assert.equal(feedProblem(feed, "1.0.4", picked), null);
assert.equal(feedProblem("﻿" + feed, "1.0.4", picked), null);
assert.match(feedProblem(feed, "1.0.4", [...picked, { name: "manifest.sig", size: 88 }]) ?? "", /เฉพาะ 2 ไฟล์ที่ได้จาก vpk pack/);
assert.match(feedProblem(feed, "1.0.4", [...picked, { name: "extra.exe", size: 1 }]) ?? "", /extra\.exe ไม่ใช่ไฟล์ของเวอร์ชัน/);
// typed 1.0.6, picked the 1.0.4 build
assert.match(feedProblem(feed, "1.0.6", picked) ?? "", /ไม่ใช่ไฟล์ของเวอร์ชัน 1\.0\.6/);
assert.match(feedProblem(feed, "1.0.4", picked.slice(1)) ?? "", /ยังไม่ได้เลือก SignagePlayer-1\.0\.4/);
assert.match(feedProblem(null, "1.0.4", picked.slice(0, 1)) ?? "", /ยังไม่ได้เลือก releases\.windows-x64\.json/);
assert.match(feedProblem("{", "1.0.4", picked) ?? "", /ไม่ใช่ JSON/);
assert.match(feedProblem("{}", "1.0.4", picked) ?? "", /ต้องมี package เดียว/);
assert.match(feedProblem(JSON.stringify({ Assets: [{}, {}] }), "1.0.4", picked) ?? "", /ต้องมี package เดียว/);
assert.match(feedProblem(withAsset({ Type: "Delta" }), "1.0.4", picked) ?? "", /แบบ Delta/);
assert.match(feedProblem(withAsset({ Version: "1.0.5" }), "1.0.4", picked) ?? "", /ของเวอร์ชัน 1\.0\.5 ไม่ใช่ 1\.0\.4/);
assert.match(feedProblem(withAsset({ FileName: "other.nupkg" }), "1.0.4", picked) ?? "", /ระบุไฟล์ other\.nupkg/);
assert.match(feedProblem(feed, "1.0.4", [{ ...picked[0], size: 1 }, picked[1]]) ?? "", /ขนาด 1 bytes .* ระบุ 50141229/);
console.log("feed-check ok");
