/** Run: node src/features/media-workspace/publish-changes/unready-files.check.mts */
import assert from "node:assert/strict";
import type { MediaAsset } from "../../../types/domain.ts";
import { unreadyFiles } from "./unready-files.ts";

const now = Date.parse("2026-12-30T10:00:00Z");
const file = (id: string, status: string, kind = "video") => ({ id, status, kind, title: `${id}.mp4` }) as MediaAsset;
const library = [file("ok", "ready"), file("busy", "processing"), file("bad", "failed"), file("photo", "ready", "image"), file("unused", "failed")];
const ids = (items: { mediaAssetId: string; removeAt?: string | null }[]) => unreadyFiles(items, library, now).map((f) => f.id);

assert.deepEqual(ids([{ mediaAssetId: "ok" }, { mediaAssetId: "photo" }]), []);
// Played twice is still one file, and a broken file the content does not use is nobody's problem here.
assert.deepEqual(ids([{ mediaAssetId: "busy" }, { mediaAssetId: "busy", removeAt: null }, { mediaAssetId: "bad" }]), ["busy", "bad"]);
assert.deepEqual(ids([{ mediaAssetId: "bad" }, { mediaAssetId: "busy" }]), ["bad", "busy"]);
// Core skips an item whose Remove on has passed.
assert.deepEqual(ids([{ mediaAssetId: "bad", removeAt: "2026-12-30T09:59:00Z" }]), []);
assert.deepEqual(ids([{ mediaAssetId: "bad", removeAt: "2026-12-30T10:01:00Z" }]), ["bad"]);
// A file the loaded library does not hold is Core's to judge.
assert.deepEqual(ids([{ mediaAssetId: "elsewhere" }]), []);

console.log("unready-files check passed");
