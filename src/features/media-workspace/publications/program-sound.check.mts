import assert from "node:assert/strict";
import { basicInfoToForm } from "./draft-mapping.ts";
import { detailToDraft } from "./detail-mapping.ts";
import { buildUpdatePublishedBody, detailToEditState, isProgramDirty } from "./program-edit.ts";
import { isProgramMuted, soundMetadata } from "./program-sound.ts";
import type { PublicationDetail } from "./types/index.ts";

// Only an explicit `false` is sound on, so whatever an older Program holds reads as muted.
for (const metadata of [undefined, null, {}, { legacy: 1 }, { playback: null }, { playback: { muted: true } }, { playback: { muted: "false" } }]) {
  assert.equal(isProgramMuted(metadata), true);
}
assert.equal(isProgramMuted(soundMetadata(false)), false);

const basicInfo = { publicationType: "web" as const, name: "Live", description: "", priorityId: "normal", tags: [] };
assert.deepEqual(basicInfoToForm(basicInfo, null, null, false).metadata, { playback: { muted: false } });
assert.deepEqual(basicInfoToForm(basicInfo).metadata, { playback: { muted: true } });
// PATCH replaces `metadata` whole, so the other types must leave it out.
assert.equal("metadata" in basicInfoToForm({ ...basicInfo, publicationType: "image" }, null, null, false), false);

const detail = {
  id: "p1", name: "Live", publication_type: "web", priority: "normal", status: "active", tags: [],
  metadata: { playback: { muted: false } }, publication_targets: [],
  schedule: { starts_at: "2026-12-16T03:00:00Z", ends_at: null, timezone: "Asia/Bangkok", recurrence: {} },
} as PublicationDetail;
assert.equal(detailToDraft(detail).isMuted, false);

const state = detailToEditState(detail);
assert.equal(buildUpdatePublishedBody(state, 1).muted, false);
assert.equal(isProgramDirty(state, { ...state, isMuted: true }), true);
assert.equal("muted" in buildUpdatePublishedBody({ ...state, content: { ...state.content, type: "video" } }, 1), false);

console.log("program-sound checks passed");
